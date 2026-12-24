/** A plain stage for looking at people and vehicles up close, in the app's own light. Open with tools/lineup/shoot.ts. */
import * as THREE from 'three';
import { Materials } from '../../src/render/materials';
import { setTone } from '../../src/render/tone';
import { Sky } from '../../src/render/sky';
import { sunDirection, SUN_POWER, SKY_POWER, EXPOSURE } from '../../src/render/sun';
import { People, type Drawn, type Move } from '../../src/render/people';
import { Vehicles, place, type Shown, type Vehicle } from '../../src/render/vehicles';

const canvas = document.querySelector<HTMLCanvasElement>('#c')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight); setTone(renderer); renderer.toneMappingExposure = EXPOSURE * 1.1; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 900), dir = sunDirection(10.5);
const uniforms = { sdaLamp: { value: Array.from({ length: 12 }, () => new THREE.Vector3(0, -999, 0)) }, sdaOpen: { value: Array.from({ length: 12 }, () => new THREE.Vector4(1e6, 1e6, 1, 1)) }, sdaDir: { value: Array.from({ length: 12 }, () => new THREE.Vector2(1, 0)) }, sdaSky: { value: new THREE.Vector3(...SKY_POWER) }, sdaBounce: { value: new THREE.Vector3(1, 1, 1) }, sdaLamps: { value: 1 } };
const mats = new Materials(uniforms, 4), sky = new Sky(renderer, mats.pictures), pictures = new Promise<void>((r) => { mats.manager.onLoad = r; });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mats.make({ ...mats.set('paving', 1.8), color: '#d8d2ca' })); ground.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 200; }); ground.receiveShadow = true;
const sun = new THREE.DirectionalLight('#fff0d8', SUN_POWER); sun.position.copy(dir).multiplyScalar(60); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(ground, sun, sky.dome);
const people = new People(scene, (o) => mats.make(o), 80), vehicles = new Vehicles(scene, (o) => mats.make(o), 80);
const stage = {
  async ready() { await Promise.all([pictures, people.ready, vehicles.ready]); scene.environment = sky.set('day', dir, 1, new THREE.Color('#fff0d8')); return people.kinds.map((k) => ({ name: k.name, use: k.use, clips: Object.keys(k.clips), dyes: k.dyes.length })); },
  stand(name: string, x: number, z: number, move: Move, phase = 0, dye = 0, heading = Math.PI): Drawn { return { kind: people.kinds.findIndex((k) => k.name === name), dye, x, y: 0, z, heading, size: 1, move, phase, from: move, fromPhase: phase, mix: 1 }; },
  park(kind: Vehicle, x: number, z: number, heading = 0, paint = '#d9dadb', rolled = 0, lean = 0): Shown { return { kind, paint, x, y: 0, z, heading, pitch: 0, lean, rolled }; },
  ride(v: Shown, name: string, move: Move, dye = 0): Drawn { return { ...stage.stand(name, 0, 0, move, 0, dye), on: place(v, new THREE.Matrix4()) }; },
  shoot(list: Drawn[], at: number[], look: number[], fov = 35, lod?: number, cars: Shown[] = []) {
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(at[0], at[1], at[2]); camera.lookAt(look[0], look[1], look[2]); sky.dome.position.copy(camera.position);
    vehicles.draw(cars, lod === undefined ? camera.position : new THREE.Vector3(at[0], at[1], at[2] + lod));
    people.draw(list, lod === undefined ? camera.position : new THREE.Vector3(at[0], at[1], at[2] + lod)); renderer.render(scene, camera); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  },
};
declare global { interface Window { lineup: typeof stage } }
window.lineup = stage;
