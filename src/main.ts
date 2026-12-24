import './ui/style.css';
import { openFiles, progress, tidy } from './core/files';
import { WANTED } from './core/wanted';
import { graphics, light, reopen, soft, started, starting, touch } from './core/power';
import { trouble, watch } from './ui/trouble';
import { layouts } from './core/layout';
import { build } from './world/build';
import { Collision } from './world/collision';
import { Player, blend, type MoveInput, type Pose } from './player/player';
import { Crowd } from './life/crowd';
import { Traffic } from './life/traffic';
import { WorldView } from './render/scene';
import { AudioEngine, makeSounds } from './audio/engine';
import { WAY_IN } from './rooms/plan';
import { MOST, Pace } from './core/pace';
import { Autopilot } from './core/autopilot';
import { findCosts, type Spot } from './render/cost';
import { Wayfinder } from './core/wayfinder';
import { Minimap } from './ui/minimap';
import { Pointer } from './ui/pointer';
import { loadSettings, saveSettings } from './ui/settings';
import { done, startReport, stamp, turn } from './core/start';
import { TICK, WALK } from './core/config';
import { clamp } from './core/geom';
import { FollowCamera } from './player/follow';
import { Avatar } from './render/avatar';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const params = new URLSearchParams(location.search), rad = Math.PI / 180;
if (!graphics) { trouble('This browser can\'t draw 3D here (WebGL 2 is missing or switched off). Try Chrome, or update the browser.'); throw new Error('WebGL 2 is missing'); }
starting(); await openFiles(WANTED);
const layout = layouts[params.get('layout') ?? ''] ?? layouts.real;
const built = build(layout), world = new Collision(built), player = new Player(world);
const crowd = new Crowd(layout, world, built.dressing.street.pieces), traffic = new Traffic(layout);
const canvas = $<HTMLCanvasElement>('#view'), view = new WorldView(canvas, built, params.has('quick')), map = new Minimap($('#map'), built);
const entrance = layout.points['market-front'], pointer = entrance && new Pointer($('#way'), new Wayfinder(world, entrance));
const follow = new FollowCamera(world), avatar = new Avatar(view, world);
avatar.ready.catch((e) => console.error('The third-person character could not be loaded', e));
const settings = loadSettings();

const shot = layout.views[params.get('shot') ?? ''];
let yaw = 0, pitch = 0, walking = false, frozen = false, dragMode = false, audio: AudioEngine | null = null, sounds: Map<string, Float32Array[]> | null = null;
let pilot: Autopilot | null = null, bench: { frames: number[]; own: number[]; waits: { ms: number; own: number; at: number; x: number; z: number }[]; calls: number; triangles: number; left: number; /** Set while going into Helter Skelter, after the 60 seconds: what the walk before it gave. */ walk?: string } | null = null;
let falls = 0, shotReady = false;
const keys = new Set<string>(), stick = { x: 0, y: 0 };

// ---------- moving about ----------
function teleport(name: string) {
  const p = layout.points[name]; if (!p) throw new Error(`No point called ${name}. Try: ${Object.keys(layout.points).join(', ')}`);
  player.teleport(p.at[0], p.at[1], p.at[2]); yaw = -p.yaw * rad; pitch = 0; before = now = player.pose();
}
function toSafety() {
  const far = (a: number[]) => Math.hypot(a[0] - player.x, a[2] - player.z) + Math.abs(a[1] - player.y) * 20;
  const best = Object.entries(layout.points).sort((a, b) => far(a[1].at) - far(b[1].at))[0][0]; teleport(best); hint('Moved to the nearest safe spot');
}
let before: Pose, now: Pose; teleport(layout.start);
player.onFootfall = (f) => { falls++; audio?.footstep(f); };

