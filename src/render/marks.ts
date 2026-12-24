/**
 * Small pictures on the signs, drawn in code. No artwork files are used.
 * Each one is drawn in a unit square (0,0 is top left) that is stretched to its measured size on the sign.
 */
type C = CanvasRenderingContext2D;
export type Mark = (c: C, ink: string) => void;
const TAU = Math.PI * 2;
const fill = (c: C, s: string, f: () => void) => { c.fillStyle = s; c.beginPath(); f(); c.fill(); };
const line = (c: C, s: string, w: number, f: () => void) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); f(); c.stroke(); };
const oval = (c: C, x: number, y: number, a: number, b = a, turn = 0) => { c.moveTo(x + a, y); c.ellipse(x, y, a, b, turn, 0, TAU); };
const poly = (c: C, ...p: number[][]) => p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
const word = (c: C, t: string, x: number, y: number, size: number, ink: string, font = 'SdaBold', max = 1) => { c.save(); c.translate(x, y); c.scale(0.01, 0.01); c.fillStyle = ink; c.font = `${size * 100}px ${font}, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0, max * 100); c.restore(); };
const heart = (c: C) => { c.moveTo(0.5, 1); c.bezierCurveTo(-0.25, 0.45, 0.02, -0.12, 0.5, 0.2); c.bezierCurveTo(0.98, -0.12, 1.25, 0.45, 0.5, 1); };
const petals = (c: C, ink: string) => { for (const [a, l] of [[-1.25, 0.5], [1.25, 0.5], [-0.75, 0.68], [0.75, 0.68], [-0.35, 0.85], [0.35, 0.85], [0, 1]]) { c.save(); c.translate(0.5, 0.95); c.scale(0.5, 0.95); c.rotate(a); fill(c, ink, () => { c.moveTo(0, 0); c.quadraticCurveTo(-0.3, -l * 0.5, 0, -l); c.quadraticCurveTo(0.3, -l * 0.5, 0, 0); }); line(c, 'rgba(90,30,70,.35)', 0.02, () => { c.moveTo(0, 0); c.quadraticCurveTo(-0.3, -l * 0.5, 0, -l); c.quadraticCurveTo(0.3, -l * 0.5, 0, 0); }); c.restore(); } };
const fat = (c: C, s: string, w: number, f: () => void) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); f(); c.stroke(); };
const hole = (c: C, x: number, y: number) => { c.moveTo(x + 0.05, y); c.arc(x, y, 0.05, 0, TAU, true); };
/** A stroke that swells and thins: a smooth line through [x, y, width] points. */
const taper = (c: C, s: string, p: number[][]) => {
  const at = (i: number, t: number) => [0, 1, 2].map((k) => { const [a, b, d, e] = [-1, 0, 1, 2].map((o) => p[Math.min(p.length - 1, Math.max(0, i + o))][k]); return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); });
  const q: number[][] = []; for (let i = 0; i < p.length - 1; i++) for (let t = 0; t < 1; t += 0.1) q.push(at(i, t)); q.push(p[p.length - 1]);
  const side = (d: number) => q.map(([x, y, w], i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / n) * d * (w / 2), y + ((b[0] - a[0]) / n) * d * (w / 2)]; });
  fill(c, s, () => { poly(c, ...side(1), ...side(-1).reverse()); c.closePath(); });
};
const flat: Mark = (c, ink) => fill(c, ink, () => c.rect(0, 0, 1, 1));

export const MARKS: Record<string, Mark> = {
  flat,
  pod: (c, ink) => { for (const k of [0.46, 0.35, 0.24, 0.12]) line(c, ink, 0.05, () => { oval(c, 0.5, 0.5, k, k); }); line(c, '#0f7a57', 0.05, () => { c.moveTo(0.5, 0.02); c.bezierCurveTo(0.3, 0.35, 0.7, 0.65, 0.5, 0.98); }); },
  dot: (c, ink) => fill(c, ink, () => oval(c, 0.5, 0.5, 0.5)),
  slant: (c, ink) => fill(c, ink, () => poly(c, [0, 0], [1, 0], [0.893, 1], [0, 1])),
  roofline: (c, ink) => line(c, ink, 0.09, () => { poly(c, [0.02, 0.95], [0.5, 0.06], [0.98, 0.95]); }),
  peak: (c, ink) => fill(c, ink, () => poly(c, [0, 1], [0.35, 0.2], [0.55, 0], [1, 1])),

  bladeRed: (c, ink) => fill(c, ink, () => { c.ellipse(0.5, 0, 0.5, 1, 0, 0, Math.PI); }),
  cherub: (c, ink) => { line(c, ink, 0.05, () => { oval(c, 0.52, 0.22, 0.16, 0.17); c.moveTo(0.42, 0.4); c.bezierCurveTo(0.3, 0.6, 0.35, 0.8, 0.5, 0.95); c.moveTo(0.62, 0.4); c.bezierCurveTo(0.75, 0.6, 0.7, 0.8, 0.52, 0.95); c.moveTo(0.4, 0.45); c.bezierCurveTo(0.1, 0.2, -0.02, 0.45, 0.08, 0.55); c.bezierCurveTo(0.1, 0.7, 0.25, 0.7, 0.36, 0.62); c.moveTo(0.64, 0.45); c.bezierCurveTo(0.92, 0.2, 1.02, 0.45, 0.94, 0.55); c.bezierCurveTo(0.9, 0.7, 0.8, 0.7, 0.7, 0.62); }); line(c, ink, 0.035, () => { c.moveTo(0.45, 0.24); c.quadraticCurveTo(0.52, 0.32, 0.6, 0.24); }); },
  cup: (c, ink) => { fill(c, ink, () => { c.moveTo(0.12, 0.5); c.lineTo(0.78, 0.5); c.bezierCurveTo(0.76, 0.78, 0.62, 0.86, 0.45, 0.86); c.bezierCurveTo(0.28, 0.86, 0.14, 0.78, 0.12, 0.5); }); fill(c, ink, () => oval(c, 0.47, 0.93, 0.47, 0.055)); line(c, ink, 0.06, () => { c.arc(0.8, 0.6, 0.12, -1.6, 1.8); }); line(c, ink, 0.055, () => { c.moveTo(0.42, 0.42); c.bezierCurveTo(0.2, 0.3, 0.62, 0.22, 0.42, 0.03); c.moveTo(0.54, 0.4); c.bezierCurveTo(0.42, 0.28, 0.72, 0.24, 0.58, 0.12); }); },
  kenanganHeart: (c, ink) => { // an outline like a racket: bars inside, a short handle at the foot
    const shape = () => { c.moveTo(0.5, 0.8); c.bezierCurveTo(0.36, 0.66, 0.08, 0.56, 0.08, 0.3); c.bezierCurveTo(0.08, 0.02, 0.4, 0.0, 0.5, 0.17); c.bezierCurveTo(0.6, 0.0, 0.92, 0.02, 0.92, 0.3); c.bezierCurveTo(0.92, 0.56, 0.64, 0.66, 0.5, 0.8); };
    c.save(); c.beginPath(); shape(); c.clip(); for (let i = 0; i < 7; i++) fill(c, '#f4f0f2', () => c.rect(0.155 + i * 0.105, 0, 0.06, 1)); c.restore();
    line(c, ink, 0.12, () => { shape(); c.closePath(); }); line(c, ink, 0.17, () => { c.moveTo(0.5, 0.78); c.lineTo(0.5, 0.91); });
  },
  rings: (c) => { const g = c.createLinearGradient(0, 0, 1, 0); g.addColorStop(0, '#12a7a8'); g.addColorStop(0.45, '#2f9e6d'); g.addColorStop(0.65, '#d9d43a'); g.addColorStop(1, '#f4cf2c'); c.strokeStyle = g; c.lineWidth = 0.14; c.beginPath(); c.moveTo(0.5, 0.5); c.bezierCurveTo(0.36, 0.02, 0.09, -0.02, 0.09, 0.5); c.bezierCurveTo(0.09, 1.02, 0.36, 0.98, 0.5, 0.5); c.bezierCurveTo(0.64, 0.02, 0.91, -0.02, 0.91, 0.5); c.bezierCurveTo(0.91, 1.02, 0.64, 0.98, 0.5, 0.5); c.stroke(); },
  coke: (c, ink) => { flat(c, ink); word(c, 'Coca-Cola', 0.5, 0.52, 0.5, '#ffffff', 'SdaDancing', 0.86); },
  guptaName: (c, ink) => { flat(c, ink); word(c, 'GUPTA', 0.5, 0.26, 0.24, '#8a2a2a', 'SdaNarrow', 0.8); word(c, 'DEPARTMENTAL', 0.5, 0.54, 0.2, '#8a2a2a', 'SdaNarrow', 0.86); word(c, 'STORE', 0.5, 0.8, 0.2, '#8a2a2a', 'SdaNarrow', 0.7); },
  guptaGoods: (c, ink) => { flat(c, ink); word(c, 'GENERAL STORE   STATIONERY   COLD DRINKS', 0.5, 0.88, 0.15, '#5a3a2a', 'SdaNarrow', 0.9); },
  icici: (c, ink) => { fill(c, '#f6a13a', () => oval(c, 0.5, 0.52, 0.42, 0.46, 0.5)); fill(c, ink, () => { c.moveTo(0.5, 0.06); c.bezierCurveTo(1.02, 0.1, 1.02, 0.9, 0.4, 0.98); c.bezierCurveTo(0.8, 0.7, 0.75, 0.3, 0.5, 0.06); }); fill(c, '#ffffff', () => oval(c, 0.53, 0.27, 0.085)); line(c, '#ffffff', 0.15, () => { c.moveTo(0.5, 0.48); c.lineTo(0.42, 0.78); }); },
  axis: (c, ink) => { fill(c, ink, () => poly(c, [0.36, 0], [0.62, 0], [1, 1], [0.7, 1])); fill(c, ink, () => poly(c, [0.3, 0.3], [0.44, 0.62], [0.27, 1], [0, 1])); },
  atm: (c, ink) => { flat(c, ink); word(c, 'ATM', 0.5, 0.54, 0.6, '#ffffff', 'SdaBold', 0.85); },
  union: (c, ink) => { flat(c, ink); line(c, '#d8333a', 0.125, () => { c.moveTo(0.2, 0.2); c.lineTo(0.2, 0.64); c.bezierCurveTo(0.2, 0.92, 0.6, 0.92, 0.6, 0.64); c.lineTo(0.6, 0.42); }); line(c, '#2a4f94', 0.125, () => { c.moveTo(0.4, 0.62); c.lineTo(0.4, 0.38); c.bezierCurveTo(0.4, 0.08, 0.8, 0.08, 0.8, 0.38); c.lineTo(0.8, 0.82); }); },
  relaxHeart: (c, ink) => { fill(c, ink, () => heart(c)); c.save(); c.beginPath(); heart(c); c.clip(); for (let i = -9; i <= 9; i++) line(c, '#f3dfae', 0.018, () => { c.moveTo(0.5, 0.98); c.lineTo(0.5 + i * 0.075, -0.1); }); c.restore(); fill(c, ink, () => c.rect(0.12, 0.33, 0.76, 0.22)); word(c, 'RELAX', 0.5, 0.45, 0.24, '#f3efe0', 'SdaSlabHeavy', 0.72); },
  hours: (c, ink) => { fill(c, ink, () => oval(c, 0.5, 0.5, 0.49)); word(c, 'Chaayos', 0.5, 0.27, 0.19, '#ffffff', 'SdaCooper', 0.7); word(c, '24', 0.5, 0.52, 0.36, '#c9e84a', 'SdaBold', 0.7); word(c, 'HOURS', 0.5, 0.77, 0.16, '#ffffff', 'SdaBold', 0.6); },
  beerSquare: (c, ink) => { c.save(); c.translate(0.5, 0.5); c.rotate(-0.21); c.translate(-0.5, -0.5); fill(c, ink, () => c.rect(0.09, 0.09, 0.82, 0.82)); word(c, 'THE', 0.32, 0.21, 0.13, '#1a1a1a', 'SdaBold', 0.4); word(c, 'BEER', 0.5, 0.45, 0.4, '#1a1a1a', 'SdaNarrow', 0.74); word(c, 'CAFÉ', 0.5, 0.76, 0.25, '#d3202c', 'SdaBold', 0.7); c.restore(); },
  canara: (c, ink) => { fill(c, ink, () => poly(c, [0.5, 0.02], [0.98, 0.95], [0.6, 0.95], [0.38, 0.5])); fill(c, '#0d4fa0', () => poly(c, [0.34, 0.36], [0.62, 0.95], [0.02, 0.95])); fill(c, '#ffffff', () => poly(c, [0.45, 0.52], [0.62, 0.86], [0.3, 0.86])); },
  atmSquare: (c, ink) => { flat(c, ink); word(c, 'atm', 0.5, 0.5, 0.46, '#ffffff', 'SdaBold', 0.85); },
  pnb: (c, ink) => { line(c, ink, 0.12, () => { c.arc(0.5, 0.5, 0.4, 0.5, 5.8); c.moveTo(0.5, 0.75); c.lineTo(0.5, 0.35); c.arc(0.58, 0.45, 0.13, 3.4, 8); }); },
  bean: (c, ink) => { line(c, ink, 0.07, () => { oval(c, 0.5, 0.5, 0.44); c.moveTo(0.55, 0.08); c.bezierCurveTo(0.25, 0.4, 0.8, 0.6, 0.45, 0.92); }); },
  frame: (c, ink) => { for (const [x, y, w, h] of [[0, 0, 1, 0.06], [0, 0.94, 1, 0.06], [0, 0, 0.015, 1], [0.985, 0, 0.015, 1]]) fill(c, ink, () => c.rect(x, y, w, h)); },
  diamond: (c, ink) => { fill(c, ink, () => poly(c, [0, 0.483], [0.518, 1], [1, 0.483], [0.518, 0])); line(c, '#c9a35a', 0.007, () => { poly(c, [0.05, 0.483], [0.518, 0.95], [0.95, 0.483], [0.518, 0.05]); c.closePath(); }); },
  stripes: (c) => { fill(c, '#e9dcd6', () => c.rect(0, 0, 1, 1)); c.save(); c.beginPath(); c.rect(0, 0, 1, 1); c.clip(); for (let i = -10; i < 12; i++) fill(c, '#b5566a', () => poly(c, [i / 6, 1], [i / 6 + 0.085, 1], [i / 6 + 1.085, 0], [i / 6 + 1, 0])); c.restore(); line(c, '#8ec3c4', 0.12, () => c.rect(0.02, 0.02, 0.96, 0.96)); },
  gable: (c, ink) => { // reclaimed planks, uneven in length and colour
    c.save(); c.beginPath(); poly(c, [0, 1], [1, 1], [0.486, 0]); c.closePath(); c.clip(); flat(c, ink); const tones = ['#a8683f', '#8a4f30', '#b97a48', '#74402a', '#9a5c3a', '#c08a58'];
    for (let i = 0; i < 9; i++) { let y = 0; for (let j = 0; y < 1; j++) { const n = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1, h = 0.22 + n * 0.4; fill(c, tones[Math.floor(n * 97) % 6], () => c.rect(i / 9, y, 1 / 9 - 0.008, h - 0.008)); y += h; } }
    c.restore(); line(c, '#8ec3c4', 0.05, () => { poly(c, [0.03, 0.975], [0.486, 0.04], [0.97, 0.975]); c.closePath(); });
  },
  tiledRoof: (c, ink) => { // red and white diamonds of the same size
    c.save(); c.beginPath(); poly(c, [0.129, 1], [1, 1], [0.919, 0], [0, 0]); c.closePath(); c.clip(); flat(c, ink); const w = 1 / 15, h = 1 / 5;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 17; i++) { const x = i * w, y = j * h; fill(c, '#e6dcda', () => poly(c, [x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y])); }
    for (let j = 0; j < 11; j++) for (let i = 0; i < 17; i++) { const x = (i + (j % 2) / 2) * w, y = (j * h) / 2; line(c, 'rgba(60,25,30,.38)', 0.003, () => poly(c, [x - w / 2, y], [x, y + h / 2], [x + w / 2, y])); }
    c.restore();
  },
  tyres: (c) => { const n = [['MRF', '#d8202a', '#ffffff'], ['CEAT', '#1b4fa0', '#f58220'], ['JK TYRE', '#f2d21c', '#1a1a1a'], ['APOLLO', '#ffffff', '#5a2a82'], ['BRIDGESTONE', '#ffffff', '#c8202a'], ['MICHELIN', '#1f3b86', '#f4d92e'], ['GOODYEAR', '#1c4fa0', '#f4d92e'], ['YOKOHAMA', '#b7d23a', '#1a1a1a']]; n.forEach(([t, bg, ink], i) => { const x = (i % 4) / 4, y = Math.floor(i / 4) / 2; fill(c, bg, () => c.rect(x + 0.008, y + 0.03, 0.234, 0.44)); word(c, t, x + 0.125, y + 0.25, 0.3, ink, 'SdaNarrow', 0.2); }); },
  loop: (c, ink) => { line(c, '#ffffff', 0.2, () => { c.moveTo(0.5, 0.5); c.bezierCurveTo(0.3, 0, 0.1, 0.05, 0.1, 0.5); c.bezierCurveTo(0.1, 0.95, 0.3, 1, 0.5, 0.5); c.bezierCurveTo(0.7, 0, 0.9, 0.05, 0.9, 0.5); c.bezierCurveTo(0.9, 0.95, 0.7, 1, 0.5, 0.5); }); line(c, ink, 0.1, () => { c.moveTo(0.5, 0.5); c.bezierCurveTo(0.3, 0, 0.1, 0.05, 0.1, 0.5); c.bezierCurveTo(0.1, 0.95, 0.3, 1, 0.5, 0.5); c.bezierCurveTo(0.7, 0, 0.9, 0.05, 0.9, 0.5); c.bezierCurveTo(0.9, 0.95, 0.7, 1, 0.5, 0.5); }); },
  tick: (c, ink) => fill(c, ink, () => poly(c, [0, 0.42], [0.2, 0.42], [0.4, 0.7], [0.8, 0], [1, 0], [0.45, 1], [0.35, 1])),
  swoosh: (c, ink) => { for (const [s, d] of [['#ffffff', 0], [ink, 0.16], ['#0d3f8c', 0.34]] as [string, number][]) fill(c, s, () => { c.moveTo(0, 1); c.bezierCurveTo(0.35, 0.9 - d * 0.4, 0.6, 0.35 + d, 1, d); c.lineTo(1, 0.24 + d); c.bezierCurveTo(0.65, 0.7 + d * 0.8, 0.4, 1, 0, 1); }); },
  lotus: (c, ink) => petals(c, ink),
  bubble: (c, ink) => { fill(c, '#7d3f78', () => { oval(c, 0.5, 0.45, 0.48, 0.44); poly(c, [0.5, 0.8], [0.72, 0.8], [0.68, 1]); }); fill(c, ink, () => oval(c, 0.5, 0.45, 0.43, 0.39)); ['WHAT', 'A COMIC', 'SHOW!'].forEach((t, i) => word(c, t, 0.5, 0.27 + i * 0.19, 0.18, '#e9e4ea', 'SdaBrush', 0.66)); },
  keys: (c, ink) => { flat(c, '#17171a'); for (let i = 0; i < 12; i++) { const y = i / 12; fill(c, ink, () => c.rect(0.1, y + 0.012, 0.8, 0.06)); fill(c, '#17171a', () => c.rect(0.32, y + 0.026, 0.68, 0.014)); fill(c, '#17171a', () => c.rect(0.32, y + 0.026, 0.16, 0.034)); } },
  disc: (c, ink) => { fill(c, ink, () => oval(c, 0.5, 0.5, 0.49)); line(c, '#7a4c12', 0.03, () => oval(c, 0.5, 0.5, 0.4)); word(c, 'B', 0.5, 0.53, 0.55, '#7a4c12', 'SdaRoman', 0.6); },
  sz: (c, ink) => { fill(c, '#e9b92c', () => { for (let i = 0; i < 24; i++) oval(c, 0.5 + Math.cos((i / 24) * TAU) * 0.44, 0.5 + Math.sin((i / 24) * TAU) * 0.44, 0.06); oval(c, 0.5, 0.5, 0.45); }); fill(c, ink, () => oval(c, 0.5, 0.5, 0.37)); word(c, 'SZ', 0.5, 0.53, 0.42, '#c8202a', 'SdaSerif', 0.6); },
  time: (c, ink) => { fill(c, ink, () => oval(c, 0.5, 0.5, 0.48)); word(c, 'T', 0.5, 0.53, 0.6, '#f4d92e', 'SdaBold'); },
  bp: (c, ink) => word(c, 'BP', 0.5, 0.55, 1.1, ink, 'SdaItalicHeavy', 1),
  crown: (c, ink) => { line(c, ink, 0.08, () => { poly(c, [0.08, 0.95], [0.08, 0.1], [0.5, 0.7], [0.92, 0.1], [0.92, 0.95]); }); },
  cross: (c, ink) => { fill(c, ink, () => { c.rect(0.33, 0, 0.34, 1); c.rect(0, 0.33, 1, 0.34); }); },
  capF: (c, ink) => { line(c, ink, 0.07, () => oval(c, 0.5, 0.5, 0.45)); word(c, 'F', 0.5, 0.54, 0.66, ink, 'SdaSlab'); },
  // SUB and WAY: strokes 0.26 of the height, with the arrows growing out of the S and the Y.
  sub: (c, ink) => { c.scale(1 / 2.79, 1); c.transform(1, 0, -0.1, 1, 0.05, 0); fat(c, ink, 0.255, () => { c.moveTo(1.04, 0.13); c.lineTo(0.62, 0.13); c.bezierCurveTo(0.38, 0.13, 0.38, 0.5, 0.62, 0.5); c.lineTo(0.76, 0.5); c.bezierCurveTo(1, 0.5, 1, 0.87, 0.76, 0.87); c.lineTo(0.24, 0.87); c.moveTo(1.27, 0); c.lineTo(1.27, 0.58); c.bezierCurveTo(1.27, 0.97, 1.79, 0.97, 1.79, 0.58); c.lineTo(1.79, 0); c.moveTo(2.17, 0); c.lineTo(2.17, 1); c.moveTo(2.1, 0.13); c.lineTo(2.42, 0.13); c.bezierCurveTo(2.64, 0.13, 2.64, 0.49, 2.42, 0.49); c.lineTo(2.1, 0.49); c.moveTo(2.42, 0.49); c.bezierCurveTo(2.7, 0.49, 2.7, 0.87, 2.42, 0.87); c.lineTo(2.1, 0.87); }); fill(c, ink, () => poly(c, [0, 0.87], [0.33, 0.6], [0.33, 1.14])); },
  way: (c, ink) => { c.scale(1 / 3.17, 1); c.transform(1, 0, -0.1, 1, 0.05, 0); fat(c, ink, 0.255, () => { c.moveTo(0.15, 0); c.lineTo(0.15, 0.6); c.bezierCurveTo(0.15, 0.96, 0.62, 0.96, 0.62, 0.6); c.lineTo(0.62, 0.12); c.moveTo(0.62, 0.6); c.bezierCurveTo(0.62, 0.96, 1.09, 0.96, 1.09, 0.6); c.lineTo(1.09, 0); c.moveTo(1.43, 1); c.lineTo(1.43, 0.46); c.bezierCurveTo(1.43, 0.02, 1.95, 0.02, 1.95, 0.46); c.lineTo(1.95, 1); c.moveTo(1.43, 0.68); c.lineTo(1.95, 0.68); c.moveTo(2.27, 0); c.lineTo(2.27, 0.24); c.bezierCurveTo(2.27, 0.66, 2.72, 0.66, 2.72, 0.32); c.bezierCurveTo(2.72, 0.16, 2.8, 0.13, 2.9, 0.13); c.moveTo(2.5, 0.5); c.lineTo(2.5, 1); }); fill(c, ink, () => poly(c, [3.17, 0.13], [2.85, -0.13], [2.85, 0.4])); },
  costaS: (c, ink) => taper(c, ink, [[0.86, 0.13, 0.13], [0.5, 0.02, 0.19], [0.2, 0.24, 0.3], [0.45, 0.42, 0.4], [0.74, 0.62, 0.4], [0.62, 0.9, 0.26], [0.32, 1.0, 0.15], [0.02, 0.96, 0.05]]),
  // AURA in one drawing, 2.93 wide to 1 high: thin and thick strokes, no bars in the As, the R left open.
  aura: (c, ink) => { c.scale(1 / 2.93, 1); const a = (x: number) => { taper(c, ink, [[x + 0.01, 0.98, 0.05], [x + 0.2, 0.5, 0.06], [x + 0.39, 0.03, 0.07]]); taper(c, ink, [[x + 0.37, 0.02, 0.08], [x + 0.47, 0.4, 0.15], [x + 0.58, 0.78, 0.16], [x + 0.68, 0.94, 0.1], [x + 0.8, 0.97, 0.03]]); }; a(0); a(2.12); taper(c, ink, [[0.68, 0.03, 0.03], [0.8, 0.07, 0.1], [0.82, 0.4, 0.15], [0.86, 0.78, 0.14], [1.04, 0.95, 0.11], [1.22, 0.78, 0.08], [1.27, 0.4, 0.07], [1.28, 0.01, 0.07]]); taper(c, ink, [[1.4, 0.05, 0.05], [1.62, 0.05, 0.08], [1.86, 0.08, 0.13], [1.93, 0.26, 0.15], [1.8, 0.43, 0.11], [1.62, 0.5, 0.05]]); taper(c, ink, [[1.61, 0.49, 0.05], [1.74, 0.66, 0.15], [1.85, 0.86, 0.15], [1.94, 0.95, 0.09], [2.08, 0.97, 0.03]]); },
  // Drawn stroke by stroke on a 1290 by 355 grid.
  theobroma: (c, ink) => { c.scale(1 / 1290, 1 / 355); c.translate(-60, -35); const t = (...p: number[][]) => taper(c, ink, p), f = (...p: number[][]) => fill(c, ink, () => poly(c, ...p));
    f([104, 66], [137, 44], [137, 325], [104, 352]); f([58, 151], [88, 117], [186, 117], [155, 151]); t([118, 335, 12], [165, 280, 14], [212, 222, 16]); f([195, 66], [236, 40], [233, 312], [192, 342]);
    t([215, 325, 12], [255, 268, 18], [296, 224, 34], [280, 275, 36], [266, 318, 30], [300, 322, 20], [350, 290, 14]); t([345, 292, 14], [405, 268, 20], [432, 234, 22], [395, 230, 30], [362, 275, 34], [376, 318, 28], [420, 314, 18], [462, 280, 14]);
    for (const x of [500, 828]) { line(c, ink, 30, () => { c.ellipse(x, 275, 34, 44, 0.35, 0, TAU); }); } f([562, 64], [606, 35], [601, 322], [560, 352]); t([590, 262, 20], [640, 226, 28], [660, 240, 30], [640, 300, 24], [600, 350, 22], [552, 392, 8]);
    f([692, 246], [731, 222], [729, 312], [690, 338]); t([712, 268, 14], [755, 232, 24], [808, 214, 8]); f([900, 246], [938, 222], [934, 316], [896, 342]); t([915, 325, 12], [955, 268, 18], [998, 222, 32], [988, 270, 34], [978, 312, 26]); t([975, 318, 12], [1015, 268, 18], [1056, 232, 30], [1064, 282, 34], [1092, 322, 28], [1150, 300, 14]);
    t([1258, 226, 10], [1205, 236, 28], [1160, 282, 32], [1172, 322, 28], [1212, 300, 18], [1250, 236, 24], [1236, 290, 32], [1262, 328, 32], [1310, 316, 22], [1352, 280, 6]); },
  // The square, nearly closed S of Helter Skelter.
  helterS: (c, ink) => fill(c, ink, () => { const cut = (...p: number[][]) => { poly(c, ...p); c.closePath(); }; cut([0.04, 0.02], [0.92, 0], [0.98, 0.05], [0.98, 0.4], [0.62, 0.4], [0.62, 0.46], [0.8, 0.47], [0.92, 0.56], [0.92, 1], [0.03, 1], [0.24, 0.6], [0, 0.48]); cut([0.4, 0.17], [0.4, 0.4], [0.5, 0.4], [0.58, 0.17]); cut([0.52, 0.66], [0.4, 0.84], [0.56, 0.84]); }),
  arrowUp: (c, ink) => fill(c, ink, () => poly(c, [0.5, 0], [1, 0.4], [0.72, 0.4], [0.72, 1], [0.28, 1], [0.28, 0.4], [0, 0.4])),
  arrowSign: (c, ink) => fill(c, ink, () => poly(c, [0, 0.5], [0.2, 0], [0.2, 0.15], [1, 0.15], [1, 0.85], [0.2, 0.85], [0.2, 1])),
  lorenzoStand: (c, ink) => { flat(c, ink); c.save(); c.translate(0.36, 0.05); c.scale(0.28, 0.17); MARKS.lotusWide(c, '#e48fb4'); c.restore(); ['LORENZO', 'LUXURY', 'SPA'].forEach((t, i) => word(c, t, 0.5, 0.33 + i * 0.13, 0.14, '#e8c53a', 'SdaSlab', 0.8)); for (const y of [0.7, 0.76, 0.88]) fill(c, '#2f9a55', () => c.rect(0.2, y, 0.6, 0.02)); },
  // Discs with slits for holes, 6.25 wide to 1 high.
  cocoba: (c, ink) => { c.scale(1 / 6.25, 1); const o = (x: number) => { fill(c, ink, () => { c.arc(x, 0.5, 0.5, 0, TAU); c.moveTo(x + 0.035, 0.36); c.ellipse(x, 0.36, 0.035, 0.12, 0, 0, TAU, true); }); }, k = (x: number) => fill(c, ink, () => { c.moveTo(x - 0.02, 0.5); c.arc(x, 0.5, 0.5, 0.42, TAU - 0.42); }); k(0.5); o(1.54); k(2.6); o(3.63); fill(c, ink, () => { c.moveTo(4.2, 0); c.lineTo(4.72, 0); c.bezierCurveTo(5.0, 0.02, 5.02, 0.36, 4.86, 0.45); c.bezierCurveTo(5.2, 0.55, 5.12, 1, 4.76, 1); c.lineTo(4.2, 1); c.closePath(); hole(c, 4.55, 0.3); hole(c, 4.57, 0.7); }); fill(c, ink, () => { c.moveTo(6.24, 1); c.lineTo(6.24, 0.48); c.bezierCurveTo(6.22, -0.16, 5.24, -0.16, 5.22, 0.5); c.bezierCurveTo(5.22, 0.8, 5.42, 1, 5.72, 1); c.lineTo(5.72, 0.8); c.lineTo(5.77, 0.8); c.lineTo(5.77, 1); c.closePath(); hole(c, 5.72, 0.42); }); },
  // Rings all of one size: the g is two of them, 1.2 wide to 0.7 high.
  gloo: (c, ink) => { c.scale(1 / 1.2, 1 / 0.7); const r = (x: number, y: number, s: string) => { c.strokeStyle = s; c.lineWidth = 0.09; c.beginPath(); c.arc(x, y, 0.12, 0, TAU); c.stroke(); }; r(0.165, 0.2, ink); r(0.165, 0.53, ink); fill(c, ink, () => { c.rect(0.25, 0.035, 0.08, 0.2); c.rect(0.4, 0, 0.075, 0.38); }); r(0.68, 0.2, '#d9a02c'); r(1.04, 0.2, ink); },
  lotusWide: (c, ink) => { // broad petals that overlap into a boat shape
    const leaf = (x: number, y: number, l: number, r: number) => { const f = () => { c.moveTo(x, y); c.bezierCurveTo(x - l * 0.5, y + 0.2, x - l, 0.7, 0.5, 1); c.bezierCurveTo(x + r, 0.7, x + r * 0.5, y + 0.2, x, y); }; fill(c, ink, f); line(c, 'rgba(150,80,170,.35)', 0.012, f); };
    leaf(0.21, 0.14, 0.02, 0.3); leaf(0.79, 0.14, 0.3, 0.02); leaf(0.5, 0, 0.3, 0.3);
    for (const d of [-1, 1]) { const f = () => { c.moveTo(0.5 + d * 0.5, 0.44); c.bezierCurveTo(0.5 + d * 0.36, 0.42, 0.5 + d * 0.16, 0.5, 0.5, 0.72); c.lineTo(0.5, 1); c.bezierCurveTo(0.5 + d * 0.3, 1, 0.5 + d * 0.44, 0.72, 0.5 + d * 0.5, 0.44); }; fill(c, ink, f); line(c, 'rgba(150,80,170,.35)', 0.012, f); }
  },
  orbit: (c, ink) => { const arc = (s: string, a: number, b: number) => { const p: number[][] = []; for (let i = 0; i <= 10; i++) { const t = a + ((b - a) * i) / 10, x = Math.cos(t) * 0.48, y = Math.sin(t) * 0.27; p.push([0.5 + x * 0.94 + y * 0.35, 0.5 - x * 0.5 + y * 0.94, 0.015 + 0.13 * Math.sin((i / 10) * Math.PI)]); } taper(c, s, p); }; arc(ink, 1.4, 3.7); arc('#2f9b7d', -1.7, 0.6); },
  relaxDot: (c, ink) => fill(c, ink, () => heart(c)),
  latticeEnd: (c, ink) => { c.save(); c.beginPath(); poly(c, [0, 0.45], [0.27, 0], [1, 0], [1, 1], [0, 1]); c.closePath(); c.clip(); flat(c, '#173f26'); for (let i = -14; i < 16; i++) line(c, ink, 0.034, () => { c.moveTo(i / 14, 0); c.lineTo(i / 14 + 0.6, 1); }); c.restore(); line(c, ink, 0.05, () => { poly(c, [0.02, 0.97], [0.02, 0.45], [0.27, 0.03], [0.98, 0.03], [0.98, 0.97]); c.closePath(); }); },
};

/** Board finishes, drawn in pixels. `m` is one metre. */
export function finish(c: C, look: string, x: number, y: number, w: number, h: number, m: number, bg: string) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const bars = (step: number, share: number, ink: string) => { c.fillStyle = ink; for (let i = 0; i < w; i += step * m) c.fillRect(x + i, y, step * share * m, h); };
  if (look === 'ribs') { bars(0.13, 0.4, 'rgba(0,0,0,.28)'); bars(0.13, 0.1, 'rgba(255,255,255,.2)'); }
  if (look === 'slats') { bars(0.09, 0.35, 'rgba(0,0,0,.45)'); bars(0.09, 0.08, 'rgba(255,255,255,.12)'); }
  if (look === 'panels') bars(1.2, 0.012, 'rgba(0,0,0,.35)');
  if (look === 'tiles') { bars(0.3, 0.05, 'rgba(255,255,255,.14)'); for (let j = 0; j < h; j += 0.15 * m) c.fillRect(x, y + j, w, 0.012 * m); }
  if (look === 'uprights') for (let i = 0, k = 0; i < w; i += 0.16 * m, k++) { c.fillStyle = `rgba(${k % 3 ? '0,0,0' : '255,210,160'},${0.08 + (k % 4) * 0.05})`; c.fillRect(x + i, y, 0.15 * m, h); }
  if (look === 'planks') for (let j = 0, k = 0; j < h; j += 0.17 * m, k++) { c.fillStyle = `rgba(0,0,0,${0.05 + ((k * 7) % 5) * 0.04})`; c.fillRect(x, y + j, w, 0.17 * m); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y + j, w, 0.012 * m); }
  if (look === 'lattice') { c.fillStyle = '#173f26'; c.fillRect(x, y, w, h); c.strokeStyle = bg; c.lineWidth = 0.075 * m; for (let i = -h; i < w + h; i += 0.14 * m) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + h * 0.8, y + h); c.stroke(); } c.lineWidth = 0.14 * m; c.strokeRect(x, y, w, h); }
  if (look === 'holes') { c.fillStyle = 'rgba(30,5,15,.5)'; for (let j = 0.03 * m; j < h; j += 0.07 * m) for (let i = 0.03 * m; i < w; i += 0.07 * m) { c.beginPath(); c.arc(x + i, y + j, 0.014 * m, 0, TAU); c.fill(); } }
  if (look === 'mint') { c.strokeStyle = '#c9a24a'; c.lineWidth = 0.02 * m; c.strokeRect(x + 0.08 * m, y + 0.06 * m, w - 0.16 * m, h - 0.12 * m); }
  if (look === 'icici') { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#8e1f22'); g.addColorStop(0.45, '#c9481f'); g.addColorStop(1, '#ee7f2a'); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = '#efe9e2'; c.fillRect(x, y + h - 0.16 * m, w, 0.16 * m); }
  if (look === 'worn') for (let i = 0; i < 90; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.1) % 1; c.fillStyle = i % 3 ? 'rgba(110,95,75,.13)' : 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(x + a * w, y + b * h, (0.05 + b * 0.25) * m, (0.02 + a * 0.08) * m, a, 0, TAU); c.fill(); }
  c.restore();
}
