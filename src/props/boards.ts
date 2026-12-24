/** Everything printed on street pieces, on one sheet. Wording follows the real boards where it could be read; the rest is invented. */
const N = 2048;
const AT = {
  subway: [0, 0, 320, 480], noStop: [330, 0, 320, 480], direction: [660, 0, 420, 480], police: [1090, 0, 958, 200], tagA: [1090, 210, 200, 260], welcome: [0, 490, 820, 444], tall: [0, 940, 200, 250], lane: [210, 940, 780, 250], insurance: [1010, 490, 1038, 600],
  poster: [0, 1200, 400, 620], sale: [410, 1200, 400, 620], cart: [820, 1200, 800, 330], binGreen: [820, 1540, 240, 300], binBlue: [1070, 1540, 240, 300], plate: [1320, 1540, 240, 120], chai: [1630, 1200, 418, 330], traffic: [1320, 1670, 240, 170], menu: [1630, 1540, 300, 480], stripe: [0, 1830, 800, 100], dtdc: [0, 1936, 160, 110],
} satisfies Record<string, [number, number, number, number]>;
export type Board = keyof typeof AT;
export const BOARDS = Object.keys(AT) as Board[];
export function board(name: Board): number[] { const [x, y, w, h] = AT[name]; return [(x + 2) / N, 1 - (y + h - 2) / N, (w - 4) / N, (h - 4) / N]; }