function input(): MoveInput {
  if (pilot) return pilot.next(player);
  const on = (...k: string[]) => (k.some((c) => keys.has(c)) ? 1 : 0);
  return {
    forward: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') - stick.y, right: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + stick.x,
    jog: !!on('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > 0.97, yaw,
  };
}
const look = (dx: number, dy: number, k = 0.0021) => { yaw -= dx * k * settings.look; pitch = clamp(pitch - dy * k * settings.look, -1.48, 1.48); };

// ---------- start, pause, settings ----------
const panel = $('#panel'), go = $<HTMLButtonElement>('#go'), form = $<HTMLFormElement>('#set');
function hint(text: string) { const h = $('#hint'); h.textContent = text; h.classList.add('on'); clearTimeout(hintTimer); hintTimer = window.setTimeout(() => h.classList.remove('on'), 3200); }
let hintTimer = 0, retry = 0;
function applySettings() {
  view.camera.fov = settings.fov; view.camera.updateProjectionMatrix(); $('#map').hidden = !settings.map; audio?.volumes(settings); saveSettings(settings);
  for (const el of form.elements) if (el instanceof HTMLInputElement) { const v = settings[el.name as keyof typeof settings]; if (el.type === 'checkbox') el.checked = v as boolean; else el.value = String(v); }
}
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => { const el = e.target as HTMLInputElement; Object.assign(settings, { [el.name]: el.type === 'checkbox' ? el.checked : +el.value }); applySettings(); });

function resume() {
  if (!audio && sounds) {
    // If sound can't start, you should still be able to walk.
    try { audio = new AudioEngine(sounds, layout, traffic.vehicles); } catch (e) { console.error(e); hint('Sound could not start in this browser'); }
  }
  void audio?.ctx.resume(); audio?.volumes(settings);
  walking = true; panel.hidden = true; $('#menu').hidden = $('#swap').hidden = !touch; $('#stick').hidden = !touch;
  if (!touch && !pilot) grabMouse();
}
function pause() {
  if (!walking || pilot) return;
  walking = false; keys.clear(); stick.x = stick.y = 0; panel.hidden = false; go.textContent = 'Keep walking'; $('#intro').hidden = true;
}
/** Hides the pointer so the mouse turns your head. If the browser won't allow it, drag to look instead. */
async function grabMouse(second = false) {
  try { await canvas.requestPointerLock(); dragMode = false; } catch {
    // Chrome refuses for about a second after Esc, so ask once more before falling back.
    clearTimeout(retry);
    if (!second) retry = window.setTimeout(() => { if (walking && !document.pointerLockElement) void grabMouse(true); }, 1400);
    else { dragMode = true; hint('Hold the mouse button and drag to look around'); }
  }
}
function swapView() { settings.third = !settings.third; applySettings(); hint(settings.third ? 'Third person' : 'First person'); }
$('#swap').addEventListener('click', swapView);
go.addEventListener('click', resume);
$('#menu').addEventListener('click', pause);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('mousemove', (e) => { if (walking && !pilot && (document.pointerLockElement || (e.buttons & 1 && !touch))) look(e.movementX, e.movementY); });
canvas.addEventListener('click', () => { if (walking && !touch && !pilot && !document.pointerLockElement && !dragMode) void grabMouse(); });
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { if (pilot) finishBench(true); else if (walking) pause(); return; }
  if (e.code === 'KeyN' && !e.repeat) { settings.muted = !settings.muted; applySettings(); hint(settings.muted ? 'Sound off' : 'Sound on'); }
  if (!walking || pilot) return;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyV' && !e.repeat) swapView();
  if (e.code === 'KeyM' && !e.repeat) { settings.map = !settings.map; applySettings(); }
  if (e.code === 'KeyR' && !e.repeat) toSafety();
  if (e.code === 'KeyT' && !e.repeat) { const late = view.hour < 14; view.setTime(late ? 17.4 : 10.5); hint(late ? 'Golden evening' : 'Late morning'); }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); if (e.key === 'Meta') keys.clear(); });
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', () => view.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); void audio?.ctx.suspend(); } else if (walking) void audio?.ctx.resume(); });

