import type { MoveInput, Player } from '../player/player';

/** Walks a list of points using ordinary controls. Used by the benchmark, the robot and the tests. */
export class Autopilot {
  i = 0; yaw = 0;
  constructor(private route: number[][], private jog = false) {}
  get done() { return this.i >= this.route.length; }
  next(p: Player): MoveInput {
    while (!this.done && Math.hypot(this.route[this.i][0] - p.x, this.route[this.i][1] - p.z) < 0.35) this.i++;
    if (this.done) return { forward: 0, right: 0, jog: false, yaw: this.yaw };
    const [x, z] = this.route[this.i], want = Math.atan2(-(x - p.x), -(z - p.z));
    this.yaw = want;
    return { forward: 1, right: 0, jog: this.jog, yaw: want };
  }
}