export function paintBoards(c: CanvasRenderingContext2D, font: string) {
  c.fillStyle = '#888'; c.fillRect(0, 0, N, N);
  const area = (n: Board, bg: string, draw: (w: number, h: number) => void) => { const [x, y, w, h] = AT[n]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = bg; c.fillRect(0, 0, w, h); draw(w, h); wear(w, h, x + y + 7); c.restore(); };
  const text = (s: string, x: number, y: number, size: number, colour: string, o: { bold?: boolean; align?: CanvasTextAlign; fit?: number; slant?: boolean } = {}) => { c.font = `${o.slant ? 'italic ' : ''}${o.bold === false ? 400 : 700} ${size}px "${font}", sans-serif`; c.fillStyle = colour; c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.fit); };
  const edge = (w: number, h: number, colour: string, t = 8, inset = 10) => { c.strokeStyle = colour; c.lineWidth = t; c.strokeRect(inset, inset, w - inset * 2, h - inset * 2); };
  const disc = (x: number, y: number, r: number, colour: string) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  /** Sun fading, dust along the bottom and a few runs. */
  const wear = (w: number, h: number, seed: number) => {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); r();
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 40 + r() * w * 0.3, g = c.createRadialGradient(x, y, 0, x, y, q), t = r() < 0.5 ? '70,58,40' : '235,230,215'; g.addColorStop(0, `rgba(${t},${0.1 * r()})`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    const g = c.createLinearGradient(0, h * 0.7, 0, h); g.addColorStop(0, 'rgba(90,76,56,0)'); g.addColorStop(1, 'rgba(90,76,56,0.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(70,60,45,${0.1 * r()})`; c.fillRect(r() * w, 0, 1 + r() * 3, h * (0.2 + 0.7 * r())); }
  };
  area('subway', '#1d4f9e', (w, h) => {
    edge(w, h, '#e8edf2', 6, 9); c.strokeStyle = '#f2f4f5'; c.lineWidth = 20; c.lineCap = 'butt'; c.beginPath(); c.moveTo(50, 110); c.lineTo(100, 110); c.lineTo(100, 160); c.lineTo(150, 160); c.lineTo(150, 210); c.lineTo(200, 210); c.lineTo(200, 260); c.lineTo(270, 260); c.stroke();
    // A walking figure going down.
    disc(185, 62, 20, '#f2f4f5'); c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.moveTo(182, 95); c.lineTo(178, 145); c.lineTo(210, 185); c.moveTo(178, 145); c.lineTo(150, 142); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(184, 98); c.lineTo(222, 128); c.moveTo(180, 100); c.lineTo(145, 118); c.stroke();
    text('पैदल पार पथ', w / 2, 315, 48, '#f2f4f5', { fit: 280 }); text('Pedestrian', w / 2, 375, 54, '#f2f4f5', { fit: 280 }); text('Subway', w / 2, 430, 54, '#f2f4f5', { fit: 280 });
  });
  area('noStop', '#1b56b4', (w, h) => {
    edge(w, h, '#e8edf2', 6, 9); disc(w / 2, 165, 122, '#c9222b'); disc(w / 2, 165, 96, '#1f4fae'); c.strokeStyle = '#c9222b'; c.lineWidth = 24; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(w / 2 - 76 * s, 89); c.lineTo(w / 2 + 76 * s, 241); } c.stroke();
    text('No Stopping', w / 2, 345, 50, '#f4f4f2', { fit: 285 }); text('No Standing', w / 2, 410, 50, '#f4f4f2', { fit: 285 });
  });
  area('direction', '#1c56a6', (w, h) => {
    edge(w, h, '#e8edf2', 6, 9); const row = (y: number, hi: string, en: string, a: string) => { text(hi, 40, y, 44, '#f4f4f2', { align: 'left' }); text(en, 40, y + 50, 46, '#f4f4f2', { align: 'left', fit: 270 }); text(a, w - 55, y + 25, 84, '#f4f4f2'); };
    row(70, 'आई आई टी', 'I.I.T. Delhi', '→'); c.fillStyle = '#e8edf2'; c.fillRect(24, 162, w - 48, 4); row(210, 'एस डी ए', 'S.D.A.', '←'); c.fillRect(24, 302, w - 48, 4); row(350, 'हौज़ ख़ास', 'Hauz Khas', '↑');
  });
  area('police', '#c8963c', (w, h) => { c.fillStyle = '#b57c2a'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12); text('DELHI', w * 0.31, h / 2 + 6, 112, '#a84f38', { fit: 300 }); text('POLICE', w * 0.665, h / 2 + 6, 112, '#a84f38', { fit: 370 }); for (const x of [70, w - 70]) { disc(x, h / 2, 46, '#f3ead0'); disc(x, h / 2, 36, '#2d4a8c'); disc(x, h / 2, 16, '#f3ead0'); } });
  area('tagA', '#e9b51d', (w, h) => { edge(w, h, '#1d1c1a', 6, 8); text('सावधान', w / 2, 60, 46, '#1d1c1a', { fit: 170 }); c.fillStyle = '#1d1c1a'; c.beginPath(); c.moveTo(112, 95); c.lineTo(66, 172); c.lineTo(96, 172); c.lineTo(82, 236); c.lineTo(138, 150); c.lineTo(106, 150); c.closePath(); c.fill(); });
  area('welcome', '#8c1430', (w, h) => {
    edge(w, h, '#a93049', 5, 6); text('SDA Market', w / 2, 82, 136, '#f4dc45', { fit: 700 }); text('Welcomes all Visitors', w / 2, 192, 84, '#e6dfe0', { bold: false, fit: 760 });
    // Three people holding hands: the emblem in outline.
    c.strokeStyle = '#d9b3ae'; c.lineWidth = 6; for (const k of [-1, 0, 1]) { const x = w / 2 + k * 48, y = 268 + Math.abs(k) * 5; c.beginPath(); c.arc(x, y - 12, 11, 0, 7); c.moveTo(x, y); c.lineTo(x, y + 34); c.lineTo(x - 14, y + 62); c.moveTo(x, y + 34); c.lineTo(x + 14, y + 62); c.moveTo(x - 24, y + 22); c.quadraticCurveTo(x, y + 2, x + 24, y + 22); c.stroke(); }
    text('Safdarjung Development Area', w / 2, 366, 38, '#e2cfd1', { fit: 640 }); text('Commercial Core Welfare Association (Regd.)', w / 2, 409, 36, '#e2cfd1', { fit: 700 });
  });
  area('dtdc', '#f4f3ef', (w, h) => { c.fillStyle = '#1b3f94'; c.fillRect(0, h * 0.72, w, h * 0.28); text('DTDC', w / 2, h * 0.38, 58, '#1b3f94', { fit: w - 20 }); text('COURIER', w / 2, h * 0.86, 22, '#f4f3ef', { fit: w - 30 }); });
  area('tall', '#1c56b0', (w, h) => { edge(w, h, '#e8edf2', 4, 5); ['आई आई टी', 'दिल्ली', 'I.I.T.', 'DELHI'].forEach((t, i) => text(t, w / 2, 40 + i * 56, 46, '#f4f4f2', { fit: 170 })); });
  /** Sheet fence in the back lane, pasted over with paper notices. */
  area('lane', '#7f8a8c', (w, h) => {
    for (let x = 0; x < w; x += 9) { c.fillStyle = x % 18 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 5, h); }
    const tint = ['#efe6cf', '#e7c84d', '#d9dfe2', '#c9503f', '#e9e2d6', '#6f9fc0', '#efe6cf'], word = ['TUITION', 'ROOMS', 'YOGA', 'SALE', 'MATHS', 'P.G.', 'MUSIC'];
    for (let i = 0; i < 24; i++) { const x = 12 + ((i * 97) % 700), y = 40 + ((i * 61) % 130), q = 44 + ((i * 13) % 26); c.save(); c.translate(x, y); c.rotate((((i * 7) % 5) - 2) * 0.02); c.fillStyle = tint[i % 7]; c.fillRect(0, 0, q, q * 1.35); text(word[(i * 3) % 7], q / 2, q * 0.3, q * 0.3, '#3a302a', { fit: q * 0.9 }); c.fillStyle = 'rgba(50,45,40,.45)'; for (let k = 0; k < 5; k++) c.fillRect(q * 0.12, q * (0.55 + k * 0.14), q * (0.5 + ((i + k) % 3) * 0.12), 2); c.restore(); }
  });
  area('insurance', '#d9c3b8', (w, h) => {
    c.fillStyle = '#96694f'; c.beginPath(); c.roundRect(250, 40, 760, 500, 34); c.fill(); c.beginPath(); c.moveTo(256, 170); c.lineTo(170, 226); c.lineTo(256, 262); c.fill();
    ['GHOSH BABU KE', 'CAR ACCIDENT KA', 'KHARCHA INSURANCE', 'NE COVER KIYA'].forEach((t, i) => text(t, 305, 100 + i * 62, 62, '#f7f1ea', { align: 'left' })); text('Achha Kiya', 340, 385, 74, '#3a2017', { align: 'left', slant: true }); text('INSURANCE LIYA', 320, 455, 66, '#3a2017', { align: 'left' }); text('HEALTH | MOTOR | HOME | CROP & MORE', 320, 512, 26, '#f7f1ea', { align: 'left' }); void h;
  });
  area('poster', '#c73a33', (w, h) => { c.fillStyle = '#e9d9b8'; c.fillRect(0, h * 0.62, w, h * 0.38); disc(w / 2, h * 0.36, 130, '#f0b93a'); text('WINTER', w / 2, h * 0.31, 78, '#7b1c18'); text('MELA', w / 2, h * 0.43, 96, '#7b1c18'); text('Crafts, food, music', w / 2, h * 0.74, 38, '#4b2b1e'); text('Entry free', w / 2, h * 0.86, 46, '#a3281f'); });
  area('sale', '#2f8a4c', (w, h) => { c.fillStyle = '#f3efe2'; c.fillRect(30, 40, w - 60, h * 0.5); text('Plant', w / 2, h * 0.21, 100, '#2f6b3d'); text('a tree', w / 2, h * 0.38, 100, '#2f6b3d'); text('हरी दिल्ली', w / 2, h * 0.7, 84, '#f3efe2'); text('Green Delhi', w / 2, h * 0.85, 52, '#f3efe2'); });
  area('cart', '#c8202b', (w, h) => {
    const foods = [['PAV BHAJI', '#c65a22'], ['CHOWMEIN', '#d9a441'], ['MOMOS', '#efe6d2'], ['GOL GAPPE', '#d8a03c'], ['ALOO TIKKI', '#a86a2c'], ['DAHI BHALLA', '#f1e8da']];
    foods.forEach(([t, k], i) => { const x = 20 + (i % 3) * 260, y = 12 + Math.floor(i / 3) * 158; c.fillStyle = '#7d1118'; c.fillRect(x, y, 240, 148); disc(x + 120, y + 62, 56, '#ece8df'); disc(x + 120, y + 62, 47, k); for (let j = 0; j < 40; j++) { const a = j * 2.4, d = 6 + ((j * 37) % 38); disc(x + 120 + Math.cos(a) * d, y + 62 + Math.sin(a) * d, 4 + (j % 5), ['rgba(90,30,10,.45)', 'rgba(255,225,150,.5)', 'rgba(60,120,40,.6)', 'rgba(200,60,30,.55)'][j % 4]); } text(t, x + 120, y + 131, 24, '#fff3d6'); }); void w; void h;
  });
  const bin = (n: 'binGreen' | 'binBlue', bg: string, hi: string, en: string) => area(n, bg, (w) => { c.fillStyle = '#eceae0'; c.fillRect(24, 24, w - 48, 66); text('SDMC', w / 2, 60, 58, '#b3212b'); c.fillStyle = 'rgba(240,240,230,.85)'; c.fillRect(24, 116, w - 48, 132); text(hi, w / 2, 152, 40, '#23352b'); text(en, w / 2, 208, 38, '#23352b', { fit: 180 }); });
  bin('binGreen', '#1f8c60', 'गीला कचरा', 'Wet waste'); bin('binBlue', '#1f5fae', 'सूखा कचरा', 'Dry waste');
  area('plate', '#e8b21f', (w, h) => { text('HKH 214', w / 2, h * 0.36, 48, '#1b1a18'); text('11 KV', w / 2, h * 0.74, 40, '#1b1a18'); });
  area('chai', '#efe7d4', (w, h) => { c.fillStyle = '#c4482a'; c.fillRect(0, 0, w, 90); text('CHAI  NASHTA', w / 2, 47, 60, '#fff4da', { fit: 380 }); ['Chai   15', 'Coffee   25', 'Bun maska   40', 'Maggi   50'].forEach((t, i) => text(t, w / 2, 132 + i * 52, 42, '#4b2a1a')); void h; });
  area('traffic', '#d9d5c9', (w, h) => { text('NO PARKING', w / 2, h * 0.36, 40, '#b0241f', { fit: 210 }); text('TOW AWAY ZONE', w / 2, h * 0.7, 30, '#222', { fit: 210 }); });
  area('menu', '#f0eee6', (w) => { text('MENU', w / 2, 46, 52, '#30403a'); for (let i = 0; i < 17; i++) { c.fillStyle = 'rgba(50,60,56,.6)'; c.fillRect(28, 92 + i * 22, 90 + ((i * 53) % 90), 7); c.fillRect(w - 60, 92 + i * 22, 32, 7); } });
  area('stripe', '#ece8dc', (w, h) => { for (let x = -h; x < w; x += 100) { c.fillStyle = '#b3241f'; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 50, h); c.lineTo(x + 50 + h, 0); c.lineTo(x + h, 0); c.fill(); } });
}
