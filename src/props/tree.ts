/**
 * Grows trees the way real crowns fill space: points are scattered where the crown should be, and the branches reach for the nearest ones.
 * The kinds follow what stands around SDA: broad figs along the road, neem in the garden, thin-leaved kikar on the divider.
 */
import { Color, Vector3 } from 'three';
import { rng } from '../core/geom';
import { BARK, Buf, CELL, tube, twig, v3, type Leaf } from './mesh';

export interface TreeKind {
  leaf: Leaf[]; bark: string; /** Trunk radius at chest height. */ trunk: number; /** Height where the crown starts to fork. */ fork: number;
  /** Crown blobs: x, y, z, radius across, radius up. */ crown: number[][];
  /** Leaf pictures on the full tree and the size of each. */ leaves: number; size: number; points: number; lean?: [number, number]; droop?: number; tint: string[]; stems?: number; /** Big limbs leaving each stem at the fork. */ limbs?: number;
  /** More or fewer puffs of leaves than usual, and how big each is. */ airy?: number; puff?: number; /** Share of the outer twigs that carry no leaves. */ bare?: number;
}
export const TREES: Record<string, TreeKind> = {
  fig: { leaf: ['fig', 'fig', 'fig', 'fresh'], bark: '#5b4d3f', trunk: 0.27, fork: 2.3, crown: [[0, 6.3, 0, 3.9, 3.1], [1.6, 5.2, 1.1, 2.7, 1.9], [-1.7, 5.4, -1.0, 2.6, 2.0]], leaves: 3300, size: 0.56, points: 1100, tint: ['#e6eedd', '#cddabd', '#dcebc8'] },
  figTall: { leaf: ['fig', 'fresh', 'fig'], bark: '#51453a', trunk: 0.31, fork: 3.1, crown: [[0.3, 8.2, 0, 4.0, 3.6], [-2.1, 6.6, 1.5, 2.6, 2.1], [2.3, 6.4, -1.3, 2.7, 2.0]], leaves: 3500, size: 0.58, points: 1150, lean: [0.05, 0.03], tint: ['#e2ebd8', '#d3dfbb', '#c6d4b6'] },
  avenue: { leaf: ['neem', 'fresh', 'neem'], bark: '#4d4237', trunk: 0.38, fork: 2.7, crown: [[0, 9.2, 0, 6.2, 3.1], [3.6, 7.6, 1.6, 3.6, 2.0], [-3.5, 7.8, -1.5, 3.8, 2.2], [0.5, 7.7, 3.7, 3.3, 1.9]], leaves: 4200, size: 0.68, points: 1250, tint: ['#dbe7c6', '#e0ead6', '#cad8b4'], bare: 0.12 },
  neem: { leaf: ['neem'], bark: '#473c32', trunk: 0.29, fork: 3.0, crown: [[0, 8.3, 0, 4.0, 3.3], [2.2, 6.8, -1.2, 2.7, 1.8], [-2.0, 7.0, 1.4, 2.8, 1.9]], leaves: 3000, size: 0.64, points: 950, lean: [-0.06, 0.05], droop: 0.25, tint: ['#e0ead6', '#d5e4ba', '#c6d3b2'], bare: 0.12 },
  neemLean: { leaf: ['neem'], bark: '#42382f', trunk: 0.33, fork: 2.5, crown: [[1.7, 8.0, 0.6, 3.9, 3.0], [-1.6, 7.0, -0.9, 2.8, 2.0], [3.4, 6.4, 1.6, 2.4, 1.6]], leaves: 3000, size: 0.64, points: 950, lean: [0.22, 0.08], droop: 0.25, tint: ['#dfe9d4', '#cfdeb2'], bare: 0.12 },
  kikar: { leaf: ['kikar'], bark: '#3a3129', trunk: 0.17, fork: 1.2, crown: [[0.5, 5.6, 0, 3.7, 2.3], [-2.5, 5.0, 0.8, 2.3, 1.6], [2.9, 4.7, -0.7, 2.3, 1.5]], leaves: 1300, size: 0.7, points: 800, lean: [0.16, -0.05], droop: 0.35, tint: ['#ffffff', '#eaf3da', '#f4f7d8'], stems: 3, bare: 0.35, puff: 1.05 },
  kikarTall: { leaf: ['kikar'], bark: '#382f28', trunk: 0.21, fork: 1.9, crown: [[0, 7.6, 0, 3.6, 2.9], [2.3, 6.0, 1.2, 2.5, 1.7], [-2.4, 6.3, -0.8, 2.5, 1.8]], leaves: 1700, size: 0.74, points: 900, lean: [-0.12, 0.08], droop: 0.35, tint: ['#ffffff', '#e6f0d6'], stems: 2, bare: 0.25, puff: 1.05 },
  /** Young rubber fig with big dark leaves, 4 m. */
  rubber: { leaf: ['fig'], bark: '#85786a', trunk: 0.06, fork: 1.3, crown: [[0, 3.0, 0, 1.3, 1.5], [0.5, 2.2, 0.3, 1.0, 0.7]], leaves: 520, size: 0.62, points: 380, tint: ['#e4ecdc', '#c9d6bd'] },
  young: { leaf: ['small', 'fig'], bark: '#85786a', trunk: 0.07, fork: 1.1, crown: [[0, 3.1, 0, 1.35, 1.45], [0.4, 2.3, 0.3, 1.0, 0.8]], leaves: 900, size: 0.45, points: 420, tint: ['#ffffff', '#dfeccc'] },
};

