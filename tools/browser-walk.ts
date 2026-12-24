/**
 * Opens the finished one-file build in a real browser straight from disk, exactly as a double click would,
 * then walks the route both ways on the W key while checking footsteps, echo and sound level.
 */
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { WALK } from '../src/core/config';
import { F, toMap, WAY_IN } from '../src/rooms/plan';

const url = pathToFileURL('dist-single/index.html').href;
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const problems: string[] = [], check = (ok: boolean, what: string) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) problems.push(what); };
async function open(quick = false) {
  const page = await browser.newPage({ viewport: { width: 420, height: 260 } });
  page.on('pageerror', (e) => problems.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  // Locking the real pointer makes headless Chrome send endless empty mouse moves, which pile up until memory runs out. Use a stand-in lock.
  await page.addInitScript({ content: `{
    let held = null; const put = (e) => { held = e; document.dispatchEvent(new Event('pointerlockchange')); };
    Object.defineProperty(document, 'pointerLockElement', { get: () => held });
    Element.prototype.requestPointerLock = async function () { put(this); }; document.exitPointerLock = () => put(null);
  }` });
  await page.goto(quick ? `${url}?quick` : url); await page.waitForFunction(() => window.__sda, null, { timeout: 600000 });
  // Draw few frames from the start: a cloud machine without a graphics chip is too busy to load or take the click otherwise.
  await page.evaluate((q) => window.__sda.drawEvery(q ? 1e9 : 40), quick);
  await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('#go')!.disabled, null, { timeout: 600000 });
  await page.click('#go', { timeout: 600000 }); await page.waitForFunction(() => window.__sda.stats().audio?.state === 'running');
  return page;
}
async function walk(back: boolean) {
  const name = back ? 'back' : 'out', page = await open(true);
  await page.evaluate((b) => window.__sda.teleport(b ? 'back-lane' : 'gate'), back);
  if (back) await page.keyboard.press('KeyV');
  // This part checks movement and sound, so only the first picture is drawn: each one stops everything for about 20 seconds without a graphics chip.
  await page.keyboard.down('KeyW');
  const r = await page.evaluate(async (b) => {
    const s = window.__sda, route = b ? [...s.route].reverse().slice(1) : s.route, peaks = { below: 0, above: 0, sound: 0 }; let i = 0, frames = 0, wasBelow = false; const began = performance.now();
    while (i < route.length && performance.now() - began < 150000) {
      await new Promise((f) => requestAnimationFrame(f)); frames++;
      const p = s.stats(), [x, z] = route[i];
      if (Math.hypot(x - p.x, z - p.z) < 0.6) { i++; continue; }
      s.look(Math.atan2(-(x - p.x), -(z - p.z)));
      peaks.sound = Math.max(peaks.sound, p.audio!.peak);
      if (p.y < -3) { wasBelow = true; peaks.below = Math.max(peaks.below, p.exposure); }
    }
    peaks.above = s.stats().exposure;
    return { arrived: i === route.length, wasBelow, peaks, secs: (performance.now() - began) / 1000, fps: frames / ((performance.now() - began) / 1000), s: s.stats() };
  }, back);
  await page.keyboard.up('KeyW');
  console.log(`Route ${name}: ${r.secs.toFixed(0)} s, ${r.s.footfalls} footsteps, movement loop at ${r.fps.toFixed(0)} frames a second`);
  check(r.arrived && r.wasBelow, `${name}: reached the end through the underpass${r.arrived ? '' : ` (held up at ${r.s.x.toFixed(1)}, ${r.s.y.toFixed(1)}, ${r.s.z.toFixed(1)})`}`);
  check(r.peaks.below > 1.3 && r.peaks.above < 1.1, `${name}: eyes adjust below ground and back again`);
  const steps = r.s.audio!.steps; check(steps.every((q, i) => !i || q.surface !== steps[i - 1].surface || q.variation !== steps[i - 1].variation), `${name}: no footstep sound repeated twice in a row`);
  check(new Set(steps.map((q) => q.surface)).size >= 4, `${name}: footsteps change with the surface (${[...new Set(steps.map((q) => q.surface))].join(', ')})`);
  check(r.s.third === back, `${name}: in ${back ? 'third' : 'first'} person`);
  check(r.peaks.sound < 0.95, `${name}: sound never overloads (highest peak ${r.peaks.sound.toFixed(2)} of 1)`);
  check(r.s.audio!.level > 0.001, `${name}: sound is playing (level ${r.s.audio!.level.toFixed(3)})`);
  await page.waitForTimeout(600); const a = await page.evaluate(() => window.__sda.stats()); await page.waitForTimeout(1200); const b = await page.evaluate(() => window.__sda.stats());
  check(a.footfalls === b.footfalls && a.x === b.x && a.z === b.z, `${name}: footsteps and movement stop on release`);
  await page.close();
}
/** From the lane up the stairs into Helter Skelter, to the windows, and back out, seen from behind. */
async function helter() {
  const page = await open(true); await page.keyboard.press('KeyV');
  // Stops 4 m out, so the camera behind the walker is out of the doorway too.
  const up = WAY_IN, down = [...up].reverse().slice(1).concat([toMap(0.8, 4)]);
  const go = async (route: number[][]) => { await page.keyboard.down('KeyW'); const r = await page.evaluate(async (route) => {
    const s = window.__sda; let i = 0; const began = performance.now();
    while (i < route.length && performance.now() - began < 40000) { await new Promise((f) => requestAnimationFrame(f)); const p = s.stats(), [x, z] = route[i]; if (Math.hypot(x - p.x, z - p.z) < 0.4) { i++; continue; } s.look(Math.atan2(-(x - p.x), -(z - p.z)), -0.12); }
    return { done: i === route.length, s: s.stats() };
  }, route); await page.keyboard.up('KeyW'); return r; };
  const look = async (name: string, dark: boolean) => { await page.evaluate(() => window.__sda.drawEvery(1)); await page.waitForFunction((d) => window.__sda.stats().exposure > 1.35 === d, dark, { timeout: 30000 }).catch(() => undefined); await page.waitForTimeout(1500); await page.screenshot({ path: `shots/${name}.png` }); const e = (await page.evaluate(() => window.__sda.stats())).exposure; await page.evaluate(() => window.__sda.drawEvery(1e9)); return e; };
  await page.evaluate(() => window.__sda.teleport('helter-skelter-door')); const a = await go(up); check(a.done && Math.abs(a.s.y - F) < 0.02, `helter: up the stairs and in to the windows (height ${a.s.y.toFixed(2)})`);
  await page.setViewportSize({ width: 960, height: 540 }); await page.evaluate(() => window.__sda.look(window.__sda.stats().yaw + 3.4, -0.1)); check((await look('67-helter-walker', true)) > 1.2, 'helter: eyes adjust inside');
  const b = await go(down); check(b.done && Math.abs(b.s.y) < 0.02, `helter: back down to the lane (height ${b.s.y.toFixed(2)})`); check((await look('68-helter-outside', false)) < 1.1, 'helter: and back again outside');
  await page.close();
}
async function timing() {
  const page = await open();
  // Drawing a frame in software can stall for over a quarter second, which pauses the walk, so don't draw the world or map while timing.
  await page.keyboard.press('KeyM');
  await page.evaluate(() => window.__sda.drawEvery(1e9)); await page.waitForTimeout(400);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3300);
  const { steps, footfalls } = await page.evaluate(() => { const s = window.__sda.stats(); return { steps: s.audio!.steps, footfalls: s.footfalls }; });
  // Counted in walking time (60 ticks a second): a cloud machine drawing in software stalls, and the walk pauses with it.
  const t = steps.map((s) => s.tick / 60); await page.keyboard.up('KeyW');
  const gaps = t.slice(2).map((v, i) => v - t[i + 1]), mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const target = 1 / (WALK.cadence * Math.pow(WALK.walkSpeed / WALK.strollSpeed, WALK.cadenceExponent));
  check(Math.abs(mean - target) < 0.03, `walking: a footstep sound every ${mean.toFixed(3)} s of walking (target ${target.toFixed(3)})`);
  check(steps.length === footfalls, `every footfall made exactly one sound (${steps.length} of ${footfalls})`);
  await page.evaluate(() => window.__sda.drawEvery(5)); await page.keyboard.press('KeyM');
  const y0 = await page.evaluate(() => window.__sda.stats().yaw); 
  // Headless Chrome cancels out real pointer moves while the pointer is locked, so send the event a mouse would.
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 60, movementY: 0 }))); await page.waitForTimeout(200);
  check((await page.evaluate(() => window.__sda.stats().yaw)) < y0, 'moving the mouse right turns you right');
  await page.keyboard.press('KeyM'); check(await page.locator('#map').isHidden(), 'M hides the map'); await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyR'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(200);
  check(await page.locator('#panel').isVisible(), 'Esc opens settings');
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/settings.png' });
  await page.setViewportSize({ width: 420, height: 260 });
  // Draw few frames: a cloud machine without a graphics chip is too busy to take the click otherwise.
  await page.evaluate(() => window.__sda.drawEvery(40));
  await page.click('#go'); await page.waitForTimeout(300); check(await page.evaluate(() => window.__sda.stats().walking), 'Keep walking resumes');
  await page.close();
}
// One at a time: two copies of the world at once are too much for a machine without a graphics chip. Name a part to run only that one.
const parts = { timing, helter, out: () => walk(false), back: () => walk(true) }, chosen = process.argv.slice(2).filter((a): a is keyof typeof parts => a in parts);
for (const [name, run] of Object.entries(parts)) if (chosen.length ? chosen.includes(name as keyof typeof parts) : name === 'timing' || !process.argv.includes('--quick')) await run();
await browser.close(); console.log(problems.length ? `FAILED: ${problems.join('; ')}` : 'PASSED'); process.exit(problems.length ? 1 : 0);
