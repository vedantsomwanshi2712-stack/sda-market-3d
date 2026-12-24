/** The soft dark where feet and wheels meet the ground. Sun shadows are too coarse for it, and in the shade there are none. One draw call for all. */
import * as THREE from 'three';
import type { Shown } from './vehicles';

/** Half width and half length of the dark, and how dark it is. */
const SIZE: Record<Shown['kind'], [number, number, number]> = { sedan: [0.98, 2.1, 0.8], hatch: [0.95, 2.0, 0.8], tall: [0.92, 1.9, 0.8], suv: [1.0, 2.25, 0.78], carrier: [1.0, 2.45, 0.78], bus: [1.5, 6.1, 0.8], auto: [0.75, 1.35, 0.68], scooter: [0.26, 0.9, 0.5], motorbike: [0.26, 0.95, 0.5] };
const FEET: [number, number, number] = [0.3, 0.26, 0.5], EDGE = 0.32, SEEN = 60;

export class Contact {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private n = 0; private kind: THREE.InstancedBufferAttribute; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  constructor(private most = 420) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.kind = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3); this.kind.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.kind);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      vertexShader: 'attribute vec3 spot; varying vec3 vPatch; varying vec2 vAt; void main() { vPatch = spot; vAt = position.xz * (spot.xy + EDGE); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
      // Distance to a rounded box: full dark under it, fading out past its edge.
      fragmentShader: 'varying vec3 vPatch; varying vec2 vAt; void main() { float r = min(vPatch.x, vPatch.y) * 0.8; vec2 d = abs(vAt) - vPatch.xy + r; float far = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r, k = smoothstep(EDGE * 0.95, -min(EDGE, r), far); gl_FragColor = vec4(vec3(1.0 - vPatch.z * k), 1.0); }', defines: { EDGE: EDGE.toFixed(2) } }), most);
    this.mesh.name = 'contact'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.count = 0;
  }
  start() { this.n = 0; }
  private put(x: number, y: number, z: number, heading: number, pitch: number, [w, l, dark]: [number, number, number], eye: THREE.Vector3) {
    const far = Math.hypot(x - eye.x, z - eye.z); if (far > SEEN || this.n >= this.most) return;
    this.mesh.setMatrixAt(this.n, this.m.compose(this.p.set(x, y + 0.012, z), this.q.setFromEuler(this.e.set(pitch, heading, 0)), this.s.set(w + EDGE, 1, l + EDGE))); this.kind.setXYZ(this.n++, w, l, dark * Math.min(1, (SEEN - far) / 12));
  }
  vehicle(v: Shown, eye: THREE.Vector3) { this.put(v.x, v.y, v.z, v.heading, v.pitch, SIZE[v.kind], eye); }
  person(x: number, y: number, z: number, heading: number, eye: THREE.Vector3) { this.put(x, y, z, heading, 0, FEET, eye); }
  done() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.kind.needsUpdate = true; }
}
