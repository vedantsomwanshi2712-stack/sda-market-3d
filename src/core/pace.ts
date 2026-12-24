/** Keeps walking smooth: watches how long pictures take and answers how much to spare the graphics chip, from 0 (the full look) to MOST. */
export const MOST = 5;
/** Below about 45 pictures a second it eases off; it tries a better look again only when there is clearly room. */
const SLOW = 0.022, QUICK = 0.0175, WINDOW = 2, CALM = 12;

export class Pace {
  private frames: number[] = []; private sum = 0; private wait: number; private first = 0; private from = 0; private calm = 0; /** The nicest look that has not proved too slow. */ private ceiling: number; private rest = 0;
  /** `best` is the nicest look allowed. The first seconds don't count, because things are still arriving. */
  constructor(public level = 0, best = 0, settle = 2) { this.wait = settle; this.ceiling = best; }

  /** Give it every picture's time in seconds. Answers true when the level changed. */
  feed(dt: number): boolean {
    if (dt > 1.5) return false; // the tab was away, or something else held the computer up
    if (this.wait > 0) { this.wait -= dt; return false; } if (this.rest > 0) { this.rest -= dt; return false; }
    this.frames.push(dt); this.sum += dt; if (this.sum < WINDOW || this.frames.length < 5) return false;
    const mid = this.frames.sort((a, b) => a - b)[this.frames.length >> 1], was = this.level; this.frames = []; this.sum = 0;
    if (mid > SLOW) {
      this.calm = 0; if (!this.first) { this.first = mid; this.from = this.level; }
      if (this.level < MOST) this.level++;
      // If sparing everything brought nothing, the graphics chip is not what holds it up, such as a browser saving battery. Then the look comes back.
      else if (mid > this.first * 0.93) { this.level = this.from; this.first = 0; this.rest = 120; }
    } else { if (this.level > this.from && this.first) this.ceiling = this.level; this.first = 0; this.calm = mid < QUICK ? this.calm + WINDOW : 0; if (this.calm >= CALM && this.level > this.ceiling) { this.level--; this.calm = 0; } }
    if (this.level !== was) this.wait = 0.6; return this.level !== was;
  }
}
