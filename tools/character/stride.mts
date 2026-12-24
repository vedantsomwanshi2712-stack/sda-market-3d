/**
 * Replaces the walker's clips with ones baked from Stride (MIT, see CREDITS.md).
 *
 *   npx tsx tools/character/stride.mts STRIDE_FOLDER IN.glb OUT.glb
 *
 * STRIDE_FOLDER is a copy of https://patch.gg/jakey/stride whose node_modules/three points at this project's.
 * Stride fits its motion to our skeleton; only the resulting joint turns are kept, so none of its code ships in the app.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const [folder, from, to] = process.argv.slice(2), FRAMES = 32;
const { attachStride, gaitClip } = await import(pathToFileURL(resolve(folder, 'core.js')).href);
/** An unhurried young man. The jog is set short and quick, because the walker's normal speed is a light jog. */
const TAKES = [
  { name: 'idle', clip: 'Idle', style: { carriage: -0.15, expression: -0.2 } },
  { name: 'walk', clip: 'Walk', style: { carriage: -0.15 } },
  { name: 'jog', clip: 'Run', style: { pace: -0.8, stride: -0.6, weight: -0.1, lean: -0.3, swing: -0.2 } },
];

const file = readFileSync(from), size = file.readUInt32LE(12), doc = JSON.parse(file.subarray(20, 20 + size).toString()), bin = file.subarray(28 + size);
// Node cannot decode the pictures, and the motion does not need them.
const bare = structuredClone(doc); delete bare.animations; delete bare.extensionsUsed; delete bare.extensionsRequired; delete bare.images; delete bare.textures; delete bare.samplers; bare.materials = bare.materials.map((m: { name: string }) => ({ name: m.name }));
bare.buffers[0].uri = `data:application/octet-stream;base64,${bin.toString('base64')}`; Object.assign(globalThis, { ProgressEvent: class {} });
if (doc.animations?.length) throw new Error('The input already has clips: start from the file made by hero.py');
const kept = Buffer.from(bin.subarray(0, doc.buffers[0].byteLength));

const place = (name: string) => { const v = new THREE.Vector3(); for (let i = doc.nodes.findIndex((n: { name: string }) => n.name === name); i >= 0; i = doc.nodes.findIndex((n: { children?: number[] }) => n.children?.includes(i))) v.add(new THREE.Vector3(...(doc.nodes[i].translation ?? [0, 0, 0]))); return v; };
/** The model's fingers are spread wide at rest. This turn brings one most of the way in beside the middle finger. */
const gather = new Map<string, THREE.Quaternion>();
for (const s of ['l', 'r']) for (const [f, share] of [['index', 0.65], ['ring', 0.65], ['pinky', 0.65], ['thumb', 0.3]] as const) {
  const way = (n: string) => place(`${n}_02_${s}`).sub(place(`${n}_01_${s}`)).normalize();
  gather.set(`${f}_01_${s}`, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(way(f), way('middle')), share));
}
const load = async () => (await new GLTFLoader().parseAsync(JSON.stringify(bare), '')).scene;

const extra: Buffer[] = []; let end = kept.length;
function add(values: number[], type: string, width: number, range = false) {
  const b = Buffer.from(new Float32Array(values).buffer); doc.bufferViews.push({ buffer: 0, byteOffset: end, byteLength: b.length }); extra.push(b); end += b.length;
  doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType: 5126, count: values.length / width, type, ...(range && { min: [Math.min(...values)], max: [Math.max(...values)] }) });
  return doc.accessors.length - 1;
}
const beat = add(Array.from({ length: FRAMES + 1 }, (_, i) => (i / FRAMES) * 2), 'SCALAR', 1, true), joints: number[] = doc.skins[0].joints;
const animations = [];
for (const { name, clip, style } of TAKES) {
  const scene = new THREE.Scene(), hero = await attachStride({ scene, model: await load(), modelUnit: 1, style, fingers: true, minStride: 0.8 });
  const take = gaitClip(hero.actor, { kind: 'gait', clip }), { landing, duration } = take.plan, body: THREE.Object3D = hero.skin.model, scale = hero.skin.report.appliedScale;
  const bones = joints.map((j) => body.getObjectByName(doc.nodes[j].name)!), pelvis = bones[0];
  const at = (t: number) => { const s = take.sample(((t % 1) + 1) % 1); hero.skin.sync(s); scene.updateMatrixWorld(true); return s; };
  // Our clock starts as the left foot lands.
  let start = 0; if (clip !== 'Idle') for (let i = 0; i < 400; i++) if (!at(i / 400 - 1 / 400).load[0] && at(i / 400).load[0]) { start = i / 400; break; }
  const down = [0, 0]; for (let i = 0; i < 400; i++) at(i / 400).load.forEach((v: number, k: number) => { down[k] += v / 200; });
  const turns: number[][] = joints.map(() => []), path: number[] = [], world = new THREE.Vector3(), q = new THREE.Quaternion(), base = new THREE.Quaternion();
  for (let i = 0; i <= FRAMES; i++) {
    const t = (((start + (i % FRAMES) / FRAMES) % 1) + 1) % 1; at(t); hero.root.getWorldQuaternion(base).invert();
    pelvis.getWorldPosition(world); path.push(world.x / scale - (landing.x * t) / scale, world.y / scale, world.z / scale - (landing.z * t) / scale);
    bones.forEach((b, k) => {
      const together = gather.get(doc.nodes[joints[k]].name); if (k) { q.copy(b.quaternion); if (together) q.premultiply(together); } else b.getWorldQuaternion(q).premultiply(base);
      const v = turns[k], n = v.length, sign = n && v[n - 4] * q.x + v[n - 3] * q.y + v[n - 2] * q.z + v[n - 1] * q.w < 0 ? -1 : 1; v.push(q.x * sign, q.y * sign, q.z * sign, q.w * sign);
    });
  }
  const samplers = [...turns.map((v) => ({ input: beat, output: add(v, 'VEC4', 4) })), { input: beat, output: add(path, 'VEC3', 3) }];
  animations.push({ name, samplers, channels: samplers.map((_, i) => ({ sampler: i, target: i < joints.length ? { node: joints[i], path: 'rotation' } : { node: joints[0], path: 'translation' } })) });
  console.log(`${name}: ${(landing.z / scale).toFixed(2)} m per two steps, ${duration.toFixed(2)} s, ${(landing.z / scale / duration).toFixed(2)} m/s, foot down for ${down.map((d) => d.toFixed(2))} beats, starts at ${start}, model scale ${scale.toFixed(3)}`);
  hero.dispose();
}
doc.animations = animations;
// The motion's licence asks for its notice to travel with every copy, so it goes inside the file.
const notice = (f: string) => readFileSync(resolve(folder, f), 'utf8').trim();
doc.asset.copyright = 'Movement: Stride, copyright 2026 jakey, and Motion Lab, copyright 2026 blendi (MIT). Body and clothes: Microsoft Rocketbox (MIT).';
doc.asset.extras = { ...doc.asset.extras, movementLicence: `Stride\n\n${notice('LICENSE')}\n\nMotion Lab\n\n${notice('licenses/Motion-Lab.txt')}` };
doc.buffers[0].byteLength = end;
let text = Buffer.from(JSON.stringify(doc)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')]);
const u32 = (...n: number[]) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b; };
writeFileSync(to, Buffer.concat([u32(0x46546c67, 2, 28 + text.length + end, text.length, 0x4e4f534a), text, u32(end, 0x004e4942), kept, ...extra]));
