/** An empty floor for looking at the walker's movement. Uses the real Player and Avatar, with scripted key presses. */
import * as THREE from 'three';
import { Player, blend, type MoveInput, type Pose } from '../../../src/player/player';
import { Avatar } from '../../../src/render/avatar';
import { TICK } from '../../../src/core/config';
import type { Collision, Ground } from '../../../src/world/collision';
import type { WorldView } from '../../../src/render/scene';

const flat = { y: 0, walk: true, glide: 0, surface: 'paving', tread: 0, s: 0 } as unknown as Ground;
const floor = { ground: () => flat, resolve: (x: number, z: number) => [x, z], depth: () => 0, nextFlight: () => null } as unknown as Collision;
/** What is held down, and from which second. yaw is where the camera looks, in degrees. */
const SCRIPT: [number, Partial<MoveInput>][] = [
  [0, {}], [1, { forward: 1 }], [3.5, { forward: 1, right: 1 }], [4.5, { right: 1 }], [5.5, { forward: 1, jog: true }], [8, {}], [9.5, { right: -1 }], [10.5, { right: 1 }], [11.5, {}], [13, {}],
];
const W = 480, H = 480, renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W * 2, H); renderer.shadowMap.enabled = true; renderer.autoClear = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xb9c4c9);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.6)); const sun = new THREE.DirectionalLight(0xfff2dd, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun, sun.target);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a958c })); ground.receiveShadow = true;
const grid = new THREE.GridHelper(200, 400, 0x555555, 0x7a766f); grid.position.y = 0.002; scene.add(ground, grid);
const player = new Player(floor), avatar = new Avatar({ scene, material: (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o) } as unknown as WorldView, floor);
player.teleport(0, 0, 0);
let look = 0.92, ticks = 0, now: Pose = player.pose();
const cams = [new THREE.PerspectiveCamera(30, 1, 0.1, 200), new THREE.PerspectiveCamera(30, 1, 0.1, 200)];

const stage = {
  length: SCRIPT.at(-1)![0], ready: () => avatar.ready,
  /** Runs on to a time in seconds and draws two views: from the side of travel, and from behind the shoulder. */
  /** A closer look, as a multiple of the usual lens. */
  zoom(k: number, height = 0.92) { look = height; for (const c of cams) { c.zoom = k; c.updateProjectionMatrix(); } },
  show(t: number, side = 0) {
    while (ticks * TICK < t - 1e-6) {
      const on = SCRIPT.filter(([s]) => s <= ticks * TICK).at(-1)![1], before = now;
      player.step({ forward: 0, right: 0, jog: false, yaw: 0, ...on }); now = player.pose(); avatar.step(player, TICK); avatar.pose(blend(before, now, 1), player.phase, true, TICK); ticks++;
    }
    const c = new THREE.Vector3(now.x, look, now.z); sun.target.position.copy(c); sun.position.copy(c).add(new THREE.Vector3(3, 6, 2));
    const at = [new THREE.Vector3(5, 0.3, 0), new THREE.Vector3(1.6, 0.9, 4.6)]; if (side) at[0].applyAxisAngle(new THREE.Vector3(0, 1, 0), side);
    cams.forEach((cam, i) => { cam.position.copy(c).add(at[i]); cam.lookAt(c); renderer.setViewport(i * W, 0, W, H); renderer.setScissor(i * W, 0, W, H); renderer.setScissorTest(true); renderer.clear(); renderer.render(scene, cam); });
    return renderer.domElement.toDataURL('image/jpeg', 0.9);
  },
};
declare global { interface Window { stage: typeof stage } }
window.stage = stage;
