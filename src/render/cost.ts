/** Finds what makes a picture slow on this machine: draws the same view with one thing left out at a time, and times each without waiting for the screen. */
import * as THREE from 'three';
import type { WorldView } from './scene';

export interface Spot { name: string; at: number[]; yaw: number; pitch: number }
const GROUPS: [string, (name: string) => boolean][] = [
  ['trees and plants', (n) => n === 'flora'], ['poles, rails, wires', (n) => n === 'street'], ['people', (n) => n === 'people'], ['vehicles', (n) => n === 'vehicles'],
  ['shops', (n) => n.startsWith('shops') && n !== 'shops glass' && n !== 'shops shadow'], ['window glass', (n) => n === 'shops glass'], ['ground and subway', (n) => n.startsWith('route')], ['plain buildings', (n) => n.startsWith('plain')], ['Helter Skelter inside', (n) => n.startsWith('room')],
];

/** Resolves to a short table in milliseconds a picture. `place` puts the camera on a spot, and `say` shows how far it is. */
export async function findCosts(view: WorldView, version: string, spots: Spot[], place: (s: Spot) => void, say: (text: string) => void): Promise<string> {
  const r = view.renderer, gl = r.getContext() as WebGL2RenderingContext, px = new Uint8Array(4), rest = () => new Promise((f) => setTimeout(f, 30)), rows = new Map<string, number[]>();
  // Reading one dot back makes the graphics chip finish everything it was given.
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let hand = 0; const time = async (draw: () => void) => {
    draw(); finish(); await rest(); const t = performance.now(); let n = 0; do { draw(); n++; } while (n < 4 || (n < 12 && performance.now() - t < 120)); hand = (performance.now() - t) / n; finish(); return (performance.now() - t) / n;
  };
  const put = (name: string, ms: number) => { (rows.get(name) ?? rows.set(name, []).get(name)!).push(ms); }, ratio = r.getPixelRatio();
  const gaps: number[] = []; await new Promise<void>((done) => { let last = 0; const step = (t: number) => { if (last) gaps.push(t - last); last = t; if (gaps.length < 40) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); gaps.sort((a, b) => a - b);
  for (const [i, s] of spots.entries()) {
    place(s); view.render(); say(`Finding what is slow: ${i + 1} of ${spots.length}`); const draw = () => view.render();
    const all: THREE.Mesh[] = []; view.scene.traverse((o) => { if (o instanceof THREE.Mesh) all.push(o); });
    put('EVERYTHING', await time(draw)); put('  handing over the work', hand);
    r.shadowMap.autoUpdate = false; put('shadows left as they are', await time(draw)); r.shadowMap.autoUpdate = true; view.shade.whole = true; put('all shadows from scratch', await time(draw)); view.shade.whole = false; draw();
    r.setPixelRatio(ratio / 8); put('tiny picture', await time(draw)); r.setPixelRatio(1); put('pixel ratio 1', await time(draw)); r.setPixelRatio(ratio);
    for (const [name, is] of GROUPS) { const off = all.filter((o) => o.visible && is(o.name)); for (const o of off) o.visible = false; put(`without ${name}`, await time(draw)); for (const o of off) o.visible = true; }
    view.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#888' }); r.shadowMap.autoUpdate = false; put('flat grey, no shadows', await time(draw)); r.shadowMap.autoUpdate = true; view.scene.overrideMaterial.dispose(); view.scene.overrideMaterial = null;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    for (const samples of [4, 0]) { const to = new THREE.WebGLRenderTarget(size.x, size.y, { samples }); r.setRenderTarget(to); put(samples ? 'off screen, smooth edges' : 'off screen, rough edges', await time(draw)); r.setRenderTarget(null); to.dispose(); }
    put('EVERYTHING, again', await time(draw));
  }
  const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown', cell = (v: string) => v.padStart(8);
  return [`Milliseconds a picture (60 fps needs 16.7)`, `${''.padEnd(29)}${spots.map((s) => cell(s.name)).join('')}`, ...[...rows].map(([n, v]) => `${n.padEnd(29)}${v.map((x) => cell(x.toFixed(1))).join('')}`), '', `Screen gap when idle  ${gaps[20].toFixed(1)} ms`, `Version  ${version}`, `Window  ${innerWidth} x ${innerHeight}, pixel ratio ${ratio}`, `Chip  ${chip}`].join('\n');
}