/** From further off one picture shows two or three twigs side by side, so leaves stay small while there are fewer of them to draw. */
const WIDE: Partial<Record<Leaf, number[][]>> = { fig: [[0, 0, 1024, 512], [512, 0, 1024, 512]], fresh: [[1024, 0, 1024, 512]], neem: [[0, 512, 1024, 512]], kikar: [[1024, 512, 1024, 512]], small: [[0, 1024, 1024, 512]] };

interface Node { p: Vector3; up: number; r: number; kids: number[]; depth: number; /** Steps to the furthest twig it feeds. */ left: number }

/** A puff of leaves: its middle, and its radius across and up. Crowns are many of these with sky between them. */
interface Puff { c: Vector3; rx: number; ry: number }
export interface Skeleton { nodes: Node[]; puffs: Puff[]; centre: Vector3; reach: number; top: number; kind: TreeKind; seed: number }

export function grow(kind: TreeKind, seed: number): Skeleton {
  const r = rng(seed), nodes: Node[] = [], step = Math.max(0.16, kind.crown[0][3] * 0.085), lean = kind.lean ?? [0, 0];
  const add = (p: Vector3, up: number) => { nodes.push({ p, up, r: 0, kids: [], left: 0, depth: up < 0 ? 0 : nodes[up].depth + 1 }); if (up >= 0) nodes[up].kids.push(nodes.length - 1); return nodes.length - 1; };
  const goals: Vector3[] = [], puffs: Puff[] = [], gold = 2.39996;
  for (const [cx, cy, cz, rx, ry] of kind.crown) {
    const n = Math.max(4, Math.round(5 + rx * 1.5 * (kind.airy ?? 1))), turn = r() * 6.283;
    for (let i = 0; i < n; i++) {
      // Spread evenly over the crown, more above than below, each pushed about so that no two crowns are the same.
      const h = 1 - ((i + 0.5) / n) * 1.55 + (r() - 0.5) * 0.25, q = Math.sqrt(Math.max(0, 1 - h * h)), a = turn + i * gold + (r() - 0.5) * 0.7, d = 0.62 + 0.26 * r(), size = (0.31 + 0.17 * r()) * (kind.puff ?? 1);
      puffs.push({ c: v3(cx + Math.cos(a) * q * rx * d, cy + h * ry * d * (h < 0 ? 0.75 : 1), cz + Math.sin(a) * q * rx * d), rx: rx * size, ry: Math.min(rx, ry * 1.15) * size * 0.8 });
    }
  }
  const room = puffs.reduce((a, p) => a + p.rx * p.rx * p.ry, 0);
  for (const p of puffs) for (let i = 0; i < (kind.points * p.rx * p.rx * p.ry) / room; i++) { const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), d = (0.15 + 0.85 * r()) ** 0.5; goals.push(v3(p.c.x + Math.cos(a) * q * p.rx * d, p.c.y + h * p.ry * d, p.c.z + Math.sin(a) * q * p.rx * d)); }
  // The trunk rises to where the tree forks, wandering a little. Kikar comes up as several stems from one root.
  const stems = kind.stems ?? 1, root = add(v3(0, -0.25, 0), -1);
  for (let s = 0; s < stems; s++) {
    let at = root, x = 0, z = 0; const a = (s / stems) * 6.283 + seed, out = stems > 1 ? 0.3 : 0, n = Math.ceil((kind.fork * (0.8 + 0.4 * r() * (stems > 1 ? 1 : 0.4)) + 0.25) / 0.3); let wx = r() - 0.5, wz = r() - 0.5;
    for (let i = 1; i <= n; i++) { wx += (r() - 0.5) * 0.7; wz += (r() - 0.5) * 0.7; x += (lean[0] + Math.cos(a) * out + wx * 0.22) * 0.3; z += (lean[1] + Math.sin(a) * out + wz * 0.22) * 0.3; at = add(v3(x, -0.25 + i * 0.3, z), at); }
    // The heavy limbs leave at uneven heights, bend as they go, and split again and again on the way out.
    const limbs = kind.limbs ?? (stems > 1 ? 2 : 3), turn = r() * 6.283, tall = kind.crown[0][1] - kind.fork;
    const limb = (from: number, b: number, flat: number, len: number, order: number) => {
      const k = Math.max(3, Math.round(len / 0.28)), split = Math.floor(k * (0.4 + 0.25 * r())); let m = from, p = nodes[from].p.clone(), wob = 0, dip = 0;
      for (let i = 0; i < k; i++) {
        wob += (r() - 0.5) * 1.5; dip += (r() - 0.5) * 0.45; const f = flat * (1 - (i / k) * 0.35), a = b + wob * 0.38; p = p.clone().add(v3(Math.cos(a) * f, 0.62 + dip * 0.6, Math.sin(a) * f).normalize().multiplyScalar(0.28)); m = add(p, m);
        if (order < 2 && i === split) limb(m, a + (r() < 0.5 ? -1 : 1) * (0.7 + 0.6 * r()), 0.55 + 0.5 * r(), len * (0.6 + 0.25 * r()), order + 1); else if (order < 3 && i > 1 && r() < 0.16) limb(m, r() * 6.283, 0.7 + 0.5 * r(), 0.5 + 0.5 * r(), 3);
      }
    };
    for (let l = 0; l < limbs; l++) { let m = at; for (let q = 0; q < Math.min(l * 2, 4); q++) m = nodes[m].up > 1 ? nodes[m].up : m; limb(m, turn + (l / limbs) * 6.283 + (r() - 0.5) * 0.9, 0.5 + r() * 0.7, tall * (0.5 + 0.3 * r()), 0); }
  }
  const first = 2 + Math.ceil(kind.fork / 0.3) * (stems > 1 ? 0 : 1); const near = goals.map(() => ({ n: -1, d: 1e9 })); let from = 0;
  for (let turn = 0; turn < 160 && goals.length; turn++) {
    const to = nodes.length;
    for (let g = 0; g < goals.length; g++) for (let n = from; n < to; n++) { if (n < first) continue; const d = goals[g].distanceToSquared(nodes[n].p); if (d < near[g].d) { near[g].d = d; near[g].n = n; } }
    from = to; const pull = new Map<number, Vector3>(), kill = step * step * 3.2;
    for (let g = goals.length - 1; g >= 0; g--) { if (near[g].d < kill) { goals.splice(g, 1); near.splice(g, 1); continue; } const v = pull.get(near[g].n) ?? pull.set(near[g].n, v3()).get(near[g].n)!; v.add(goals[g].clone().sub(nodes[near[g].n].p).normalize()); }
    if (!pull.size) break;
    for (const [n, v] of pull) {
      const q = nodes[n], back = q.up >= 0 ? q.p.clone().sub(nodes[q.up].p).normalize() : v3(0, 1, 0), d = v.normalize().addScaledVector(back, 0.55).add(v3(r() - 0.5, r() - 0.35, r() - 0.5).multiplyScalar(0.5)).normalize(), p = q.p.clone().addScaledVector(d, step);
      if (q.kids.length < 4 && !q.kids.some((k) => nodes[k].p.distanceToSquared(p) < step * step * 0.12)) add(p, n);
      else for (const w of near) if (w.n === n) w.d = Math.min(w.d, kill * 0.99); // Nothing more to gain here.
    }
  }
  for (let pass = 0; pass < 2; pass++) { const was = nodes.map((n) => n.p.clone()); nodes.forEach((n, i) => { if (n.up > 0 && n.kids.length) n.p.copy(was[i]).multiplyScalar(0.5).addScaledVector(was[n.up], 0.25).addScaledVector(was[n.kids[0]], 0.25); }); }
  // Each branch is as thick as the twigs it feeds, then the whole tree is fitted to its trunk size.
  const tip = 0.007, e = 2.35; for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; n.r = n.kids.length ? n.kids.reduce((a, k) => a + nodes[k].r ** e, 0) ** (1 / e) : tip; n.kids.sort((a, b) => nodes[b].r - nodes[a].r); }
  const fit = Math.log((kind.trunk * (stems > 1 ? 1.35 : 1)) / tip) / Math.log(nodes[root].r / tip); for (const n of nodes) n.r = tip * (n.r / tip) ** fit;
  for (let i = nodes.length - 1; i >= 0; i--) nodes[i].left = nodes[i].kids.length ? 1 + Math.max(...nodes[i].kids.map((k) => nodes[k].left)) : 0;
  // No sudden steps: a limb leaves the trunk nearly as thick as the trunk, then tapers.
  for (const n of nodes) n.kids.forEach((k, i) => { const thick = kind.trunk * 0.32; if (n.r > thick) nodes[k].r = Math.max(nodes[k].r, Math.min(n.r * (i ? 0.6 : 0.9), n.r - thick * 0.04, 0.008 + nodes[k].left * 0.016)); });
  const [cx, cy, cz, rx] = kind.crown[0], top = Math.max(...nodes.map((n) => n.p.y)); return { nodes, centre: v3(cx, cy - 0.6, cz), reach: rx * 1.15, top, kind, seed, puffs };
}

