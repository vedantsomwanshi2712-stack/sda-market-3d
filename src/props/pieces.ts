/** Street furniture seen around the gate, the subway island and the market. Sizes in metres. x runs along a piece, z is its front. */
import { Shape, type Finish, type P3 } from './shape';
import { board, type Board } from './boards';

const F = {
  railing: { c: '#1f2a27', rough: 0.5, metal: 0.3, wear: 0.45 }, black: { c: '#23262a', rough: 0.5, metal: 0.3, wear: 0.4 }, green: { c: '#2c5540', rough: 0.55, metal: 0.2, wear: 0.5 }, white: { c: '#aeaba1', rough: 0.6, wear: 0.55 }, steel: { c: '#a9adae', rough: 0.32, metal: 0.85, wear: 0.15 }, dull: { c: '#8b8f90', rough: 0.55, metal: 0.6, wear: 0.4 },
  concrete: { c: '#a39d92', rough: 0.92, wear: 0.5 }, dark: { c: '#5d5a55', rough: 0.9, wear: 0.5 }, yellow: { c: '#bd8a2c', rough: 0.68, wear: 0.62 }, tar: { c: '#24231f', rough: 0.7, wear: 0.4 }, cable: { c: '#17181a', rough: 0.7, wear: 0.05 }, red: { c: '#94302c', rough: 0.55, wear: 0.4 }, reflect: { c: '#dcd9cf', rough: 0.35, wear: 0.2 },
  clay: { c: '#6f4433', rough: 0.95, wear: 0.6 }, wood: { c: '#7c5a3c', rough: 0.8, wear: 0.5 }, orange: { c: '#c9672a', rough: 0.85, wear: 0.4 }, lamp: { c: '#f2efe4', rough: 0.4, wear: 0, glow: 0.25 }, granite: { c: '#2b2b2d', rough: 0.35, wear: 0.4 }, cabinet: { c: '#46614c', rough: 0.55, wear: 0.55 },
  print: { c: '#ffffff', rough: 0.55, wear: 0.12 }, lit: { c: '#ffffff', rough: 0.4, wear: 0, glow: 0.35 }, puri: { c: '#cf9b45', rough: 0.7, wear: 0.1 }, canvasRed: { c: '#b03a2a', rough: 0.9, wear: 0.4 },
} satisfies Record<string, Finish>;
const line = (n: number, f: (t: number) => P3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Rails with upright bars; `len` is how long the panel is. */
function pickets(s: Shape, len: number, h: number, gap: number, bar: number, f: Finish, fine: boolean, tips = 0) {
  s.use(f).box(0, 0.12, 0, len, 0.035, 0.035).box(0, h - 0.12, 0, len, 0.035, 0.035); const n = Math.round(len / gap); for (const x of [-len / 2]) s.box(x, 0, 0, 0.055, h + 0.04, 0.055);
  if (fine) for (let i = 1; i < n; i++) s.box(-len / 2 + i * gap, 0.08, 0, bar, h - 0.1 + tips, bar); else for (let i = 1; i < n; i += 2) s.box(-len / 2 + (i + 0.5) * gap, 0.08, 0, bar * 1.6, h - 0.1 + tips, bar);
}
export const RAIL_LENGTH: Record<string, number> = { hairpin: 2, median: 2.4, 'gate-green': 2.4, garden: 1.5, steel: 2, grille: 1.6 };

/** A tapered concrete or steel pole with the black and yellow bands painted at car height. */
function bands(s: Shape, w: number) { const at = [0.42, 0.78, 1.1, 1.42, 1.74]; at.slice(0, -1).forEach((y, i) => s.use(i % 2 ? F.tar : F.yellow).box(0, y, 0, w, at[i + 1] - y, w)); }
function cableLoops(s: Shape, y: number, seed: number) { s.use(F.cable); for (let i = 0; i < 4; i++) { const r = 0.17 + i * 0.035, a = seed + i * 1.3; s.at(0.12 * Math.cos(a), y - i * 0.12, 0.12 * Math.sin(a), () => { s.pipe(line(12, (t) => [Math.cos(t * 6.283) * r, Math.sin(t * 6.283) * r * 1.4, Math.sin(t * 9 + a) * 0.03]), 0.009, 3); }, a); } }

const sign = (b: Board, w: number, h: number, up: number, post: Finish = F.dull) => (s: Shape) => { s.use(post).turned([[0.032, 0], [0.032, up + h], [0.0001, up + h + 0.01]], 8).box(0, up, 0.036, w, h, 0.02).use(F.print).print(board(b), 0, up, 0.048, w, h).use(F.dull).box(0, up + h * 0.2, 0.02, w * 0.9, 0.03, 0.02).box(0, up + h * 0.8, 0.02, w * 0.9, 0.03, 0.02); };

export const PIECES: Record<string, (s: Shape, fine: boolean) => void> = {
  // ---------- railings, one panel each ----------
  /** Black-green railing round the subway island: bars bent over in pairs like hairpins. */
  hairpin: (s, fine) => { const L = 2, n = 9; s.use(F.railing).box(-L / 2, 0, 0, 0.075, 1.02, 0.06).box(0, 0.12, 0, L, 0.04, 0.03).box(0, 0.7, 0, L, 0.04, 0.03); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.62) * (L / (n + 0.25)), w = 0.052; if (fine) s.pipe([[x - w, 0.05, 0], [x - w, 0.84, 0], [x - w * 0.6, 0.905, 0], [x + w * 0.6, 0.905, 0], [x + w, 0.84, 0], [x + w, 0.05, 0]], 0.011, 4); else s.box(x - w, 0.05, 0, 0.022, 0.85, 0.022).box(x + w, 0.05, 0, 0.022, 0.85, 0.022).box(x, 0.88, 0, w * 2, 0.024, 0.022); } },
  median: (s, fine) => pickets(s, 2.4, 1.2, 0.15, 0.02, F.black, fine, 0.1), 'gate-green': (s, fine) => pickets(s, 2.4, 0.95, 0.15, 0.018, F.green, fine, 0.05),
  /** Pale iron railing round the garden. */
  garden: (s, fine) => { s.use(F.white).box(0, 0.86, 0, 1.5, 0.05, 0.06).box(0, 0.1, 0, 1.5, 0.035, 0.03).box(-0.75, 0, 0, 0.05, 0.86, 0.05); const n = fine ? 12 : 6; for (let i = 1; i < n; i++) s.box(-0.75 + (1.5 * i) / n, 0.1, 0, fine ? 0.018 : 0.03, 0.78, 0.018); },
  steel: (s, fine) => { s.use(F.steel); for (const y of [0.4, 0.68, 0.96]) s.pipe([[-1, y, 0], [1, y, 0]], y > 0.9 ? 0.026 : 0.017, fine ? 8 : 4); s.at(-1, 0, 0, () => { s.turned([[0.026, 0], [0.026, 0.96]], fine ? 8 : 4); }); },
  /** The squared pattern on the wall in front of BiziBean. */
  grille: (s) => { s.use(F.white); for (const y of [0, 0.3, 0.62]) s.box(0, y, 0, 1.6, 0.03, 0.025); s.box(-0.8, -0.02, 0, 0.06, 0.72, 0.06); for (let i = 0; i < 6; i++) { const x = -0.8 + 0.13 + i * 0.267; s.box(x, 0, 0, 0.022, 0.64, 0.02).box(x + 0.13, i % 2 ? 0 : 0.3, 0, 0.022, 0.32, 0.02); } },

  // ---------- poles ----------
  poleConcrete: (s, fine) => { s.use(F.concrete).taper(0, 8.6, 0.27, 0.27, 0.17, 0.17); bands(s, 0.278); s.use(F.dull).box(0, 7.9, 0.1, 1.5, 0.07, 0.07).box(0, 7.25, 0.1, 1.1, 0.07, 0.07); for (const x of [-0.65, -0.25, 0.25, 0.65]) s.use(F.reflect).at(x, 7.97, 0.1, () => { s.turned([[0.03, 0], [0.045, 0.04], [0.03, 0.08], [0.04, 0.12], [0.0001, 0.14]], 7); }); if (!fine) return; s.use(F.dull).box(0.02, 3.1, 0.16, 0.34, 0.46, 0.18).use(F.print).print(board('tagA'), 0, 2.35, 0.135, 0.2, 0.26); cableLoops(s, 6.4, 1); s.use(F.cable); for (const a of [0, 1.7, 3.1]) s.pipe(line(10, (t) => { const y = 0.3 + t * 7, r = 0.15 + 0.05 * Math.sin(t * 8 + a); return [Math.cos(a + t * 1.2) * r, y, Math.sin(a + t * 1.2) * r]; }), 0.012, 3); },
  /** Dark steel street light with one arm, as at the Canara corner. */
  poleLight: (s) => { s.use(F.dark).turned([[0.13, 0], [0.13, 0.35], [0.085, 0.4], [0.07, 5], [0.05, 7.6]], 10).pipe(line(6, (t) => [0, 7.5 + Math.sin(t * 1.3) * 0.5, t * 1.5]), 0.032, 6).at(0, 7.95, 1.7, () => { s.use(F.dull).box(0, 0, 0, 0.26, 0.09, 0.6).use(F.lamp).box(0, -0.012, 0.03, 0.2, 0.014, 0.46); }, 0, 0.08); cableLoops(s, 6.2, 2); s.use(F.dull).box(0, 3.0, 0.13, 0.3, 0.42, 0.16); },
  poleSlim: (s) => { s.use(F.dark).turned([[0.075, 0], [0.075, 1], [0.05, 1.05], [0.045, 6.6], [0.0001, 6.62]], 8).use(F.print).print(board('tagA'), 0, 2.7, 0.06, 0.26, 0.34).back(board('tagA'), 0, 2.7, 0.055, 0.26, 0.34); bands(s, 0.155); },
  /** Tall mast with two arms on the road divider. */
  lampTwin: (s) => { s.use(F.dull).turned([[0.19, 0], [0.19, 0.06], [0.12, 0.08], [0.1, 1.4], [0.06, 10.6]], 10); for (const k of [-1, 1]) { s.use(F.dull).pipe(line(5, (t) => [k * 2.0 * t, 10.4 + Math.sin(t * 1.4) * 0.45, 0]), 0.032, 6).box(k * 2.25, 10.8, 0, 0.7, 0.09, 0.27).use(F.lamp).box(k * 2.25, 10.788, 0, 0.55, 0.014, 0.2); } },
  /** Short post light standing in the planter by the main gate. */
  lampPost: (s) => { s.use(F.dull).turned([[0.055, 0], [0.045, 0.5], [0.04, 3.9]], 8).box(0, 3.9, 0, 0.24, 0.05, 0.24).use(F.lamp).turned([[0.09, 3.95], [0.13, 4.2]], 10).use(F.dark).turned([[0.16, 4.2], [0.1, 4.28], [0.0001, 4.3]], 10); },

  // ---------- small pieces ----------
  bollardRed: (s) => { s.use(F.red).turned([[0.055, 0], [0.055, 0.78], [0.045, 0.82], [0.0001, 0.83]], 10).use(F.reflect).turned([[0.0565, 0.5], [0.0565, 0.6]], 10).turned([[0.0565, 0.67], [0.0565, 0.74]], 10); },
  bollardWhite: (s) => { s.use(F.white).turned([[0.04, 0], [0.04, 0.72], [0.0001, 0.74]], 10); }, bollardSteel: (s) => { s.use(F.steel).turned([[0.045, 0], [0.045, 0.86], [0.035, 0.89], [0.0001, 0.9]], 12); },
  bollardStone: (s) => { s.use(F.concrete).turned([[0.13, 0], [0.12, 0.6], [0.09, 0.66], [0.11, 0.72], [0.1, 0.82], [0.0001, 0.88]], 12); },
  /** Slatted steel bench on the subway island. */
  bench: (s) => { s.use(F.black); for (let i = 0; i < 6; i++) s.box(0, 0.45, -0.2 + i * 0.08, 1.8, 0.02, 0.045); for (const x of [-0.8, 0.8]) for (const z of [-0.18, 0.18]) s.box(x, 0, z, 0.04, 0.45, 0.04); for (const z of [-0.18, 0.18]) s.box(0, 0.2, z, 1.6, 0.03, 0.03); s.box(-0.8, 0.41, 0, 0.04, 0.04, 0.4).box(0.8, 0.41, 0, 0.04, 0.04, 0.4); },
  /** Long stone seat along the campus wall. */
  seatWall: (s) => { s.use(F.concrete).box(0, 0, 0, 2.4, 0.4, 0.42).use(F.dark).box(0, 0.4, 0, 2.44, 0.05, 0.48); },
  /** Drinking water in clay pots on an iron stand. */
  matkas: (s) => { s.use(F.black).box(0, 0.62, 0, 1.7, 0.035, 0.6); for (const x of [-0.8, 0, 0.8]) for (const z of [-0.26, 0.26]) s.box(x, 0, z, 0.035, 0.62, 0.035); for (const x of [-0.56, 0, 0.56]) s.use(F.clay).at(x, 0.64, 0, () => { s.curved([[0.07, 0], [0.18, 0.06], [0.25, 0.2], [0.2, 0.35], [0.1, 0.42], [0.095, 0.45], [0.135, 0.485], [0.125, 0.495]], 24).turned([[0.125, 0.49], [0.0001, 0.47]], 24).use({ c: '#6e6a62', rough: 0.5, metal: 0.5, wear: 0.3 }).turned([[0.15, 0.495], [0.15, 0.505], [0.03, 0.515], [0.025, 0.545], [0.0001, 0.55]], 18).use(F.clay); }); },
  barricade: (s, fine) => {
    const W = 2.3; s.use(F.yellow); for (const x of [-W / 2, W / 2]) { s.pipe([[x, 0.12, 0.32], [x, 1.42, 0.05], [x, 1.62, 0]], 0.024, 6).pipe([[x, 0.12, -0.32], [x, 1.42, -0.05], [x, 1.62, 0]], 0.024, 6).pipe([[x, 0.2, 0.3], [x, 0.2, -0.3]], 0.02, 5); } for (const [y, z] of [[1.62, 0], [1.36, 0.06], [0.96, 0.145], [0.55, 0.23], [0.3, 0.28]]) for (const k of [1, -1]) s.pipe([[-W / 2, y, z * k], [W / 2, y, z * k]], 0.018, 5);
    s.at(0, 0.56, 0.235, () => { s.use(F.print).print(board('police'), 0, 0, 0, W - 0.06, 0.4); }, 0, -0.205); s.at(0, 0.56, -0.235, () => { s.use(F.print).print(board('police'), 0, 0, 0, W - 0.06, 0.4); }, Math.PI, -0.205);
    if (fine) { s.use({ ...F.yellow, wear: 0.6 }); for (let i = 1; i < 30; i++) { const x = -W / 2 + (i * W) / 30; for (const k of [1, -1]) s.pipe([[x, 0.97, 0.145 * k], [x, 1.6, 0.005 * k]], 0.003, 3); } for (let j = 1; j < 9; j++) for (const k of [1, -1]) s.pipe([[-W / 2, 0.97 + j * 0.07, (0.145 - j * 0.0155) * k], [W / 2, 0.97 + j * 0.07, (0.145 - j * 0.0155) * k]], 0.003, 3); }
    for (const x of [-0.8, -0.27, 0.27, 0.8]) for (const [y, z] of [[1.08, 0.125], [0.36, 0.272]]) s.at(x, y, z, () => { s.use(F.red).pipe([[0, 0, 0], [0, 0.11, 0]], 0.075, 3, 0.001); }); s.use(F.tar); for (const x of [-0.95, 0.95]) s.at(x, 0.09, 0.32, () => { s.pipe([[-0.03, 0, 0], [0.03, 0, 0]], 0.09, 12); });
  },
  binGreen: (s) => bin(s, '#2c7d5c', 'binGreen'), binBlue: (s) => bin(s, '#2f5688', 'binBlue'),
  manhole: (s) => { s.use({ c: '#8c8172', rough: 0.95, wear: 0.8 }).turned([[0.5, 0], [0.49, 0.012], [0.33, 0.014]], 28).use(F.dark).turned([[0.325, 0.009], [0.0001, 0.012]], 28).box(0.12, 0.011, 0, 0.06, 0.004, 0.02).box(-0.12, 0.011, 0, 0.06, 0.004, 0.02); },
  grate: (s) => { s.use(F.dark).box(0, 0, 0, 0.72, 0.006, 0.72).use(F.black); for (let i = 0; i < 9; i++) s.box(-0.32 + i * 0.08, 0.004, 0, 0.026, 0.012, 0.7); s.box(0, 0.004, 0, 0.7, 0.013, 0.03); },
  cabinet: (s) => { s.use(F.concrete).box(0, 0, 0, 1.3, 0.18, 0.55).use(F.cabinet).box(0, 0.18, 0, 1.2, 1.15, 0.45).box(0, 1.33, 0, 1.28, 0.05, 0.54).use(F.black).box(0, 0.2, 0.226, 0.012, 1.1, 0.004).box(0.1, 0.75, 0.235, 0.03, 0.12, 0.02).use(F.print).print(board('tagA'), -0.32, 0.85, 0.2275, 0.2, 0.26); for (let i = 0; i < 6; i++) s.use(F.black).box(0.34, 0.3 + i * 0.04, 0.227, 0.3, 0.012, 0.006); },
  tank: (s) => { s.use({ c: '#1b1d1f', rough: 0.5, wear: 0.4 }).curved([[0.48, 0], [0.5, 0.05], [0.5, 0.28], [0.475, 0.33], [0.5, 0.38], [0.5, 0.66], [0.475, 0.71], [0.5, 0.76], [0.49, 0.98], [0.36, 1.16], [0.21, 1.22]], 28, 3).turned([[0.21, 1.2], [0.21, 1.31], [0.19, 1.33], [0.0001, 1.35]], 20); },

  // ---------- signs and boards ----------
  signSubway: sign('subway', 0.62, 0.93, 2.35), signNoStop: sign('noStop', 0.75, 1.12, 2.25), signDirection: sign('direction', 1.25, 1.43, 2.5), signParking: sign('traffic', 0.5, 0.36, 2.0),
  /** The maroon board over the wall in front of BiziBean. Its foot is the ground behind the wall. */
  welcome: (s) => { s.use(F.black); for (const x of [-1.05, 1.05]) s.box(x, 0, -0.44, 0.05, 2.9, 0.05).box(x, 1.7, -0.24, 0.04, 0.04, 0.42).box(x, 2.7, -0.24, 0.04, 0.04, 0.42); s.use({ c: '#8a2a2a', rough: 0.6, wear: 0.4 }).box(0, 1.58, 0, 2.44, 1.33, 0.06).use(F.print).print(board('welcome'), 0, 1.6, 0.032, 2.4, 1.29); },
  /** Tall narrow blue board by the footpath east of the gate. */
  signTall: (s) => { s.use(F.dull).turned([[0.05, 0], [0.05, 1.1]], 10).use({ c: '#1c56b0', rough: 0.45, wear: 0.25 }).box(0, 1.05, 0, 0.92, 2.5, 0.12).use(F.print).print(board('tall'), 0, 1.75, 0.062, 0.86, 1.1).back(board('tall'), 0, 1.75, -0.062, 0.86, 1.1); },
  /** Grey sheet fence covered in posters, 4.8 m long. */
  sheetFence: (s) => { s.use(F.dull); for (const x of [-2.4, -0.8, 0.8, 2.4]) s.box(x, 0, -0.05, 0.06, 3.75, 0.06); s.use({ c: '#7f8a8c', rough: 0.6, metal: 0.2, wear: 0.7 }).box(0, 0.5, 0, 4.8, 3.2, 0.03).use(F.print).print(board('lane'), 0, 1.0, 0.017, 4.8, 1.54); },
  // ---------- what lies about: on the island and along the lane ----------
  /** Foil-lined paper plates and a cup, dropped after eating. */
  litterPlates: (s) => { const foil: Finish = { c: '#b9b7b0', rough: 0.45, metal: 0.2, wear: 0.35 }; for (const [x, z, t, k] of [[0, 0, 0.1, 1], [0.42, 0.16, 0.05, 0.9], [-0.3, 0.38, 0.5, 0.95]]) s.at(x, 0.008, z, () => { s.use(foil).turned([[0.0001, 0.004], [0.055 * k, 0.004], [0.088 * k, 0.022], [0.09 * k, 0.02], [0.056 * k, 0]], 11).use({ c: '#7a4a26', rough: 0.8, wear: 0.2 }).turned([[0.034, 0.0055], [0.0001, 0.0065]], 7); }, x * 9, t * 0.5); s.use({ c: '#cfc9bc', rough: 0.8, wear: 0.3 }).at(0.2, 0.03, -0.24, () => { s.turned([[0.021, 0], [0.031, 0.075], [0.029, 0.074], [0.02, 0.004]], 9); }, 0.8, 1.5); },
  /** Chip packets, crushed cups and a bottle top. */
  litterPackets: (s) => { for (const [x, z, t, w, h, c] of [[0, 0, 0.4, 0.13, 0.17, '#9c3a2a'], [0.5, -0.2, 2, 0.1, 0.14, '#3e5c8a'], [-0.36, 0.24, 1.1, 0.12, 0.09, '#b08a2e'], [0.2, 0.42, 2.7, 0.07, 0.1, '#b9b4a8']] as const) s.at(x, 0.004, z, () => { s.use({ c, rough: 0.4, metal: 0.1, wear: 0.4 }); s.at(-w * 0.25, 0, 0, () => { s.box(0, 0, 0, w * 0.5, 0.008, h); }, 0, 0.05, 0.22); s.at(w * 0.24, 0.012, 0, () => { s.box(0, 0, 0, w * 0.5, 0.006, h * 0.94); }, 0.08, -0.05, -0.3); }, t); },
  /** Half bricks, broken cement and grit. */
  litterRubble: (s) => { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = 0.55 * r() ** 0.7, k = 0.018 + 0.05 * r() ** 2.2; s.use({ c: ['#8d8577', '#7d766a', '#8a5444', '#9a9183'][i % 4], rough: 0.95, wear: 0.5 }).at(Math.cos(a) * d, k * 0.3, Math.sin(a) * d, () => { s.taper(-k * 0.4, k * 0.7, k * 2.1, k * 1.5, k * 1.5, k * 1.1); }, r() * 6, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7); } },
  redBox: (s) => { s.use(F.red).box(0, 0.1, 0, 2.1, 1.3, 0.6).box(0, 1.4, 0, 2.16, 0.04, 0.66).use(F.black).box(0, 0.12, 0.301, 0.012, 1.25, 0.004).box(0.08, 0.7, 0.31, 0.03, 0.12, 0.02).box(0, 0, 0, 2, 0.1, 0.5); },
  cupboard: (s) => {
    s.use({ c: '#8d9294', rough: 0.5, metal: 0.3, wear: 0.5 }).box(0, 0.06, 0, 1.03, 1.72, 0.43).box(0, 1.76, 0.01, 1.07, 0.035, 0.49);
    // Two doors standing proud of the body, with vents, hinges and a lock plate.
    s.use({ c: '#9da2a3', rough: 0.45, metal: 0.3, wear: 0.4 }); for (const x of [-0.257, 0.257]) s.box(x, 0.1, 0.222, 0.495, 1.63, 0.018);
    s.use(F.black).box(0, 0.08, 0.216, 0.02, 1.66, 0.004).box(0.06, 0.9, 0.24, 0.025, 0.12, 0.025); for (const x of [-0.257, 0.257]) for (const y of [1.48, 1.52, 1.56, 0.24, 0.28]) s.box(x, y, 0.232, 0.26, 0.012, 0.004);
    s.use({ c: '#6f7375', rough: 0.5, metal: 0.5 }); for (const x of [-0.49, 0.49]) for (const y of [0.3, 1.45]) s.box(x, y, 0.234, 0.025, 0.09, 0.012); s.box(0.02, 0.88, 0.233, 0.05, 0.16, 0.006);
    s.use(F.black).box(0, 0, 0, 1, 0.06, 0.4);
  },
  /** Yard gates of upright steel bars, one leaf. */
  barGate: (s, fine) => gate(s, 2.5, 1.9, fine), barGateWide: (s, fine) => { for (const k of [-1, 1]) s.at(k * 1.56, 0, 0, () => { gate(s, 3.06, 2.05, fine); }); },
  /** Courier board standing behind the pots by the welcome board. */
  boardDTDC: (s) => { s.use(F.dull); for (const x of [-0.45, 0.45]) s.box(x, 0, -0.03, 0.04, 1.3, 0.04); s.box(0, 0.66, 0, 1.0, 0.66, 0.03).use(F.print).print(board('dtdc'), 0, 0.68, 0.017, 0.96, 0.62); },
  /** The board on two posts at the corner of the garden. */
  hoarding: (s) => { const P: Finish = { c: '#8f9493', rough: 0.6, metal: 0.3, wear: 0.6 }; s.use(P); for (const x of [-1.1, 1.1]) s.at(x, 0, -0.06, () => { s.turned([[0.07, 0], [0.07, 3.9]], 10); }); s.box(0, 2.1, 0, 2.9, 1.8, 0.1); ribs(s, 0, 2.1, -0.05, 2.9, 1.8); s.use(F.lit).print(board('sale'), -0.7, 2.18, 0.052, 1.2, 1.64).print(board('poster'), 0.7, 2.18, 0.052, 1.2, 1.64); },
  /** The white hoarding on posts beside Sandoz. Print side faces +z. */
  billboard: (s) => { const P: Finish = { c: '#c4bfb4', rough: 0.6, wear: 0.65 }; s.use(P).turned([[0.17, 0], [0.17, 0.05], [0.115, 0.07], [0.115, 3.4]], 14); s.at(-2.3, 0, -0.05, () => { s.use(P).turned([[0.115, 0], [0.115, 3.4]], 12); }); s.use({ c: '#cbc8c0', rough: 0.5, wear: 0.5 }).box(-1.1, 3.3, 0, 4.9, 2.75, 0.34); ribs(s, -1.1, 3.3, -0.17, 4.9, 2.75); s.use({ c: '#b9b6ae', rough: 0.6, wear: 0.6 }).box(-0.4, 2.62, 0.05, 3.2, 0.66, 0.05).use(F.lit).print(board('insurance'), -1.1, 3.55, 0.172, 4.5, 2.3); },
  /** Lit advertising box on one post, on the road divider. Printed both sides. */
  unipole: (s) => { s.use(F.white).turned([[0.075, 0], [0.075, 2.9]], 12).box(0, 2.9, 0, 1.36, 2.02, 0.3).use(F.lit).print(board('poster'), 0, 2.98, 0.152, 1.2, 1.86).back(board('sale'), 0, 2.98, -0.152, 1.2, 1.86); },

  // ---------- food ----------
  /** The gol gappa and snacks cart in the Sandoz court. */
  cart: (s, fine) => {
    s.use(F.steel).box(0, 0.12, 0, 1.75, 0.06, 0.78).use(F.print).print(board('cart'), 0, 0.18, 0.391, 1.7, 0.7).back(board('cart'), 0, 0.18, -0.391, 1.7, 0.7).use(F.red).box(0, 0.18, 0, 1.74, 0.7, 0.77).use(F.steel).box(0, 0.88, 0, 1.86, 0.06, 0.9).box(0, 1.72, 0, 1.8, 0.05, 0.8).box(0, 1.77, 0, 1.0, 0.1, 0.4).use(F.tar); for (const x of [-0.7, 0.7]) for (const z of [-0.28, 0.28]) s.at(x, 0.06, z, () => { s.pipe([[0, 0, -0.03], [0, 0, 0.03]], 0.06, 10); });
    s.use(F.steel); for (const x of [-0.85, 0.85]) for (const z of [-0.38, 0.38]) s.box(x, 0.94, z, 0.035, 0.78, 0.035); s.box(0, 1.34, 0, 1.7, 0.02, 0.72);
    // Hundreds of puris heaped behind the glass, warm under the tube light.
    s.use(F.lamp).box(0, 1.68, 0.3, 1.5, 0.03, 0.04).use({ ...F.puri, glow: 0.06 }); const layers = fine ? 4 : 2, wide = fine ? 0.074 : 0.12;
    for (let k = 0; k < layers; k++) { const nx = Math.floor((1.62 - k * 0.12) / wide), nz = Math.floor((0.66 - k * 0.1) / wide); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const o = Math.sin(i * 12.9 + j * 78.2 + k * 37.7) * 43758.5, q = o - Math.floor(o); if (fine && k < layers - 1 && i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue; if (k === layers - 1 && q < 0.35) continue; s.at((i - (nx - 1) / 2) * wide + (q - 0.5) * 0.02, 1.355 + k * wide * 0.72, (j - (nz - 1) / 2) * wide + (q - 0.5) * 0.02, () => { s.ball(wide * 0.53, 0.8 + q * 0.15, fine ? 6 : 5); }, q * 6, (q - 0.5) * 0.8); } }
    s.use(F.steel); for (const [x, r] of [[-0.5, 0.13], [-0.1, 0.11], [0.25, 0.15]]) s.at(x, 0.94, 0.05, () => { s.turned([[r * 0.8, 0], [r, 0.12], [r * 0.95, 0.12], [0.0001, 0.1]], 14); }); s.use(F.red).box(0.62, 0.95, 0.1, 0.24, 0.1, 0.2);
  },
  prepTable: (s) => { s.use(F.steel).box(0, 0.82, 0, 1.1, 0.03, 0.6).box(0, 0.25, 0, 1.05, 0.02, 0.55); for (const x of [-0.52, 0.52]) for (const z of [-0.27, 0.27]) s.box(x, 0, z, 0.03, 0.82, 0.03); s.use(F.tar).box(-0.1, 0.85, 0, 0.45, 0.14, 0.35).use(F.dull).at(-0.1, 0.99, 0, () => { s.turned([[0.12, 0], [0.3, 0.05], [0.29, 0.05], [0.0001, 0.02]], 18); }); s.use(F.puri); for (let i = 0; i < 12; i++) s.at(-0.1 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 1.02, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), () => { s.ball(0.04, 0.45, 7); }); s.use(F.dull).at(0.3, 0.27, 0, () => { s.turned([[0.12, 0], [0.16, 0.18], [0.15, 0.18], [0.0001, 0.15]], 14); }).at(-0.25, 0.27, 0.05, () => { s.turned([[0.1, 0], [0.17, 0.13], [0.0001, 0.11]], 14); }); },
  /** Tea stall by the east gate, under an orange awning. */
  teaStall: (s) => {
    s.use({ c: '#b8bab6', rough: 0.45, metal: 0.4, wear: 0.5 }).box(0, 0, 0, 2.3, 0.95, 0.75).use(F.red).box(0, 0.5, 0.378, 2.3, 0.12, 0.01).use(F.print).print(board('chai'), 0.55, 0.12, 0.379, 0.9, 0.36).use(F.wood).box(0, 0.95, 0, 2.4, 0.04, 0.85); s.use(F.dark); for (const x of [-1.12, 1.12]) for (const z of [-0.36, 0.36]) s.box(x, 0.95, z, 0.04, 1.35, 0.04);
    s.use({ c: '#8a8c88', rough: 0.6, wear: 0.6 }).box(0, 1.0, -0.36, 2.2, 1.2, 0.02); for (const y of [1.4, 1.75]) s.use(F.wood).box(0, y, -0.24, 2.1, 0.025, 0.22);
    // Biscuit jars above, packets below.
    for (let i = 0; i < 9; i++) s.at(-0.92 + i * 0.23, 1.775, -0.24, () => { s.use({ c: ['#b98a4e', '#8a5a30', '#d2b98a', '#a8442f'][i % 4], rough: 0.25, wear: 0 }).turned([[0.075, 0], [0.08, 0.03], [0.08, 0.17], [0.055, 0.2]], 12).use(i % 2 ? F.red : F.yellow).turned([[0.062, 0.2], [0.062, 0.235], [0.0001, 0.237]], 12); });
    for (let i = 0; i < 26; i++) { const c = ['#a83a2e', '#c79a35', '#3d7355', '#cfc8b8', '#3f5e8c', '#7c4a7a'][(i * 5) % 6]; s.at(-0.98 + i * 0.078, 1.425, -0.24 + (i % 3) * 0.02, () => { s.use({ c, rough: 0.35, wear: 0 }).box(0, 0, 0, 0.066, 0.15 + ((i * 7) % 4) * 0.018, 0.05).use({ c: '#e6dfcf', rough: 0.35, wear: 0 }).box(0, 0.05, 0.026, 0.05, 0.045, 0.002); }, (i % 3) * 0.12 - 0.1, -0.12); }
    s.at(0, 2.32, 0.12, () => { s.use(F.orange).box(0, 0, 0, 2.8, 0.03, 1.5); for (let i = 0; i < 14; i++) s.use(i % 2 ? F.orange : F.reflect).box(-1.3 + i * 0.2, -0.16, 0.75, 0.2, 0.17, 0.012); }, 0, 0.14);
    s.use(F.dull).at(-0.7, 0.99, 0.05, () => { s.box(0, 0, 0, 0.4, 0.12, 0.36).curved([[0.1, 0.12], [0.145, 0.19], [0.13, 0.3], [0.06, 0.36], [0.0001, 0.375]], 16).pipe([[0.12, 0.22, 0], [0.2, 0.26, 0], [0.25, 0.34, 0]], 0.018, 6).pipe([[-0.1, 0.34, 0], [-0.04, 0.47, 0], [0.06, 0.47, 0], [0.1, 0.34, 0]], 0.009, 5); }); for (let i = 0; i < 10; i++) s.use({ c: '#c9d2cc', rough: 0.15, wear: 0 }).at(-0.15 + (i % 5) * 0.09, 0.99, 0.12 + Math.floor(i / 5) * 0.09, () => { s.turned([[0.025, 0], [0.034, 0.09]], 8); });
  },
  umbrella: (s) => { s.use(F.dull).turned([[0.2, 0], [0.2, 0.06], [0.025, 0.08], [0.022, 2.35]], 10); s.use({ c: '#e0b21f', rough: 0.85, wear: 0.3 }).turned([[1.35, 1.95], [0.9, 2.17], [0.0001, 2.42]], 8).turned([[0.0001, 2.4], [0.9, 2.15], [1.35, 1.93]], 8).turned([[1.36, 1.8], [1.35, 1.95]], 8); },
  drum: (s) => { s.use(F.steel).turned([[0.2, 0], [0.2, 0.42], [0.21, 0.43], [0.21, 0.46], [0.0001, 0.48]], 18); }, stool: (s) => { s.use(F.wood).box(0, 0.42, 0, 0.34, 0.04, 0.34); for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) s.box(x, 0, z, 0.04, 0.42, 0.04); s.box(0, 0.16, 0.13, 0.26, 0.03, 0.03).box(0, 0.16, -0.13, 0.26, 0.03, 0.03); },
  /** Steel outdoor table and chair, as outside the coffee shops. */
  cafeTable: (s) => { s.use(F.dull).turned([[0.24, 0], [0.24, 0.02], [0.035, 0.05], [0.03, 0.7]], 16).use({ c: '#4a3a2e', rough: 0.45, wear: 0.15 }).turned([[0.0001, 0.7], [0.375, 0.7], [0.385, 0.715], [0.375, 0.735], [0.0001, 0.736]], 26); },
  cafeChair: (s, fine) => { const r = fine ? 6 : 3; s.use(F.black); for (const x of [-0.2, 0.2]) s.pipe([[x, 0, 0.21], [x, 0.44, 0.19]], 0.011, r).pipe([[x, 0, -0.24], [x, 0.44, -0.19], [x, 0.7, -0.22], [x * 0.85, 0.84, -0.25]], 0.011, r).pipe([[x, 0.43, 0.2], [x, 0.43, -0.2]], 0.011, r); s.pipe([[-0.17, 0.84, -0.25], [0.17, 0.84, -0.25]], 0.011, r); for (let i = 0; i < 6; i++) s.use({ c: '#6d4c33', rough: 0.6, wear: 0.2 }).box(0, 0.44, -0.17 + i * 0.07, 0.42, 0.016, 0.058); for (let i = 0; i < 3; i++) s.at(0, 0.58 + i * 0.085, -0.205 - i * 0.013, () => { s.box(0, 0, 0, 0.38, 0.06, 0.014); }, 0, -0.12); },
  /** Yellow wire cage for gas bottles. */
  cage: (s, fine) => { s.use(F.yellow); for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) s.box(x, 0, z, 0.04, 1.8, 0.04); for (const y of [0.05, 0.9, 1.78]) { for (const z of [-0.4, 0.4]) s.box(0, y, z, 1.2, 0.03, 0.03); for (const x of [-0.6, 0.6]) s.box(x, y, 0, 0.03, 0.03, 0.8); } const n = fine ? 14 : 7; for (let i = 1; i < n; i++) for (const z of [-0.4, 0.4]) s.box(-0.6 + (1.2 * i) / n, 0.05, z, 0.008, 1.75, 0.008); for (let i = 1; i < n * 0.7; i++) for (const x of [-0.6, 0.6]) s.box(x, 0.05, -0.4 + (0.8 * i) / (n * 0.7), 0.008, 1.75, 0.008); for (const x of [-0.3, 0.2]) s.use({ c: '#a8302c', rough: 0.5, wear: 0.5 }).at(x, 0.06, 0, () => { s.curved([[0.15, 0], [0.16, 0.05], [0.16, 0.42], [0.08, 0.52], [0.04, 0.53]], 16, 3).turned([[0.1, 0.52], [0.1, 0.62], [0.09, 0.62]], 12); }); },
  hoseReel: (s) => { s.use(F.red).box(0, 0.55, 0, 0.6, 0.75, 0.24).box(0, 0, -0.08, 0.08, 0.55, 0.08).use(F.reflect).box(0, 0.62, 0.122, 0.5, 0.6, 0.004).use(F.red).pipe(line(16, (t) => [Math.cos(t * 6.283) * 0.18, 0.92 + Math.sin(t * 6.283) * 0.18, 0.13]), 0.02, 5); },
  menuBoard: (s) => { s.at(0, 0, 0, () => { s.use(F.wood).box(0, 0, 0, 0.6, 1.2, 0.03).use(F.print).print(board('menu'), 0, 0.2, 0.017, 0.52, 0.94); }, 0, -0.16); s.use(F.wood).pipe([[0, 1.05, -0.17], [0, 0, -0.55]], 0.015, 4); },
};
/** The back of a printed board: dull sheet in an angle-iron frame, with braces across. */
function ribs(s: Shape, x: number, y: number, z: number, w: number, h: number) {
  s.use({ c: '#6f716f', rough: 0.7, metal: 0.4, wear: 0.35 }).box(x, y + 0.04, z - 0.004, w - 0.08, h - 0.08, 0.008); s.use({ c: '#4c4b48', rough: 0.65, metal: 0.4, wear: 0.4 });
  const n = Math.max(2, Math.round(w / 0.9)); for (let i = 0; i <= n; i++) s.box(x - w / 2 + 0.03 + ((w - 0.06) * i) / n, y, z - 0.03, 0.045, h, 0.045); for (const k of [0, 0.5, 1]) s.box(x, y + (h - 0.05) * k, z - 0.035, w, 0.05, 0.05);
}
function gate(s: Shape, w: number, h: number, fine: boolean) {
  const f: Finish = { c: '#59605f', rough: 0.55, metal: 0.45, wear: 0.6 }; s.use(f); for (const x of [-w / 2 + 0.03, 0, w / 2 - 0.03]) s.box(x, 0.1, 0, 0.055, h - 0.1, 0.05); for (const y of [0.1, 0.62, h * 0.62, h - 0.05]) s.box(0, y, 0, w, 0.05, 0.04);
  const n = Math.round(w / (fine ? 0.115 : 0.23)); for (let i = 1; i < n; i++) s.box(-w / 2 + (w * i) / n, 0.12, 0, fine ? 0.018 : 0.03, h - 0.02, 0.018); s.use(F.dull).box(w / 2 - 0.16, h * 0.5, 0.03, 0.2, 0.03, 0.03).box(w / 2 - 0.03, 0, 0, 0.03, 0.12, 0.03);
}
function bin(s: Shape, c: string, b: 'binGreen' | 'binBlue') {
  const body: Finish = { c, rough: 0.7, wear: 0.85 }; s.use(body).taper(0.05, 0.98, 0.42, 0.42, 0.56, 0.56, true).box(0, 0.05, 0, 0.42, 0.02, 0.42); for (const [x, z, w, d] of [[0, 0.29, 0.64, 0.04], [0, -0.29, 0.64, 0.04], [0.29, 0, 0.04, 0.54], [-0.29, 0, 0.04, 0.54]]) s.box(x, 0.95, z, w, 0.06, d);
  s.at(0, 0.3, 0.232, () => { s.use(F.print).print(board(b), 0, 0, 0, 0.36, 0.48); }, 0, 0.076); s.use({ c: '#3a3631', rough: 0.95, wear: 0.6 }).box(0, 0.6, 0, 0.48, 0.02, 0.48); for (let i = 0; i < 9; i++) s.use({ c: ['#d8d3c6', '#b98a50', '#c65a3a', '#7d8f6a'][i % 4], rough: 0.8, wear: 0.3 }).at(-0.16 + ((i * 0.618) % 1) * 0.32, 0.62, -0.16 + ((i * 0.38 * 2) % 1) * 0.32, () => { s.box(0, 0, 0, 0.12, 0.07, 0.09); }, i, i * 0.4); s.use(F.black).box(-0.18, 0, 0, 0.05, 0.06, 0.4).box(0.18, 0, 0, 0.05, 0.06, 0.4);
}
