/**
 * Robot walker: drives the real movement and collision code, without graphics.
 * Exits with an error if it ever gets stuck, falls, escapes, shakes or misses a place it should reach.
 */
import { layouts, type Layout } from '../src/core/layout';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Player } from '../src/player/player';
import { Autopilot } from '../src/core/autopilot';
import { Person } from '../src/life/crowd';
import { bbox, inPoly } from '../src/core/geom';
import { WALK } from '../src/core/config';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

type Kind = 'stuck' | 'fell' | 'escaped' | 'inside a wall' | 'shaking' | 'unreached' | 'step missed';
export interface Report { cells: number; below: number; pushes: number; ticks: number; stairRuns: number; problems: { kind: Kind; where: string }[] }

export function runRobot(layout: Layout, log: (s: string) => void = () => {}, part = 0, parts = 1): Report {
  const world = new Collision(build(layout)), p = new Player(world);
  const rep: Report = { cells: 0, below: 0, pushes: 0, ticks: 0, stairRuns: 0, problems: [] };
  const at = () => `(${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})`;
  const flag = (kind: Kind, where: string) => { rep.problems.push({ kind, where }); };
  const [bx0, bz0, bx1, bz1] = layout.bounds;
  const solids = world.built.prisms.filter((s) => s.solid).map((s) => ({ s, b: bbox(s.poly) }));

  /** One tick plus independent checks on the result. */
  const step = (forward: number, yaw: number, jog: boolean): boolean => {
    const y = p.y;
    p.step({ forward, right: 0, jog, yaw }); rep.ticks++;
    if (![p.x, p.y, p.z, p.camY].every(Number.isFinite)) { flag('escaped', 'position is not a number'); return false; }
    if (y - p.y > WALK.maxStepDown + 1e-6 || Math.abs(p.camY - p.y) > 0.45) { flag('fell', at()); return false; }
    if (p.x < bx0 || p.x > bx1 || p.z < bz0 || p.z > bz1) { flag('escaped', at()); return false; }
    const g = world.ground(p.x, p.z, p.y);
    if (!g || !g.walk) { flag('escaped', at()); return false; }
    if (Math.abs(g.y - p.y) > 1e-6) { flag('fell', `${at()} floor is at ${g.y.toFixed(2)}`); return false; }
    for (const { s, b } of solids) {
      if (p.x < b[0] || p.x > b[2] || p.z < b[1] || p.z > b[3] || s.y0 >= p.y + WALK.height || s.y1 <= p.y + WALK.maxStepUp) continue;
      if (inPoly(p.x, p.z, s.poly)) { flag('inside a wall', at()); return false; }
    }
    return true;
  };
  const face = (x: number, z: number) => Math.atan2(-(x - p.x), -(z - p.z));

  // 1. Where should a person be able to stand? Worked out from the map alone, on a fine grid, without the walking code.
  const G = 0.25, start = layout.points[layout.start].at;
  const key = (i: number, j: number, y: number) => `${i},${j},${Math.round(y * 20)}`;
  interface Node { i: number; j: number; y: number }
  const clear = (x: number, z: number, y: number, r: number) => world.depth(x, z, y, r) <= 0;
  const expected = new Map<string, Node>(), queue: Node[] = [{ i: Math.round(start[0] / G), j: Math.round(start[2] / G), y: start[1] }];
  expected.set(key(queue[0].i, queue[0].j, queue[0].y), queue[0]);
  while (queue.length) {
    const n = queue.pop()!;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = n.i + di, j = n.j + dj; let y = n.y, ok = true;
      for (let k = 1; k <= 5 && ok; k++) {
        const x = (n.i + (di * k) / 5) * G, z = (n.j + (dj * k) / 5) * G, g = world.ground(x, z, y);
        if (!g || !g.walk || y - g.y > WALK.maxStepDown || !clear(x, z, g.y, WALK.radius + 0.05)) ok = false; else y = g.y;
      }
      if (!ok || expected.has(key(i, j, y))) continue;
      const m = { i, j, y }; expected.set(key(i, j, y), m); queue.push(m);
    }
  }
  const wanted = new Map<string, Node>();
  for (const n of expected.values()) if (n.i % 4 === 0 && n.j % 4 === 0) wanted.set(key(n.i, n.j, n.y), n);

  // 2. Walk to every 1 m cell from a neighbour, using the real controls.
  const reached = new Map<string, [number, number, number]>(), startCell = [...wanted.values()].sort((a, b) =>
    Math.hypot(a.i * G - start[0], a.j * G - start[2]) + Math.abs(a.y - start[1]) - Math.hypot(b.i * G - start[0], b.j * G - start[2]) - Math.abs(b.y - start[1]))[0];
  p.teleport(start[0], start[1], start[2]);
  for (let t = 0; t < 300 && Math.hypot(startCell.i * G - p.x, startCell.j * G - p.z) > 0.1; t++) step(1, face(startCell.i * G, startCell.j * G), false);
  reached.set(key(startCell.i, startCell.j, startCell.y), [p.x, p.y, p.z]);
  const todo = [startCell];
  while (todo.length) {
    const n = todo.shift()!, from = reached.get(key(n.i, n.j, n.y))!;
    for (const [di, dj] of [[4, 0], [-4, 0], [0, 4], [0, -4], [4, 4], [4, -4], [-4, 4], [-4, -4]]) {
      const tx = (n.i + di) * G, tz = (n.j + dj) * G;
      const options = [...levels(wanted, n.i + di, n.j + dj)].filter((m) => !reached.has(key(m.i, m.j, m.y)) && Math.abs(m.y - n.y) < 1.2);
      if (!options.length) continue;
      p.teleport(...from);
      for (let t = 0; t < 170 && Math.hypot(tx - p.x, tz - p.z) > 0.12; t++) if (!step(1, face(tx, tz), false)) break;
      if (Math.hypot(tx - p.x, tz - p.z) > 0.12) continue;
      const m = options.find((o) => Math.abs(o.y - p.y) < (p.ground.stair ? 0.16 : 0.02));
      if (m) { reached.set(key(m.i, m.j, m.y), [p.x, p.y, p.z]); todo.push(m); }
    }
  }
  // A slanted gap, such as one between two parked cars, can be too narrow for whole-metre moves. Try to walk out of it in quarter-metre moves.
  for (const [k, n] of wanted) {
    if (reached.has(k)) continue;
    const seen = new Set([`${n.i},${n.j}`]), list: { i: number; j: number; at: [number, number, number] }[] = [{ i: n.i, j: n.j, at: [n.i * G, n.y, n.j * G] }];
    let out = false;
    while (list.length && !out) {
      const c = list.shift()!;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const i = c.i + di, j = c.j + dj, tx = i * G, tz = j * G;
        if (seen.has(`${i},${j}`) || Math.max(Math.abs(i - n.i), Math.abs(j - n.j)) > 24) continue;
        p.teleport(...c.at);
        for (let t = 0; t < 60 && Math.hypot(tx - p.x, tz - p.z) > 0.06; t++) if (!step(1, face(tx, tz), false)) break;
        if (Math.hypot(tx - p.x, tz - p.z) > 0.06) continue;
        seen.add(`${i},${j}`);
        if ([...levels(wanted, i, j)].some((m) => reached.has(key(m.i, m.j, m.y)) && Math.abs(m.y - p.y) < 0.02)) { out = true; break; }
        list.push({ i, j, at: [p.x, p.y, p.z] });
      }
    }
    if (out) reached.set(k, [n.i * G, n.y, n.j * G]);
  }
  for (const [k, n] of wanted) if (!reached.has(k)) flag('unreached', `(${n.i * G}, ${n.y.toFixed(2)}, ${n.j * G})`);
  rep.cells = reached.size; rep.below = [...reached.values()].filter((c) => c[1] < -1).length;
  log(`  Reached ${reached.size} of ${wanted.size} one-metre cells, ${rep.below} of them below ground`);

  // 3. From every cell, run flat out in 8 directions into whatever is there. Then check it settles, and that you can leave.
  for (const [i, [x, y, z]] of [...reached.values()].entries()) if (i % parts === part) for (let d = 0; d < 8; d++) {
    const yaw = ((d + 0.13) / 8) * Math.PI * 2;
    p.teleport(x, y, z); rep.pushes++;
    let ok = true;
    for (let t = 0; t < 80 && ok; t++) ok = step(1, yaw, true);
    if (!ok) continue;
    let flips = 0, px = p.x, pz = p.z, ldx = 0, ldz = 0;
    for (let t = 0; t < 16 && ok; t++) {
      ok = step(1, yaw, true);
      const dx = p.x - px, dz = p.z - pz;
      if (dx * ldx + dz * ldz < -1e-6) flips++;
      ldx = dx; ldz = dz; px = p.x; pz = p.z;
    }
    if (flips > 2) flag('shaking', at());
    if (p.speed > 0.05) continue;
    // Pinned against something: at least one of the ways back must be free.
    const s: [number, number, number] = [p.x, p.y, p.z]; let free = false;
    for (const turn of [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, Math.PI / 2, -Math.PI / 2]) {
      p.teleport(...s); for (let t = 0; t < 40; t++) step(1, yaw + turn, false);
      if (Math.hypot(p.x - s[0], p.z - s[2]) > 0.3) { free = true; break; }
    }
    if (!free) flag('stuck', `(${s.map((v) => v.toFixed(2)).join(', ')})`);
  }

  if (part > 0) return rep; // the other parts only share out the pushing

  // 4. Every staircase, up and down, walking and jogging, down the middle and along both sides.
  for (const st of world.built.stairs) for (const jog of [false, true]) for (const down of [true, false]) for (const lane of [-1, -0.5, 0, 0.5, 1]) {
    const v = lane * (st.def.width / 2 - WALK.radius - 0.05), P = (s: number) => [st.def.top[0] + st.dir[0] * s - st.dir[1] * v, st.def.top[1] + st.dir[1] * s + st.dir[0] * v];
    const top = P(-0.7), end = P(st.length + 0.8), [a, b] = down ? [top, end] : [end, top];
    p.teleport(a[0], down ? st.def.topY : st.def.topY - st.drop, a[1]); rep.stairRuns++;
    const seen = new Set<string>(); let t = 0;
    for (; t < 1800 && Math.hypot(b[0] - p.x, b[1] - p.z) > 0.15; t++) {
      if (!step(1, face(b[0], b[1]), jog)) break;
      if (p.ground.stair === st && p.ground.tread > 0) seen.add(`${st.at(p.ground.s).flight}/${p.ground.tread}`);
    }
    if (Math.hypot(b[0] - p.x, b[1] - p.z) > 0.15) flag('stuck', `${st.def.id} going ${down ? 'down' : 'up'} at ${at()}`);
    const treads = st.def.flights.reduce((s, n) => s + n - 1, 0);
    if (seen.size !== treads) flag('step missed', `${st.def.id}: touched ${seen.size} of ${treads}`);
  }
  log(`  Took ${world.built.stairs.length} sets of steps up and down, ${rep.stairRuns} runs`);

  // 5. The whole route both ways, with people about.
  for (const jog of [false, true]) for (const back of [false, true]) {
    const route = back ? [...layout.route].reverse() : layout.route, people = layout.people.map((d, i) => new Person(d, world, i));
    const [x, z] = route[0]; p.teleport(x, 0, z);
    const pilot = new Autopilot(route, jog); let t = 0;
    for (; t < 60 * 240 && !pilot.done; t++) { const i = pilot.next(p); if (!step(i.forward, i.yaw, i.jog)) break; for (const q of people) q.step(p.x, p.y, p.z); }
    if (!pilot.done) flag('stuck', `route ${back ? 'back' : 'out'} at ${at()}, heading for point ${pilot.i}`);
    log(`  Route ${back ? 'back' : 'out '} ${jog ? 'jogging' : 'walking'}: ${(t / 60).toFixed(0)} s`);
  }
  return rep;
}