/** Detail 0 is for standing next to, 1 across the street, 2 far away. */
export function treeMesh(s: Skeleton, detail: 0 | 1 | 2): Buf {
  const b = new Buf(), { nodes, kind } = s, r = rng(s.seed + 5), bark = new Color(kind.bark), white = kind.tint.map((t) => new Color(t)), sway = (p: Vector3) => Math.min(1, Math.max(0, (p.y - 1.5) / s.top)) ** 1.5, least = [0.0085, 0.026, 0.08][detail];
  const started = [1];
  const chain = (first: number) => {
    const list = nodes[first].up > 0 ? [nodes[first].up, first] : [first]; let n = first;
    while (nodes[n].kids.length) { const [main, ...rest] = nodes[n].kids; for (const k of rest) if (nodes[k].r >= least) started.push(k); if (nodes[main].r < least) break; list.push(main); n = main; }
    if (list.length < 2) return; let use = list; const R = nodes[first].r; const skip = detail === 0 ? (R < 0.03 ? 2 : 1) : detail === 1 ? 2 : 4; if (skip > 1) use = list.filter((_, i) => i % skip === 0 || i === list.length - 1);
    const round = detail === 0 ? (R > 0.12 ? 22 : R > 0.05 ? 8 : R > 0.02 ? 5 : 3) : detail === 1 ? (R > 0.1 ? 10 : R > 0.05 ? 5 : 3) : 4, trunk = nodes[first].up <= 0;
    tube(b, use.map((i) => nodes[i].p.clone()), use.map((i, j) => (j === 0 && !trunk ? Math.min(nodes[i].r, R * 1.15) : nodes[i].r) * (trunk ? 1 + 0.5 * Math.exp(-Math.max(0, nodes[i].p.y) / 0.3) : 1)), round, bark, BARK, {
      flex: use.map((i) => sway(nodes[i].p) * 0.5), shade: (y) => 0.8 + 0.2 * Math.min(1, y / 0.6),
      // Old trunks here are fluted like several stems grown into one, and spread into roots at the foot.
      lump: R > 0.07 && detail < 2 ? (a, y) => { const k = trunk ? 1 : 0.55; return 1 + k * (0.1 * Math.sin(a * 3 + s.seed + y * 0.9) + 0.07 * Math.sin(a * 5 - y * 1.7 + 1) + 0.04 * Math.sin(a * 8 + y * 2.6) + 0.05 * Math.sin(y * 4.1 + a * 2)) + (trunk ? 0.5 * Math.max(0, Math.sin(a * 5 + s.seed)) ** 1.5 * Math.exp(-Math.max(0, y) / 0.28) : 0); } : undefined,
    });
  };
  while (started.length) chain(started.pop()!);
  const tips = nodes.map((n, i) => [n, i] as const).filter(([n]) => n.depth > 4 && n.left < 6 && n.p.y > kind.fork).map(([, i]) => i), every = [1, 3, 11][detail], grown = [1, 1.2, 2.2][detail], low = Math.min(...kind.crown.map((c) => c[1] - c[4]));
  // Each twig belongs to the puff it stands in, which decides how it is lit; some twigs are bare.
  const home = new Map<number, Puff>(), leafy = tips.filter((t) => { const p = nodes[t].p; let best = s.puffs[0], d = 1e9; for (const q of s.puffs) { const e = ((p.x - q.c.x) ** 2 + (p.z - q.c.z) ** 2) / q.rx ** 2 + (p.y - q.c.y) ** 2 / q.ry ** 2; if (e < d) { d = e; best = q; } } home.set(t, best); return d < 1.9 && r() >= (kind.bare ?? 0); });
  const tones = new Map(s.puffs.map((p) => [p, 0.86 + 0.26 * r()] as const));
  for (let i = 0; i < kind.leaves; i++) {
    const t = leafy[Math.floor(r() * leafy.length)], n = nodes[t], back = nodes[Math.max(0, n.up)], puff = home.get(t)!, along = n.p.clone().sub(back.p).normalize(), out = n.p.clone().sub(puff.c).divide(v3(puff.rx, puff.ry, puff.rx)), deep = Math.min(1, out.length()), far = Math.min(1.1, n.p.clone().sub(s.centre).length() / s.reach); out.normalize();
    const dir = along.multiplyScalar(0.55).addScaledVector(out, 0.6).add(v3((r() - 0.5) * 1.7, (r() - 0.45) * 1.2 - (kind.droop ?? 0.08), (r() - 0.5) * 1.7)).normalize(), face = v3(r() - 0.5, 0.55 + r() * 0.6, r() - 0.5).normalize(), at = n.p.clone().lerp(back.p, r()), size = kind.size * (0.7 + 0.5 * r()), leaf = kind.leaf[Math.floor(r() * kind.leaf.length)], cells = (detail ? WIDE[leaf] : CELL[leaf]) as number[][], cell = cells[Math.floor(r() * cells.length)], tint = white[Math.floor(r() * white.length)], lift = Math.min(1, Math.max(0, (at.y - low) / (s.top - low)));
    if (i % every) continue;
    // Light thins out towards the middle and the underside of the crown.
    const shade = (0.55 + 0.45 * deep) * (0.6 + 0.45 * far) * (0.66 + 0.42 * (0.5 + 0.5 * out.y)) * (0.82 + 0.22 * lift) * (0.84 + 0.32 * r()) * tones.get(puff)! * 1.12, round = out.clone().add(v3(0, 0.3, 0)).normalize();
    twig(b, cell, at, dir, face, size * grown, round, tint, shade, 0.5 + 0.5 * sway(at), detail === 0 && i % 3 === 0);
  }
  return b;
}
