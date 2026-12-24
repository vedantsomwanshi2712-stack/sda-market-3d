/** Test stage for trees and street pieces: open /stage.html in `npm run dev`. Not part of the app. */
import * as THREE from 'three';
import { Materials, MAX } from '../../src/render/materials';
import { setTone } from '../../src/render/tone';
import { Sky } from '../../src/render/sky';
import { sunDirection, SKY_POWER, SUN_POWER, EXPOSURE } from '../../src/render/sun';
import { Flora, type Green } from '../../src/props/flora';
import { Street, type StreetList } from '../../src/props/street';
import { Cover } from '../../src/render/cover';
const nothing = new Cover([], []);
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1.8, 0.1, 900);
renderer.setSize(1440, 800); setTone(renderer); renderer.toneMappingExposure = EXPOSURE * 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const uniforms = { sdaLamp: { value: Array.from({ length: MAX }, () => new THREE.Vector3(0, -999, 0)) }, sdaOpen: { value: Array.from({ length: MAX }, () => new THREE.Vector4(1e6, 1e6, 1, 1)) }, sdaDir: { value: Array.from({ length: MAX }, () => new THREE.Vector2(1, 0)) }, sdaSky: { value: new THREE.Vector3(...SKY_POWER) }, sdaBounce: { value: new THREE.Vector3(1, 1, 1) }, sdaLamps: { value: 1 } };
const mats = new Materials(uniforms, 8), sky = new Sky(renderer, mats.pictures), sun = new THREE.DirectionalLight('#fff0d8', SUN_POWER), dir = sunDirection(10.5);
scene.add(sky.dome, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mats.make({ ...mats.set('concrete', 1.7), color: '#cfc8ba' })); { const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 200, uv.getY(i) * 200); } ground.receiveShadow = true; scene.add(ground);
const settled = new Promise<void>((r) => { mats.manager.onLoad = () => r(); }); let flora: Flora | null = null, street: Street | null = null;
const api = {
  async show(list: Green[], things?: StreetList) { await settled; if (flora) scene.remove(flora.mesh); flora = new Flora(list, mats, 8, nothing); scene.add(flora.mesh); if (street) scene.remove(street.mesh); street = null; if (things) { street = new Street(things, mats, 8, nothing); scene.add(street.mesh); await street.ready; } await new Promise((r) => setTimeout(r, 1200)); scene.environment = sky.set('day', dir, 1, sun.color); },
  shot(at: number[], look: number[], fov = 60) { cam.fov = fov; cam.aspect = 1440 / 800; cam.updateProjectionMatrix(); cam.position.set(at[0], at[1], at[2]); cam.lookAt(look[0], look[1], look[2]); sun.target.position.set(look[0], 0, look[2]); sun.position.copy(sun.target.position).addScaledVector(dir, 120); flora?.update(cam.position, 1, true); street?.update(cam.position, true); renderer.render(scene, cam); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
};
Object.assign(window, { stage: api });