// ---------- phones: stick on the left, drag anywhere else to look ----------
if (touch) {
  document.body.classList.add('touch');
  const base = $('#stick'), knob = base.querySelector('i')!; let last: { id: number; x: number; y: number } | null = null;
  const push = (e: PointerEvent) => {
    const b = base.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 48, y = (e.clientY - b.top - b.height / 2) / 48; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 37}px, ${y * 37}px)`;
  };
  base.addEventListener('pointerdown', (e) => { base.setPointerCapture(e.pointerId); push(e); });
  base.addEventListener('pointermove', (e) => { if (base.hasPointerCapture(e.pointerId)) push(e); });
  for (const n of ['pointerup', 'pointercancel'] as const) base.addEventListener(n, () => { stick.x = stick.y = 0; knob.style.transform = ''; });
  canvas.addEventListener('pointerdown', (e) => { last = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', (e) => { if (last?.id === e.pointerId && walking) { look(last.x - e.clientX, last.y - e.clientY, 0.005); last = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, () => { last = null; });
}

// ---------- speed test ----------
function startBench() {
  teleport('forecourt'); pilot = new Autopilot([...layout.route.slice(1), ...[...layout.route].reverse().slice(1)]); bench = { frames: [], own: [], waits: [], calls: 0, triangles: 0, left: 60 };
  resume(); hint('Speed test running for about 75 seconds. Keep this tab in front.');
}
function finishBench(cancelled = false) {
  const b = bench!, room = layout.points['helter-skelter-door']; pilot = null; bench = null;
  if (cancelled) { pause(); return; }
  const sorted = [...b.frames].sort((x, y) => x - y), mid = sorted[Math.floor(sorted.length / 2)], slow = sorted.slice(Math.floor(sorted.length * 0.99)), low = slow.reduce((x, y) => x + y, 0) / slow.length;
  const speed = [`Typical frame rate   ${(1 / mid).toFixed(0)} fps   (goal 60)`, `Slowest 1%           ${(1 / low).toFixed(0)} fps   (goal 30)`], waits = [`Pictures over 25 ms  ${b.waits.length} of ${b.frames.length}`, ...[...b.waits].sort((x, y) => y.ms - x.ms).slice(0, 5).map((w) => `   ${w.ms.toFixed(0)} ms (own work ${w.own.toFixed(0)}) at second ${w.at.toFixed(0)}, spot ${w.x.toFixed(0)}, ${w.z.toFixed(0)}`)];
  const most = [`Draw calls, busiest  ${b.calls}   (limit 300)`, `Triangles, busiest   ${b.triangles.toLocaleString('en')}   (limit 1,500,000)`, `Own work a picture   ${[...b.own].sort((x, y) => x - y)[b.own.length >> 1].toFixed(1)} ms`];
  if (b.walk === undefined && room) {
    // The walk is over. Now up the stairs into Helter Skelter, because going through a door can make the picture stop for a moment.
    teleport('helter-skelter-door'); pilot = new Autopilot(WAY_IN); bench = { frames: [], own: [], waits: [], calls: 0, triangles: 0, left: 15, walk: [...speed, ...most, ...waits].join('\n') }; return;
  }
  const text = [...(b.walk === undefined ? [...speed, ...most, ...waits] : [b.walk, '', 'Going into Helter Skelter', ...speed, ...most, ...waits]), '', `Ready to walk after  ${readyIn.toFixed(1)} s`, startReport(readyIn), `Version              ${__MADE__}${light ? ', lighter' : ''}, look ${pace.level} of ${MOST}`, `Window               ${innerWidth} x ${innerHeight}, pixel ratio ${view.renderer.getPixelRatio()}`].join('\n');
  console.log(text); $('#result h1').textContent = 'Speed test'; $('#result pre').textContent = text; $('#result').hidden = false; pause(); panel.hidden = true;
}
/** Times each part of the picture on this machine, at three busy spots. */
async function startCosts() {
  const spots = [['arrival', '07-arrival'], ['Sandoz', '20-sandoz'], ['Chaayos', '48-chaayos'], ['door', '60-helter-door'], ['inside', '63-helter-bar']].flatMap(([name, v]): Spot[] => { const at = layout.views[v]; return at ? [{ name, ...at }] : []; }).slice(0, Number(params.get('costs')) || 5), was = loaded;
  panel.hidden = true; await view.rooms.load(); loaded = false; frozen = costing = true; traffic.step(2);
  try {
    const text = await findCosts(view, __MADE__, spots, (s) => { view.camera.position.set(s.at[0], s.at[1], s.at[2]); view.camera.rotation.set(s.pitch * rad, -s.yaw * rad, 0); view.adapt(0, 10); view.moving(crowd, traffic, player); }, hint);
    console.log(text); $('#result h1').textContent = 'What is slow'; $('#result pre').textContent = text; $('#result').hidden = false;
  } finally { costing = frozen = false; loaded = was; }
}
$('#costs').addEventListener('click', () => void startCosts());
$('#copy').addEventListener('click', () => void navigator.clipboard.writeText($('#result pre').textContent ?? '').then(() => { $('#copy').textContent = 'Copied'; setTimeout(() => { $('#copy').textContent = 'Copy these numbers'; }, 1500); }));
$('#bench').addEventListener('click', startBench);
$('#shut').addEventListener('click', () => { $('#result').hidden = true; panel.hidden = false; });

// ---------- the loop: walking at a fixed 60 steps a second, drawing as often as the screen allows ----------
// A half-loaded world is not worth drawing: it only makes the loading slower.
let loaded = false; void view.ready.then(() => { loaded = true; }, () => undefined);
let costing = false, readyIn = 0; // seconds from opening the page to being able to walk
let last = performance.now(), spare = 0, frameNo = 0, drawEvery = 1, mapWait = 0;
function tick() {
  before = now; player.step(input()); now = player.pose(); avatar.step(player, TICK);
  crowd.step(player.x, player.y, player.z); traffic.step(TICK, [player, ...crowd.walkers]);
  // A slow vehicle on the service road stops for you; if you walk into its side, you slide round it.
  const out = traffic.clear(player.x, player.y, player.z, WALK.radius), free = out && world.resolve(out[0], out[1], player.y); if (free) { [player.x, player.z] = free; now = player.pose(); }
}
const depth = () => clamp((-player.camY - 0.6) / 2.4, 0, 1);
function frame(t: number) {
  requestAnimationFrame(frame);
  const began = performance.now(), real = Math.max(0, (t - last) / 1000), dt = Math.min(0.25, real); last = t;
  if (!frozen) {
    if (walking) { spare += dt; while (spare >= TICK) { tick(); spare -= TICK; } }
    if (!walking) traffic.step(dt, [player, ...crowd.walkers]);
  }
  draw(dt); if (walking && !costing && !fixed && !document.hidden) keepUp(real);
  if (bench) {
    const ms = real * 1000, own = performance.now() - began;
    if (ms > 25) bench.waits.push({ ms, own: bench.own[bench.own.length - 1] ?? 0, at: (bench.walk === undefined ? 60 : 15) - bench.left, x: player.x, z: player.z });
    bench.own.push(own); bench.frames.push(real); bench.calls = Math.max(bench.calls, view.renderer.info.render.calls); bench.triangles = Math.max(bench.triangles, view.renderer.info.render.triangles);
    if ((bench.left -= dt) <= 0) finishBench();
  }
}
/** Follows the speed of this machine: the look eases off a step at a time until walking is smooth. */
const pace = new Pace(soft ? MOST : light ? 3 : 0, light ? 1 : 0); if (params.has('ease')) pace.level = clamp(Number(params.get('ease')), 0, MOST); if (pace.level) view.easeTo(pace.level);
/** `?ease=3` holds one level, for comparing. */ const fixed = params.has('ease');
const keepUp = (real: number) => { if (pace.feed(real)) view.easeTo(pace.level); };
function draw(dt: number) {
  if (costing) return;
  const cam = view.camera;
  if (shot) {
    if (shot.fov) { view.camera.fov = shot.fov; view.camera.updateProjectionMatrix(); }
    cam.position.set(shot.at[0], shot.at[1], shot.at[2]); cam.rotation.set(shot.pitch * rad, -shot.yaw * rad, 0); view.adapt(Math.max(clamp((0.4 - shot.at[1]) / 2.4, 0, 1), view.rooms.update(cam.position)), 10);
  } else {
    if (pilot) { yaw += Math.atan2(Math.sin(pilot.yaw - yaw), Math.cos(pilot.yaw - yaw)) * (1 - Math.exp(-dt * 5)); pitch *= 0.95; }
    const p = blend(before, now, spare / TICK), k = settings.bob ? 1 : 0;
    if (settings.third) follow.place(cam, p, yaw, pitch, dt);
    else { cam.position.set(p.x + Math.cos(yaw) * p.bobX * k, p.eye + p.bobY * k, p.z - Math.sin(yaw) * p.bobX * k); cam.rotation.set(pitch, yaw, 0); }
    avatar.pose(p, player.phase, settings.third && follow.distance > 0.75, dt, yaw);
    view.adapt(Math.max(depth(), view.inside), dt);
    audio?.update({ x: p.x, y: p.eye, z: p.z, yaw }, depth(), view.hour, [player, ...crowd.walkers], dt, view.inside);
    if (walking) pointer?.update(p.x, p.y, p.z, yaw, dt); else pointer?.prepare();
    // The map is small: 20 redraws a second look the same and leave more time for the world.
    if (settings.map && (mapWait -= dt) <= 0) { mapWait = 0.05; map.draw(p.x, p.y, p.z, yaw); }
  }
  if (loaded && frameNo++ % drawEvery === 0) { view.moving(crowd, traffic, player, !shot && settings.third && follow.distance > 0.75 ? { x: now.x, y: now.eye - WALK.eyeHeight, z: now.z, heading: yaw } : undefined); view.render(); }
}

// ---------- hooks for the screenshot and test tools ----------
const hooks = {
  teleport, setTime: (h: number) => view.setTime(h), freeze: (on = true) => { frozen = on; }, look: (y: number, p = 0) => { yaw = y; pitch = p; },
  /** Machines without a graphics chip can draw fewer frames, so movement and sound still run at full speed. */
  drawEvery: (n: number) => { drawEvery = n; },
  points: layout.points, route: layout.route,
  /** Moves the camera of a fixed view, for looking at things up close. */
  view: (at: number[], yaw: number, pitch: number, hour?: number, fov?: number) => { if (!shot) return; Object.assign(shot, { at, yaw, pitch, ...(fov ? { fov } : {}) }); if (hour && hour !== view.hour) view.setTime(hour); view.shade.changed(); draw(0); },
  ready: () => shotReady,
  /** When each part of the start was done. */
  start: () => startReport(performance.now() / 1000),
  weigh: () => view.weigh(),
  signs: () => view.scene.userData.signs as HTMLCanvasElement | undefined,
  /** What costs the most in the last picture: draws and triangles by name, shadow and view counted apart. */
  heavy: () => { const o: Record<string, [number, number]> = {}, r = view.renderer as unknown as { renderBufferDirect: (...a: unknown[]) => void }, was = r.renderBufferDirect, info = view.renderer.info.render; r.renderBufferDirect = function (this: unknown, ...a: unknown[]) { const c = info.calls, t = info.triangles; was.apply(this, a); const n = `${(a[0] as { isOrthographicCamera?: boolean }).isOrthographicCamera ? 'shadow' : 'view'} ${(a[4] as { name: string; type: string }).name || (a[4] as { type: string }).type}`, e = (o[n] ??= [0, 0]); e[0] += info.calls - c; e[1] += info.triangles - t; }; view.render(); r.renderBufferDirect = was; return Object.entries(o).sort((a, b) => b[1][1] - a[1][1]); },
  stats: () => ({
    x: player.x, y: player.y, z: player.z, yaw, eye: now.eye, speed: player.speed, footfalls: falls, stridePhase: player.phase, walking,
    calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles, exposure: view.eyes, third: settings.third, camera: view.camera.position.toArray(),
    audio: audio && { state: audio.ctx.state, time: audio.ctx.currentTime, level: audio.level(), peak: audio.peak(), steps: audio.log },
  }),
};
declare const __MADE__: string;
declare global { interface Window { __sda: typeof hooks } }
window.__sda = hooks;

$('#tag').textContent = layout.label;
$('#music').hidden = !layout.sounds.some((s) => s.type === 'music');
applySettings();
if (shot) {
  panel.hidden = true; $('#map').hidden = true; frozen = true; traffic.step(2);
} else {
  // Sound is never worth waiting for: without it you can still walk.
  const hear = Promise.race([makeSounds(layout, () => undefined).then((s) => { stamp('sounds'); return s; }), new Promise<null>((f) => setTimeout(f, 45000, null))]).catch((e) => { console.error('No sound:', e); return null; });
  const PARTS = ['people and vehicles', 'shops shaped', 'surfaces', 'pictures', 'light and reflections', 'sounds', 'first picture'], NEXT: Record<string, string> = { 'people and vehicles': 'Bringing in the people', 'shops shaped': 'Building the shops', surfaces: 'Preparing the surfaces', pictures: 'Unpacking the pictures', 'light and reflections': 'Turning on the light', sounds: 'Getting the sounds ready', 'first picture': 'Drawing the first picture' };
  const where = () => (progress.of && progress.files < progress.of ? `Downloading… ${Math.floor((progress.files / progress.of) * 100)}%` : `${NEXT[PARTS.find((p) => !done().includes(p)) ?? 'first picture']}… (${PARTS.filter((p) => done().includes(p)).length + 1} of ${PARTS.length})`);
  const stop = watch(where, (text) => { go.textContent = text; });
  void Promise.all([view.ready, hear]).then(async ([, s]) => {
    // The first picture takes much longer than the others, because the graphics chip gets everything with it. Nobody should be walking yet.
    await turn(); draw(0); await turn(); await turn(); stamp('first picture');
    stop(); started(); sounds = s; readyIn = performance.now() / 1000; go.disabled = false; go.textContent = 'Start walking'; go.focus();
    // Helter Skelter's inside is a long walk away, so it is built from here on, in small pieces between the pictures.
    void view.finish().then(() => { stamp('Helter Skelter'); tidy(); });
    if (params.has('bench')) startBench(); else if (params.has('costs')) void startCosts();
  }).catch((e) => { stop(); console.error(e); trouble(e instanceof Error ? e.message : String(e), where()); });
}
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); trouble('The graphics chip gave up, most likely because it ran out of memory.'); });
$('#detail').textContent = light ? 'Lighter version, picked for this device. Try the full one' : 'Slow or jerky? Try the lighter version';
// Without a graphics chip nothing can make this smooth, so say what to do about it.
if (graphics && /swiftshader|llvmpipe|softpipe|basic render/i.test(graphics.name)) { const n = $('#note'); n.hidden = false; n.textContent = 'This browser is drawing without the graphics chip, so walking will be very slow. In Chrome or Edge, open Settings, then System, and turn on "Use graphics acceleration when available". Then restart the browser.'; }
else if (touch) { const n = $('#note'); n.hidden = false; n.textContent = 'This is made for laptops. Open it on one to see it properly.'; }
$('#detail').addEventListener('click', () => reopen(light ? 'full' : 'light'));
// A fixed view is drawn once and left alone, which keeps screenshots quick.
if (shot) void view.ready.then(() => view.rooms.load()).then(() => { if (shot.hour) view.setTime(shot.hour); draw(0); shotReady = true; window.addEventListener('resize', () => draw(0)); }); else requestAnimationFrame((t) => { last = t; frame(t); });
