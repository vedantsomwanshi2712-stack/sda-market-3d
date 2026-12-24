import type { PerspectiveCamera } from 'three';
import type { Collision } from '../world/collision';
import type { Pose } from './player';

const REACH = 3.4, SHOULDER = 0.4, CLEAR = 0.2, STEP = 0.08;

/** Third-person camera: trails behind the right shoulder and tucks in when a wall or ceiling is in the way. */
export class FollowCamera {
  distance = REACH;
  constructor(private world: Collision) {}

  place(cam: PerspectiveCamera, p: Pose, yaw: number, pitch: number, dt: number) {
    const y = p.eye + 0.12, rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let side = 0;
    while (side < SHOULDER && !this.world.cameraBlocked(p.x + rx * (side + STEP), y, p.z + rz * (side + STEP), CLEAR)) side += STEP;
    const x = p.x + rx * side, z = p.z + rz * side, flat = Math.cos(pitch), bx = Math.sin(yaw) * flat, by = -Math.sin(pitch), bz = Math.cos(yaw) * flat;
    let free = 0;
    while (free < REACH && !this.world.cameraBlocked(x + bx * (free + STEP), y + by * (free + STEP), z + bz * (free + STEP), CLEAR)) free += STEP;
    // Come in at once so the view never passes through a wall; drift back out gently.
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * (1 - Math.exp(-dt * 4));
    cam.position.set(x + bx * this.distance, y + by * this.distance, z + bz * this.distance); cam.rotation.set(pitch, yaw, 0);
  }
}
