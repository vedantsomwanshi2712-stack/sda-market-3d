/** Everything flat and painted inside Helter Skelter, on one sheet, plus the patchwork floor. Drawn in code: no picture is copied. */
import { area, printer, type Area } from '../market/print';
import { rng } from '../core/geom';

export const SHEET = 2048;
const AT = {
  music: [0, 0, 900, 300], poster: [910, 0, 520, 340], tv: [1440, 0, 600, 340], lattice: [0, 310, 512, 512], pepsi: [520, 350, 640, 130], chill: [520, 490, 512, 330],
  menu: [1040, 490, 240, 330], card: [1290, 350, 200, 280], board: [1500, 350, 300, 240], live: [1290, 640, 400, 240], guitar: [1700, 600, 330, 440], mat: [0, 830, 256, 256], label: [270, 830, 240, 80], way: [270, 920, 300, 120], door: [580, 830, 240, 200],
  f0: [0, 1100, 192, 128], f1: [200, 1100, 192, 128], f2: [400, 1100, 192, 128], f3: [600, 1100, 192, 128], f4: [800, 1100, 192, 128], f5: [1000, 1100, 192, 128], f6: [1200, 1100, 192, 128], f7: [1400, 1100, 192, 128], f8: [1600, 1100, 192, 128],
} satisfies Record<string, Area>;
export type Print = keyof typeof AT;
export const P = (n: Print): Area => area(SHEET, AT[n]);
export const FLAGS: Print[] = ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'];

