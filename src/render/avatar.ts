import { SlowPictures, wipesColour } from './layers';
import { file } from '../core/files';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Player, Pose } from '../player/player';
import type { Collision } from '../world/collision';
import type { WorldView } from './scene';
import { WALK } from '../core/config';
import { clamp } from '../core/geom';
import { Figure, mixFor } from './figure';
import personUrl from '../assets/person.glb?url';

/** The person you see in third person. Legs read the same stride clock as the footsteps, so feet and sounds agree. */
export class Avatar {
  readonly ready: Promise<void>;
  private figure: Figure | null = null;
  private heading = 0; private speed = 0; private started = false; private breath = 0; private rate = WALK.cadence; private lastPhase = 0;
  private lean = { forward: 0, side: 0, gaze: 0 }; private push = { forward: 0, side: 0 }; private was = { x: 0, z: 0 };

  constructor(view: WorldView, private world: Collision) {
    this.ready = Promise.all([file(personUrl), wipesColour()]).then(([d, wipes]) => new GLTFLoader().register((p) => { if (wipes) (p as unknown as { textureLoader: THREE.Loader }).textureLoader = new SlowPictures(); return { name: 'colour kept' }; }).parseAsync(d, '')).then(({ scene, animations }) => {
      scene.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return;
        const m = o.material as THREE.MeshStandardMaterial, strands = m.alphaTest > 0;
        if (m.map) m.map.anisotropy = 4;
        o.material = view.material({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: strands ? null : m.roughnessMap, alphaTest: m.alphaTest, alphaToCoverage: strands, side: strands ? THREE.DoubleSide : THREE.FrontSide, roughness: strands ? 0.85 : 1 }, { guest: true });
        o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      });
      this.figure = new Figure(scene, animations); this.figure.root.visible = false; view.scene.add(this.figure.root);
    });
  }

  /** Turns to face the way you are going, a little behind the movement itself. */
  step(p: Player, dt: number) {
    if (p.speed > 0.2) {
      const want = Math.atan2(-p.vx, -p.vz), d = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
      this.heading += this.started ? d * (1 - Math.exp(-dt * 12)) : d; this.started = true;
    }
    const ease = 1 - Math.exp(-dt / 0.08), beat = (p.phase - this.lastPhase) / dt; this.lastPhase = p.phase;
    this.speed += (p.speed - this.speed) * ease; if (beat > 0.2 && beat < 8) this.rate += (beat - this.rate) * ease;
    // Lean into a change of speed or direction as a person does, a little less than physics asks for.
    const sin = Math.sin(this.heading), cos = Math.cos(this.heading), ax = (p.vx - this.was.x) / dt, az = (p.vz - this.was.z) / dt; this.was = { x: p.vx, z: p.vz };
    const want = { forward: clamp((-ax * sin - az * cos) / 9.8, -0.5, 0.5) * 0.3, side: clamp((ax * cos - az * sin) / 9.8, -0.7, 0.7) * 0.38 };
    for (const k of ['forward', 'side'] as const) { this.push[k] += (want[k] - this.push[k]) * (1 - Math.exp(-dt / 0.09)); this.lean[k] += (this.push[k] - this.lean[k]) * (1 - Math.exp(-dt / 0.09)); }
    this.breath = (this.breath + dt * 0.5) % 2;
  }

  /** yaw is where the camera looks: the head follows it, as far as a neck turns. */
  pose(p: Pose, phase: number, visible: boolean, dt: number, yaw = this.heading) {
    const f = this.figure; if (!f) return;
    f.root.visible = visible; if (!visible) return;
    const off = Math.atan2(Math.sin(yaw - this.heading), Math.cos(yaw - this.heading)), gaze = Math.abs(off) > 2.2 ? 0 : clamp(off, -1, 1) * 0.8;
    this.lean.gaze += (gaze - this.lean.gaze) * (1 - Math.exp(-dt / 0.18));
    f.root.position.set(p.x, p.eye - WALK.eyeHeight, p.z); f.root.rotation.set(0, this.heading, 0);
    f.pose(mixFor(this.speed, this.rate), phase, this.breath, { ground: (x, z) => this.world.ground(x, z, p.y + 0.45)?.y, base: p.eye - WALK.eyeHeight, dt }, this.lean);
  }
}
