/**
 * The sun's shadow picture. Buildings, trees and poles stand still, so their shadows are kept and only people and vehicles are drawn into it afresh.
 * When you have walked far enough, the next picture is drawn bit by bit behind the scenes and swapped in, so no single frame has to wait for it.
 */
import * as THREE from 'three';

const SIZE = 4096, HALF = 54, AHEAD = 18, /** Metres the wanted middle may drift before a new picture is started, and before it can't wait. */ DRIFT = 12, JUMP = 45;
/** What stands still, in the order it is drawn, one a frame. Anything not listed is taken to move. */
const STILL = [/^flora$/, /^shops/, /^street$/, /^(route|plain|sign)/];

type Pass = (lights: THREE.Light[], scene: THREE.Object3D, camera: THREE.Camera) => void;

export class Shade {
  /** Stops all drawing of shadows, for places the sun doesn't reach. */ paused = false;
  /** Leaves out what moves, on machines that can't keep up. */ bare = false; private copied = false;
  /** Draws every caster from scratch into one picture, for reflections and counting. */ whole = false;
  private live: THREE.WebGLRenderTarget; private kept: THREE.WebGLRenderTarget; private next: THREE.WebGLRenderTarget;
  private at = new THREE.Vector3(1e9, 0, 0); private to = new THREE.Vector3(); private want = new THREE.Vector3(); private step = -1; private stale = true;

  constructor(private renderer: THREE.WebGLRenderer, readonly sun: THREE.DirectionalLight, private sunDir: THREE.Vector3, private size = SIZE) {
    const s = sun.shadow, c = s.camera; sun.castShadow = true; s.mapSize.setScalar(size); s.bias = -0.0004; s.normalBias = 0.04; s.radius = 1.8; c.left = c.bottom = -HALF; c.right = c.top = HALF; c.near = 1; c.far = 260; c.updateProjectionMatrix();
    [this.live, this.kept, this.next] = [0, 1, 2].map(() => this.picture()); s.map = this.live;
    const map = renderer.shadowMap as unknown as { render: Pass }, pass = map.render.bind(map); map.render = (l, scene, camera) => { if (!l.includes(sun)) pass(l, scene, camera); else if (!this.paused) this.draw(() => pass(l, scene, camera), scene); }; // three also draws small scenes of its own, for the sky's light
  }
  /** Sixteen bits of depth over 260 m is a step of 4 mm, far below the offset that keeps surfaces from shading themselves. */
  private picture() {
    const t = new THREE.WebGLRenderTarget(this.size, this.size, { format: THREE.RedFormat }), d = (t.depthTexture = new THREE.DepthTexture(this.size, this.size, THREE.UnsignedShortType));
    d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return t;
  }

  /** Say where the eye is and which way it looks, once a frame before drawing. */
  follow(eye: THREE.Vector3, look: THREE.Vector3) { this.want.copy(look).setY(0).multiplyScalar(AHEAD).add(eye).setY(0); }
  /** The sun moved, so nothing kept is right any more. */
  changed() { this.stale = true; }

  /** Centres the shadows on a spot on the ground. */
  aim(f: THREE.Vector3) {
    const s = this.sun, texel = (HALF * 2) / this.size;
    // Move the shadow window in whole texels, in the light's own axes, so shadow edges don't jump when it moves.
    const right = new THREE.Vector3(0, 1, 0).cross(this.sunDir).normalize(), up = this.sunDir.clone().cross(right), a = Math.round(f.dot(right) / texel) * texel, b = Math.round(f.dot(up) / texel) * texel;
    s.target.position.copy(right.multiplyScalar(a)).addScaledVector(up, b); s.position.copy(s.target.position).addScaledVector(this.sunDir, 130); s.updateMatrixWorld(); s.target.updateMatrixWorld();
  }

  private draw(pass: () => void, scene: THREE.Object3D) {
    const shadow = this.sun.shadow; if (this.whole) { shadow.map = this.live; pass(); this.stale = true; this.copied = false; return; }
    const sm = this.renderer.shadowMap; if (!sm.autoUpdate && !sm.needsUpdate) return;
    const still: THREE.Object3D[][] = STILL.map(() => []), moving: THREE.Object3D[] = [];
    scene.traverseVisible((o) => { if (!o.castShadow || o === this.sun) return; const k = STILL.findIndex((r) => r.test(o.name)); (k < 0 ? moving : still[k]).push(o); });
    const all = [...still.flat(), ...moving], only = (list: THREE.Object3D[], into: THREE.WebGLRenderTarget, at: THREE.Vector3, fresh: boolean) => {
      const on = new Set(list), wipe = this.renderer.clear; for (const o of all) o.castShadow = on.has(o); if (!fresh) this.renderer.clear = () => {};
      shadow.map = into; this.aim(at); sm.needsUpdate = true; try { pass(); } finally { this.renderer.clear = wipe; for (const o of all) o.castShadow = true; shadow.map = this.live; }
    };
    const swap = () => { [this.kept, this.next] = [this.next, this.kept]; this.at.copy(this.to); this.step = -1; this.copied = false; };
    const off = this.at.distanceTo(this.want);
    if (this.stale || off > JUMP) { this.to.copy(this.want); only(still.flat(), this.next, this.to, true); swap(); this.stale = false; }
    else { if (this.step < 0 && off > DRIFT) { this.step = 0; this.to.copy(this.want); } if (this.step >= 0) { only(still[this.step], this.next, this.to, this.step === 0); if (++this.step === STILL.length) swap(); } }
    // Without moving things the live picture only changes when the kept one does.
    if (this.bare && this.copied) { this.aim(this.at); return; } this.copy(); this.copied = this.bare; if (!this.bare) only(moving, this.live, this.at, false); else this.aim(this.at);
  }

  /** Starts the live picture from the kept one. */
  private copy() {
    const r = this.renderer, gl = r.getContext() as WebGL2RenderingContext, frame = (t: THREE.WebGLRenderTarget) => (r.properties.get(t) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer, was = r.getRenderTarget(), face = r.getActiveCubeFace();
    r.setRenderTarget(this.live); r.state.setScissorTest(false); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame(this.kept)); gl.blitFramebuffer(0, 0, this.size, this.size, 0, 0, this.size, this.size, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame(this.live)); r.setRenderTarget(was, face);
  }
}
