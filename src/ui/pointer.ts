import { Wayfinder } from '../core/wayfinder';

const EVERY = 0.2, GOODBYE = 4;

/** The sign at the top of the screen: an arrow to SDA Market along the way you can walk, and how far is left. Goes away once you are there. */
export class Pointer {
  private arrow: HTMLElement; private text: HTMLElement; private note: HTMLElement;
  private wait = 0; private shown = 0; private aim: number | null = null; private bye = 0; private guiding = false;
  constructor(private el: HTMLElement, private way: Wayfinder) {
    this.arrow = el.querySelector('i')!; this.text = el.querySelector('span')!; this.note = el.querySelector('small')!;
  }
  /** Works out the ways while the start screen is up, a little each frame. */
  prepare() { if (!this.way.ready) this.way.work(6); }
  /** Call once a frame while walking. `yaw` is where you are looking. */
  update(x: number, y: number, z: number, yaw: number, dt: number) {
    if (!this.way.ready && !this.way.work(2)) return;
    if ((this.wait -= dt) <= 0) { this.wait = EVERY; this.look(x, y, z); }
    if (this.bye > 0 && (this.bye -= dt) <= 0) this.el.hidden = true;
    if (this.aim === null) return;
    const turn = yaw - this.aim, off = Math.atan2(Math.sin(turn - this.shown), Math.cos(turn - this.shown));
    if (Math.abs(off) < 0.002) return;
    this.shown += off * (1 - Math.exp(-dt * 12)); this.arrow.style.transform = `rotate(${this.shown.toFixed(3)}rad)`;
  }
  private look(x: number, y: number, z: number) {
    if (this.way.arrived(x, y, z)) {
      if (this.guiding) { this.say('You’re at SDA Market', ''); this.bye = GOODBYE; }
      this.guiding = false; this.aim = null; this.el.classList.add('there'); return;
    }
    const g = this.way.guide(x, y, z);
    if (!g) { this.el.hidden = true; this.guiding = false; this.aim = null; return; }
    this.guiding = true; this.bye = 0; this.aim = g.yaw; this.el.hidden = false; this.el.classList.remove('there');
    const far = g.left < 20 ? Math.round(g.left) : Math.round(g.left / 5) * 5;
    this.say(`SDA Market, ${far} m`, g.steps === 'down' ? 'Down the steps' : g.steps === 'up' ? 'Up the steps' : y < -1.5 ? 'Through the subway' : '');
  }
  private say(text: string, note: string) {
    if (this.text.textContent !== text) this.text.textContent = text;
    if (this.note.textContent !== note) this.note.textContent = note;
  }
}