function* levels<T extends { i: number; j: number }>(m: Map<string, T>, i: number, j: number): Generator<T> {
  for (let y = -160; y <= 160; y++) { const n = m.get(`${i},${j},${y === 0 ? 0 : y}`); if (n) yield n; }
}

if (process.argv[1]?.endsWith('robot.ts')) {
  const [name, part, parts] = process.argv.slice(2);
  if (part) {
    process.send!(runRobot(layouts[name], +part === 0 ? (s) => console.log(s) : undefined, +part, +parts), () => process.exit(0));
  } else {
    // The work is shared between processor cores.
    const n = Math.min(8, availableParallelism());
    let bad = 0;
    for (const [id, layout] of Object.entries(layouts)) {
      console.log(`Robot walker: ${layout.label}`);
      const began = Date.now();
      const all = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Report>((done, fail) => {
        const c = spawn(process.execPath, [...process.execArgv, process.argv[1], id, String(i), String(n)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
        let got: Report | undefined;
        c.on('message', (m) => { got = m as Report; }); c.on('exit', () => (got ? done(got) : fail(new Error(`Robot part ${i} crashed`))));
      })));
      // Every part repeats the exploring, so the same problem can turn up more than once.
      const problems = [...new Map(all.flatMap((r) => r.problems).map((p) => [p.kind + p.where, p])).values()], count = (k: Kind) => problems.filter((p) => p.kind === k).length;
      console.log(`  Ran into things ${all.reduce((a, r) => a + r.pushes, 0)} times (${all[0].cells} cells, 8 directions each)`);
      console.log(`  Stuck ${count('stuck')}, fell ${count('fell')}, escaped ${count('escaped')}, inside a wall ${count('inside a wall')}, shaking ${count('shaking')}, unreached ${count('unreached')}, steps missed ${count('step missed')}`);
      for (const p of problems.slice(0, 25)) console.log(`    ${p.kind}: ${p.where}`);
      console.log(`  ${all.reduce((a, r) => a + r.ticks, 0)} ticks in ${((Date.now() - began) / 1000).toFixed(0)} s. ${problems.length ? 'FAILED' : 'PASSED'}`);
      bad += problems.length;
    }
    process.exit(bad ? 1 : 0);
  }
}
