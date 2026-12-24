/**
 * Everything printed on the Cafe Sandoz building, on one shared sheet. Positions are pixels on a 2048 square.
 * Drawn from scratch in open fonts, each word stretched to the box it fills on the real sign. No picture was copied.
 * Print too small to read is drawn as plain strokes here, never as made-up words.
 */
import { area, printer, type Area } from '../print';

export const N = 2048;
const AT = {
  banner: [0, 0, 2048, 327], board: [0, 340, 2048, 271], valance: [0, 624, 2048, 88], menu: [0, 730, 640, 960], hotels: [660, 730, 560, 760], logo: [1240, 730, 740, 740], podium: [1240, 1490, 500, 500], lg: [1770, 1490, 260, 200], airtel: [1770, 1710, 270, 270], lightbox: [660, 1510, 560, 98],
} satisfies Record<string, Area>;
export type PrintName = keyof typeof AT;

export const rect = (name: PrintName): Area => area(N, AT[name]);

export function paintPrints(c: CanvasRenderingContext2D) {
  const { r, area, face, fit, round, ring, box, wear, lines } = printer(c, AT);

  // T.I.M.E. banner, in units of 1/250 m.
  area('banner', '#eacb12', 2048 / 1987, (w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#dfcb14'); g.addColorStop(0.3, '#e6cd16'); g.addColorStop(0.6, '#efd64c'); g.addColorStop(1, '#eed033'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const seal = (x: number, y: number, q: number, colour: string) => { ring(x, y, q, q * 0.13, colour); ring(x, y, q * 0.55, q * 0.09, colour); c.fillStyle = colour; c.fillRect(x - q * 0.3, y - q * 0.24, q * 0.6, q * 0.14); c.fillRect(x - q * 0.08, y - q * 0.24, q * 0.16, q * 0.55); };
    for (let x = 12; x < w; x += 28.6) { seal(x, 18, 10, '#8d7a1c'); seal(x, 297, 10, '#8d7a1c'); } for (let y = 45; y < 285; y += 28) { seal(10, y, 10, '#8d7a1c'); seal(w - 11, y, 10, '#8d7a1c'); }
    seal(210, 103, 32, '#23331f'); [...'T.I.M.E.'].forEach((ch, i) => { const a = -1.25 + i * 0.36; if (ch === '.') { c.fillStyle = '#23331f'; c.beginPath(); c.arc(210 + Math.sin(a) * 23, 103 - Math.cos(a) * 23, 1.5, 0, 7); c.fill(); return; } c.save(); c.translate(210 + Math.sin(a) * 24, 103 - Math.cos(a) * 24); c.rotate(a); c.font = face({}, 13); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 0, 0); c.restore(); }); box(208.5, 121, 211.5, 131, '#23331f');
    fit('T.I.M.E.', 246, 59, 508, 126, '#1759b4', { italic: true, bold: 0.07, gap: 0.02 });
    fit('Triumphant Institute of', 254, 134, 486, 153, '#5c5a24', { weight: 400, italic: true }); fit('Management Education Pvt. Ltd.', 201, 158, 538, 177, '#5c5a24', { weight: 400, italic: true });
    fit('1st Floor', 277, 187, 434, 213, '#1d3f6c', { bold: 0.05 }); ring(188, 245, 16, 2.4, '#d99b27'); fit('✆', 180, 234, 197, 257, '#d99b27', { weight: 400 }); fit('46014522/23', 226, 227, 545, 263, '#dd9a2c', { weight: 700 });
    const course = (s: string, b: [number, number, number, number], t: [number, number, number, number], bg: string, bold = 0.07) => { box(...b, bg); fit(s, ...t, '#fbf8f0', { bold }); };
    course('CAT', [803, 56, 1130, 122], [868, 63, 1060, 111], '#b5a9d6'); course('IPM', [803, 128, 1130, 193], [860, 138, 1040, 187], '#6f4c41'); course('GMAT', [782, 204, 1110, 270], [800, 212, 1088, 262], '#6350a6');
    course('BANK', [1150, 53, 1480, 120], [1168, 58, 1452, 107], '#3f6a46'); course('GRE', [1152, 126, 1485, 190], [1212, 134, 1422, 182], '#6f4db0'); course('SSC', [1514, 52, 1858, 117], [1575, 54, 1783, 102], '#ef9a5c'); course('CUET', [1516, 121, 1858, 190], [1545, 127, 1833, 180], '#157a52');
    course('ADMISSION CONSULTING', [1128, 204, 1875, 270], [1150, 208, 1858, 258], '#ee9a5e', 0.01);
    const s = c.createLinearGradient(1600, 200, 1740, 300); s.addColorStop(0, 'rgba(110,80,20,0)'); s.addColorStop(0.5, 'rgba(100,72,18,.5)'); s.addColorStop(1, 'rgba(110,80,20,0)'); c.fillStyle = s; c.beginPath(); c.moveTo(1590, 200); c.quadraticCurveTo(1640, 285, 1760, 312); c.lineTo(1690, 318); c.quadraticCurveTo(1610, 270, 1590, 200); c.fill(); wear(w, h, 0.1);
  });

  // Roof board, in units of 1/250 m. The real letters stand proud, so each is drawn over its own darker side.
  area('board', '#e6d6c6', 2048 / 1800, (w, h) => {
    const proud = (colour: string, side: string, draw: (tone: string) => void) => { for (let i = 6; i > 0; i--) { c.save(); c.translate(-i * 0.45, i * 0.8); draw(side); c.restore(); } draw(colour); };
    c.fillStyle = '#6d6258'; for (const x of [427, 869, 1327]) c.fillRect(x, 0, 2.4, h);
    proud('#2f7f57', '#173f2f', (t) => fit('Myfloor', 30, 90, 302, 152, t, { font: 'script', weight: 400, bold: 0.03 })); fit('TM', 304, 107, 322, 115, '#8a7f76', { weight: 400 }); fit('saves nature', 176, 144, 302, 159, '#8b7d72', { font: 'roman', italic: true });
    proud('#6a5f5d', '#3a3233', (t) => { for (const [x, y, a, b] of [[330, 100, 22, 8], [355, 100, 34, 8], [330, 112, 8, 22], [342, 112, 26, 8], [342, 124, 26, 10], [372, 112, 7, 32], [383, 112, 7, 44], [330, 138, 38, 7], [330, 149, 49, 8]]) box(x, y, x + a, y + b, t); });
    proud('#5a4f57', '#2c272d', (t) => { fit('ALPTAHLS', 461, 110, 832, 154, t, { gap: 0.24, bold: 0.02 }); c.strokeStyle = t; c.lineWidth = 7; c.lineJoin = 'miter'; for (const x of [608, 643, 678]) { c.beginPath(); c.moveTo(x - 27, 104); c.lineTo(x, 68); c.lineTo(x + 27, 104); c.stroke(); } box(580, 102, 712, 111, t); }); fit('AUSTRIA', 603, 159, 705, 171, '#6b5f5b', { weight: 400, gap: 0.14 });
    proud('#3f66b0', '#22376c', (t) => fit('Jeoflor', 916, 62, 1282, 128, t, { bold: 0.03 })); proud('#7c4a40', '#43241f', (t) => { for (let i = 0; i < 5; i++) for (const y of [122, 133]) box(1117 + i * 30, y, 1143 + i * 30, y + 9, t); }); fit('AUSTRIA', 1133, 148, 1243, 159, '#4a3c3c', { gap: 0.08 });
    proud('#6d2f56', '#3c1a33', (t) => { c.fillStyle = t; c.beginPath(); c.moveTo(1418, 112); c.bezierCurveTo(1350, 134, 1345, 168, 1410, 168); c.bezierCurveTo(1470, 168, 1530, 148, 1560, 128); c.bezierCurveTo(1500, 146, 1440, 156, 1408, 152); c.bezierCurveTo(1382, 148, 1392, 128, 1418, 112); c.fill(); });
    proud('#2f9e86', '#1c6457', (t) => { c.fillStyle = t; c.beginPath(); c.moveTo(1555, 98); c.bezierCurveTo(1620, 66, 1700, 56, 1740, 62); c.bezierCurveTo(1760, 68, 1730, 96, 1694, 108); c.bezierCurveTo(1712, 92, 1716, 80, 1696, 78); c.bezierCurveTo(1650, 76, 1600, 88, 1555, 98); c.fill(); });
    proud('#5b4a86', '#2e2547', (t) => fit('indiana', 1423, 90, 1690, 132, t, { bold: 0.03 })); fit('TM', 1718, 56, 1746, 66, '#4a4348', { weight: 700 }); fit('floors & more...', 1548, 136, 1750, 152, '#5d5257', { weight: 400 }); fit('C-17, 2ND FLOOR, SDA MARKET, N.D.16', 1362, 206, 1750, 220, '#4a4348', { weight: 700 });
    wear(w, h, 0.12);
  });

  area('valance', '#4f5a55', 1, (w, h) => { fit('CAFE SANDOZ', w / 2 - 372, 18, w / 2 + 372, h - 20, '#b3a283', { weight: 400, gap: 0.03 }); wear(w, h, 0.12); });

  // The round crest, in units of its radius.
  area('logo', '#e9e6ea', 740 / 2, () => {
    c.translate(1, 1); const gold = '#eeb01c', deep = '#d1900f', pale = '#f5cf62';
    for (let i = 0; i < 32; i++) { c.save(); c.rotate((i * Math.PI) / 16); c.strokeStyle = gold; c.lineWidth = 0.021; c.lineCap = 'round';
      for (const s of [-1, 1]) { c.beginPath(); for (let k = 0; k <= 26; k++) { const a = (k / 26) * 7.6, q = 0.012 + a * 0.0062, x = s * (0.047 - Math.cos(a) * q), y = -0.8 - Math.sin(a) * q; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
      c.fillStyle = gold; const tall = i % 4 === 0; c.beginPath(); c.ellipse(0, tall ? -0.885 : -0.862, 0.016, tall ? 0.045 : 0.026, 0, 0, 7); c.fill(); if (tall) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.03, -0.87, 0.011, 0.034, s * 0.5, 0, 7); c.fill(); } c.restore(); }
    ring(0, 0, 0.735, 0.03, gold); ring(0, 0, 0.665, 0.085, gold); ring(0, 0, 0.665, 0.016, deep); ring(0, 0, 0.612, 0.012, pale);
    for (const [R, t] of [[0.485, pale], [0.45, gold], [0.415, pale]] as [number, string][]) { ring(0, 0, R, 0.02, t, -Math.PI / 2 - 0.86, -Math.PI / 2 + 0.86); ring(0, 0, R, 0.02, t, Math.PI / 2 - 0.86, Math.PI / 2 + 0.86); }
    round('SANDOZ', 0, 0, 0.552, 0.135, 0.232, '#9a2c50'); round('SANDOZ', 0, 0, 0.552, 0.135, 0.232, '#9a2c50', true); fit('S', -0.205, -0.262, 0.0, 0.262, '#c5144a', { font: 'tall', weight: 900 }); fit('Z', -0.005, -0.27, 0.185, 0.25, '#c5144a', { font: 'tall', weight: 900 });
  });
  area('podium', '#0f7663', 500 / 2, () => {
    c.translate(1, 1); ring(0, 0, 0.985, 0.03, '#d9c98f'); const a = 0.23, white = '#c9e0d8'; ring(0, 0, 0.895, 0.075, white, a, Math.PI - a); ring(0, 0, 0.895, 0.075, white, Math.PI + a, -a);
    fit('CAFÉ', -0.36, -0.49, 0.3, -0.26, white, { font: 'roman' }); fit('SANDOZ', -0.915, -0.185, 0.915, 0.13, white, { font: 'roman', bold: 0.02 });
  });

  area('menu', '#eff0f2', 1, (w, h) => {
    box(0, 0, w, 78, '#2f6257'); c.strokeStyle = '#cfe0d8'; c.lineWidth = 4; c.beginPath(); c.arc(116, 30, 22, 0, Math.PI); c.closePath(); c.stroke(); fit('Cafe', 150, 14, 278, 60, '#dfeae4', { weight: 400 }); fit('SANDOZ', 296, 14, 520, 60, '#eef4f0', { bold: 0.03 });
    const heads: [number, string][][] = [[[96, ''], [218, ''], [306, 'Coffee & Tea'], [452, 'Cold Coffee'], [534, ''], [584, ''], [640, ''], [742, '']], [[96, ''], [174, ''], [260, ''], [360, ''], [450, ''], [534, ''], [668, '']], [[96, ''], [198, ''], [286, ''], [364, ''], [460, ''], [568, ''], [700, '']], [[96, ''], [186, ''], [258, ''], [314, ''], [386, ''], [460, ''], [620, '']]];
    heads.forEach((col, i) => { const x = 14 + i * 157, cw = 142; if (i) box(x - 9, 90, x - 7.5, h - 60, '#8f9694'); col.forEach(([y, s], k) => { const next = col[k + 1]?.[0] ?? y + 130; box(x, y, x + (s ? 104 : 60 + r() * 62), y + 19, '#3c4442'); if (s) fit(s, x + 6, y + 4, x + 98, y + 16, '#eef1ee'); lines(x, y + 27, cw, Math.max(1, Math.floor((next - y - 36) / 11)), 11, '#7d827f', true); }); }); wear(w, h, 0.04);
  });
  // The hotel card: the room pictures are simple stand-in drawings, not the real photos.
  area('hotels', '#f4f1ec', 1, (w, h) => {
    const room = (x: number, y: number, a: number, b: number, wall: string, bed: string) => { c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); c.translate(x, y); c.scale(a / 100, b / 60); const g = c.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, wall); g.addColorStop(1, '#e8c9a4'); c.fillStyle = g; c.fillRect(0, 0, 100, 60); box(0, 46, 100, 60, '#9a6b4e'); box(18, 6, 34, 44, '#f3ece2'); box(50, 16, 96, 34, '#8c4f35'); c.fillStyle = bed; c.beginPath(); c.moveTo(48, 32); c.lineTo(94, 30); c.lineTo(100, 52); c.lineTo(36, 54); c.fill(); box(54, 26, 68, 33, '#fbf6ee'); box(72, 25, 86, 32, '#fbf6ee'); c.fillStyle = '#a4593a'; c.beginPath(); c.moveTo(42, 43); c.lineTo(97, 41); c.lineTo(99, 47); c.lineTo(39, 49); c.fill(); c.restore(); };
    room(0, 0, w, 268, '#c9835c', '#f0dcc0'); c.fillStyle = 'rgba(250,244,236,.85)'; c.fillRect(24, 12, 178, 52); fit('SANDOZ', 58, 24, 190, 52, '#b98a62', { weight: 400, gap: 0.05 }); fit('SANDOZ HOTELS', 30, 268, 440, 306, '#d08a3c', { gap: 0.02 }); for (let i = 0; i < 4; i++) { c.fillStyle = '#d08a3c'; c.beginPath(); c.arc(466 + i * 22, 288, 6, 0, 7); c.fill(); }
    box(0, 318, w, 362, '#3b6da6'); lines(90, 334, 400, 1, 34, '#dfe8f2'); room(26, 374, 158, 118, '#c08a62', '#e6c79c'); room(200, 374, 158, 118, '#8fa6a0', '#d5a0a6'); room(374, 374, 160, 118, '#c9c4bd', '#efece6');
    for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const eye = (a: number, b: number) => x >= a && x < a + 5 && y >= b && y < b + 5, e = eye(0, 0) || eye(12, 0) || eye(0, 12); if (e ? !([1, 3].includes(x % 12) && y % 12 > 0 && y % 12 < 4) && !([1, 3].includes(y % 12) && x % 12 > 0 && x % 12 < 4) : r() < 0.48) box(470 + x * 4.6, 512 + y * 4.6, 474.7 + x * 4.6, 516.7 + y * 4.6, '#2c2a2a'); }
    lines(28, 536, 400, 2, 18, '#77787a'); fit('AMENITIES', 30, 584, 246, 612, '#caa35c', { weight: 400 }); fit('CENTRALLY LOCATED', 52, 634, 258, 648, '#6c6c6e', { weight: 400 }); fit('LUXURIOUS ROOMS', 52, 694, 238, 708, '#6c6c6e', { weight: 400 }); lines(52, 664, 150, 1, 34, '#8a8a8c'); lines(52, 724, 180, 1, 34, '#8a8a8c');
    box(292, 602, w, h, '#df9f45'); lines(312, 622, 220, 1, 34, '#fff3dc'); lines(312, 666, 190, 2, 20, '#fff3dc'); lines(312, 720, 160, 1, 30, '#fff3dc'); wear(w, h, 0.05, 30);
  });
  // Badge on the AC units and lettering on the dish.
  area('lg', '#d6d1c6', 1, () => { c.strokeStyle = '#bf4a63'; c.lineWidth = 9; c.beginPath(); c.arc(130, 66, 44, 0.05, 5.2); c.lineTo(130, 66 - 1); c.stroke(); c.beginPath(); c.moveTo(130, 66); c.lineTo(174, 66); c.stroke(); box(125, 40, 133, 92, '#bf4a63'); box(125, 84, 150, 92, '#bf4a63'); c.beginPath(); c.fillStyle = '#bf4a63'; c.arc(110, 50, 6, 0, 7); c.fill(); fit('LG', 78, 130, 182, 186, '#8d8783', { bold: 0.04 }); });
  area('airtel', '#b3a08a', 1, (w, h) => { c.save(); c.translate(w / 2, h / 2); c.rotate(-0.35); fit('airtel', -62, -30, 88, 34, '#b5332c', { bold: 0.02 }); c.strokeStyle = '#b5332c'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-96, 8); c.bezierCurveTo(-112, -30, -74, -40, -76, -12); c.bezierCurveTo(-78, 8, -92, 20, -98, 30); c.stroke(); c.restore(); wear(w, h, 0.3, 30); });
  // The green light box that sticks out at the left end.
  area('lightbox', '#12b04c', 1, (w, h) => { fit('Café', 16, 16, 172, 78, '#f4fff0', { weight: 400, font: 'rounded' }); fit('SANDOZ', 194, 24, w - 18, 78, '#f4fff0', { font: 'rounded' }); c.strokeStyle = '#0d8a3b'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); });
}