export function paint(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, ring, lines, r } = printer(c, AT), one = (n: Print, bg: string, draw: (w: number, h: number) => void) => a(n, bg, 1, draw);
  // MUSIC in red bricks on a white panel: rounded lower-case strokes, cut into courses by white joints.
  one('music', '#f4f1ea', () => {
    c.strokeStyle = '#a3262c'; c.lineWidth = 46; c.lineCap = 'butt'; c.lineJoin = 'round'; const path = (d: string) => c.stroke(new Path2D(d));
    path('M53 262 V110 Q53 62 101 62 H128 V262 M128 62 H157 Q205 62 205 110 V262'); path('M273 40 V190 Q273 238 321 238 H352 Q383 238 383 190 V40'); path('M553 62 H490 Q451 62 451 104 Q451 148 490 148 H515 Q556 148 556 194 Q556 238 515 238 H444'); path('M634 100 V262'); box(611, 38, 657, 78, '#a3262c');
    path('M845 62 H770 Q713 62 713 120 V180 Q713 238 770 238 H845');
    c.fillStyle = '#f4f1ea'; for (let y = 34, row = 0; y < 270; y += 26, row++) { c.fillRect(0, y, 900, 6); for (let x = (row % 2) * 23 + 8; x < 900; x += 46) c.fillRect(x, y, 4, 26); }
    c.strokeStyle = '#c9c4b8'; c.lineWidth = 4; c.strokeRect(2, 2, 896, 296);
  });
  one('poster', '#0b0a0d', (w, h) => {
    for (let i = 0; i < 9; i++) { const x = 20 + i * 58 + r() * 16, g = c.createLinearGradient(x, 0, x + 26, 0); g.addColorStop(0, 'rgba(190,190,205,0)'); g.addColorStop(0.5, `rgba(200,200,215,${0.12 + r() * 0.35})`); g.addColorStop(1, 'rgba(190,190,205,0)'); c.fillStyle = g; c.fillRect(x, 0, 26, h); }
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(214,60,120,${0.35 + r() * 0.5})`; c.fillRect(r() * w * 0.9, 14 + r() * h * 0.8, 30 + r() * 70, 7); }
    // A singer at a microphone, as a few plain strokes.
    c.strokeStyle = '#d8d2dc'; c.lineWidth = 5; c.beginPath(); c.moveTo(250, 340); c.quadraticCurveTo(236, 240, 280, 200); c.quadraticCurveTo(270, 130, 320, 118); c.quadraticCurveTo(372, 120, 362, 176); c.lineTo(380, 200); c.lineTo(356, 212); c.quadraticCurveTo(350, 236, 322, 236); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(396, 205); c.lineTo(430, 340); c.stroke(); c.beginPath(); c.arc(393, 198, 13, 0, 7); c.stroke();
  });
  one('tv', '#0f3f86', (w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1674c8'); g.addColorStop(0.5, '#8fd2f2'); g.addColorStop(1, '#123a80'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = ['rgba(255,255,255,.55)', 'rgba(12,40,110,.6)', 'rgba(70,170,230,.6)'][i % 3]; c.beginPath(); const x = r() * w, y = r() * h, s = 60 + r() * 170; c.moveTo(x, y); c.lineTo(x + s, y - s * 0.3); c.lineTo(x + s * 1.2, y + s * 0.4); c.lineTo(x + s * 0.1, y + s * 0.6); c.fill(); } box(0, h - 46, w, h - 10, 'rgba(10,20,60,.8)'); fit('LIVE', 18, h - 38, 78, h - 18, '#fff'); });
  // The backlit gold screen: hexagons of nested chevrons, three to each.
  one('lattice', '#ffc65c', (w) => {
    // Blocks of nested right angles, turned so that neighbours close into broken squares, as on the screens behind the bar.
    const N = 4, q = w / N, gap = q / 8; c.strokeStyle = '#4a2a14'; c.lineWidth = gap * 0.95; c.lineJoin = 'miter'; c.lineCap = 'butt';
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const left = i % 2 === 0, up = j % 2 === 0, swap = (i >> 1) % 2 === (j >> 1) % 2; c.save(); c.translate(i * q + (left ? 0 : q), j * q + (up ? 0 : q)); c.scale(left ? 1 : -1, up ? 1 : -1); if (swap) { c.translate(q, q); c.scale(-1, -1); }
      for (let n = 0; n < 4; n++) { const d = gap * (0.5 + n * 2); c.beginPath(); c.moveTo(d, q); c.lineTo(d, d); c.lineTo(q, d); c.stroke(); } c.restore();
    }
  });
  one('pepsi', '#0a56b4', (w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0a4aa6'); g.addColorStop(0.5, '#1c7ddb'); g.addColorStop(1, '#0a4aa6'); c.fillStyle = g; c.fillRect(0, 0, w, h); const x = 120, y = h / 2, R = 48; c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#d8232e'; c.beginPath(); c.moveTo(x - 60, y - 60); c.lineTo(x + 60, y - 60); c.lineTo(x + 60, y - 22); c.bezierCurveTo(x + 10, y - 34, x + 4, y + 6, x - 60, y + 4); c.fill(); c.fillStyle = '#0a4aa6'; c.beginPath(); c.moveTo(x - 60, y + 60); c.lineTo(x + 60, y + 60); c.lineTo(x + 60, y + 6); c.bezierCurveTo(x + 14, y - 4, x - 6, y + 34, x - 60, y + 22); c.fill(); c.restore(); fit('pepsi', 200, 28, 480, 108, '#fff', { font: 'rounded' }); });
  one('chill', '#e4f3fb', (w, h) => {
    // Three racks: cans, bottles with necks, cans. Each is shaded round so it doesn't read as a flat stripe.
    const round = (x: number, y: number, W: number, H: number, t: string) => { c.fillStyle = t; c.fillRect(x, y, W, H); const g = c.createLinearGradient(x, 0, x + W, 0); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(0.28, 'rgba(255,255,255,.4)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(x, y, W, H); }, tints = ['#b51f2a', '#17418c', '#c98a1c', '#24663a', '#b9bdc0', '#1d2a4a', '#8c3a16'];
    for (let s = 0; s < 3; s++) { const y = (s + 1) * (h / 3) - 9; box(0, y - 100, w, y - 78, 'rgba(120,150,170,.35)'); for (let x = 5, i = 0; x < w - 22; x += 25, i++) { const t = tints[(Math.floor(i / 3) + s * 2) % 7]; if (s === 1) { round(x + 2, y - 58, 19, 58, t); round(x + 7, y - 82, 9, 25, t); round(x + 6, y - 87, 11, 7, '#e8e4da'); round(x + 2, y - 40, 19, 18, '#efeadd'); } else { round(x, y - 56, 22, 56, t); round(x, y - 59, 22, 4, '#c9ced2'); round(x, y - 38, 22, 12, i % 3 ? '#e9e6df' : t); } } box(0, y, w, y + 9, '#74868f'); }
  });
  one('menu', '#1b2440', (w, h) => { c.strokeStyle = '#c9a24a'; c.lineWidth = 4; c.strokeRect(12, 12, w - 24, h - 24); fit('Helter', 48, 80, w - 48, 128, '#e4b63c', { font: 'tall' }); fit('Skelter', 40, 140, w - 40, 192, '#e4b63c', { font: 'tall' }); fit('CAFE & BAR', 66, 214, w - 66, 230, '#e8e2d2'); });
  one('card', '#20264e', (w) => { box(0, 0, w, 90, '#b0212f'); fit('HAPPY', 24, 16, w - 24, 46, '#fff'); fit('HOURS', 24, 52, w - 24, 80, '#ffd257'); lines(20, 110, w - 40, 9, 17, '#dfe3f4'); });
  one('board', '#15161a', (w) => { fit('Today', 70, 26, w - 70, 70, '#f4efe2', { font: 'brush' }); lines(30, 100, w - 60, 6, 21, '#c9c4b6', true); });
  one('live', '#7a1424', (w, h) => { fit('LIVE MUSIC', 34, 40, w - 34, 110, '#ffe2a8', { font: 'slab' }); fit('KARAOKE', 74, 132, w - 74, 178, '#fff', { font: 'narrow' }); box(34, 196, w - 34, 200, '#ffe2a8'); lines(60, h - 32, w - 120, 1, 12, '#f0c8b8'); });
  one('guitar', '#e9ddc2', (w, h) => { c.save(); c.translate(w / 2, h / 2); c.rotate(0.28); c.fillStyle = '#2a1c1a'; c.beginPath(); c.ellipse(0, 100, 74, 66, 0, 0, 7); c.ellipse(0, 30, 54, 46, 0, 0, 7); c.fill(); c.fillRect(-9, -190, 18, 220); c.fillRect(-15, -214, 30, 40); c.fillStyle = '#e9ddc2'; c.beginPath(); c.arc(0, 62, 20, 0, 7); c.fill(); c.fillRect(-26, 118, 52, 7); c.restore(); });
  one('mat', '#121212', () => { c.fillStyle = '#050505'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.arc(16 + x * 32, 16 + y * 32, 9, 0, 7); c.fill(); } c.strokeStyle = '#2b2b2b'; c.lineWidth = 2; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.beginPath(); c.arc(16 + i * 32, 16 + j * 32, 11, 3.4, 5.4); c.stroke(); } });
  one('label', '#efe6cd', (w, h) => { box(0, 0, w, 16, '#7a2a1c'); box(0, h - 10, w, h, '#7a2a1c'); lines(20, 28, w - 40, 3, 14, '#4a3a2c'); });
  one('way', '#3a271c', (w) => { fit('Washrooms', 24, 22, w - 24, 62, '#ecd9b0', { font: 'tall' }); fit('UPSTAIRS', 74, 78, w - 74, 98, '#ecd9b0'); });
  one('door', '#20201f', (w, h) => { ring(w / 2, h / 2, 40, 3, '#c9a24a'); fit('PUSH', 78, 88, w - 78, 112, '#e8dcc0'); });
  // Flags of cricketing countries on a string.
  const star = (x: number, y: number, R: number, colour: string, n = 5) => { c.fillStyle = colour; c.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? R * 0.42 : R, t = (i * Math.PI) / n - Math.PI / 2; c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } c.fill(); };
  const disc = (x: number, y: number, R: number, colour: string) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }, bars = (list: string[], w: number, h: number, up = false) => list.forEach((t, i) => (up ? box((w * i) / list.length, 0, (w * (i + 1)) / list.length, h, t) : box(0, (h * i) / list.length, w, (h * (i + 1)) / list.length, t)));
  const jack = () => { box(0, 0, 96, 64, '#0b2a6b'); c.save(); c.beginPath(); c.rect(0, 0, 96, 64); c.clip(); for (const [t, l] of [['#fff', 13], ['#c8202f', 5]] as [string, number][]) { c.strokeStyle = t; c.lineWidth = l; c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 64); c.moveTo(96, 0); c.lineTo(0, 64); c.stroke(); } for (const [t, l] of [['#fff', 20], ['#c8202f', 11]] as [string, number][]) { c.strokeStyle = t; c.lineWidth = l; c.beginPath(); c.moveTo(48, 0); c.lineTo(48, 64); c.moveTo(0, 32); c.lineTo(96, 32); c.stroke(); } c.restore(); };
  one('f0', '#fff', (w, h) => { bars(['#ff9b33', '#ffffff', '#138a36'], w, h); ring(96, 64, 16, 3, '#12338a'); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(96, 64); c.lineTo(96 + Math.cos(i * 0.524) * 15, 64 + Math.sin(i * 0.524) * 15); c.lineWidth = 1; c.stroke(); } });
  one('f1', '#0b6a4e', () => disc(86, 64, 38, '#f0394a'));
  one('f2', '#fff', (w, h) => { box(0, 0, w, h / 2, '#dd3830'); box(0, h / 2, w, h, '#0b1f88'); c.lineJoin = 'miter'; const y = (l: number, t: string) => { c.strokeStyle = t; c.lineWidth = l; c.beginPath(); c.moveTo(-6, -4); c.lineTo(78, 64); c.lineTo(w, 64); c.moveTo(-6, h + 4); c.lineTo(78, 64); c.stroke(); }; y(44, '#fff'); y(26, '#0a7a4a'); c.fillStyle = '#ffb81c'; c.beginPath(); c.moveTo(0, 18); c.lineTo(56, 64); c.lineTo(0, 110); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.moveTo(0, 28); c.lineTo(44, 64); c.lineTo(0, 100); c.fill(); });
  one('f3', '#ffb81c', (w, h) => { box(8, 8, 34, h - 8, '#0a5c50'); box(36, 8, 62, h - 8, '#eb7420'); box(70, 8, w - 8, h - 8, '#8d1b3d'); disc(126, 62, 24, '#ffb81c'); disc(126, 58, 10, '#8d1b3d'); box(112, 80, 140, 90, '#ffb81c'); });
  one('f4', '#0b2a6b', () => { jack(); star(48, 98, 17, '#fff', 7); for (const [x, y, s] of [[148, 22, 9], [124, 56, 9], [172, 48, 9], [148, 104, 10], [160, 70, 5]]) star(x, y, s, '#fff', 7); });
  one('f5', '#fff', (w, h) => { box(80, 0, 112, h, '#cf1b2b'); box(0, 48, w, 80, '#cf1b2b'); });
  one('f6', '#000', (w, h) => { bars(['#111111', '#c8202f', '#0a7a3c'], w, h, true); ring(96, 64, 18, 3, '#fff'); box(86, 58, 106, 74, '#fff'); });
  one('f7', '#7a1230', () => { disc(96, 58, 26, '#f6c52f'); box(92, 40, 100, 96, '#2f7a34'); for (const s of [-1, 1]) { c.strokeStyle = '#2f7a34'; c.lineWidth = 6; c.beginPath(); c.moveTo(96, 42); c.quadraticCurveTo(96 + s * 20, 28, 96 + s * 30, 50); c.stroke(); } box(66, 94, 126, 100, '#3aa0d0'); });
  one('f8', '#0b2a6b', () => { jack(); for (const [x, y] of [[148, 26], [126, 58], [170, 54], [148, 98]]) { star(x, y, 12, '#fff'); star(x, y, 8, '#c8202f'); } });
}

/** One square of the floor, 2.4 m across: small tiles of many sizes in cream, brown and grey, with wood grain on some. Repeats without a seam. */
export function patchwork(): HTMLCanvasElement {
  const N = 1024, k = document.createElement('canvas'); k.width = k.height = N; const c = k.getContext('2d')!, r = rng(23), G = 36, s = N / G, used = new Set<number>(), tones = ['#c6b79d', '#97816a', '#7c6553', '#b5a48c', '#96958e', '#66554a', '#d3cabb', '#a17a5f', '#7d7d78', '#aea594', '#c3b8a5', '#8b7a69'];
  c.fillStyle = '#4a3b2e'; c.fillRect(0, 0, N, N);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    if (used.has(j * G + i)) continue; let w = [1, 1, 1, 2, 2][Math.floor(r() * 5)], h = w === 3 ? 1 : [1, 1, 2][Math.floor(r() * 3)]; const free = () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (used.has(((j + y) % G) * G + ((i + x) % G))) return false; return true; }; if (!free()) w = h = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) used.add(((j + y) % G) * G + ((i + x) % G)); const tone = tones[Math.floor(r() * tones.length)], grain = r(), lay = Array.from({ length: 14 }, () => [r(), r(), r()]);
    for (const ox of [0, -N]) for (const oy of [0, -N]) { const X = i * s + ox + 1.5, Y = j * s + oy + 1.5, W = w * s - 3, H = h * s - 3; if (X + W < 0 || Y + H < 0) continue; c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.fillStyle = tone; c.fillRect(X, Y, W, H); for (const [a, b, d] of lay) { c.fillStyle = `rgba(${d < 0.5 ? '40,26,16' : '255,240,215'},${0.05 + 0.09 * b})`; if (grain < 0.65) c.fillRect(X, Y + a * H, W, 1 + b * 3); else c.fillRect(X + a * W, Y + b * H, 3 + d * 14, 2 + a * 10); } c.restore(); }
  }
  return k;
}
