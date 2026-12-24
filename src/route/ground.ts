/** Kerbs, road paint, walls, plinths and sloping aprons. */
import type { Layout, MarkDef, MasonryDef, PlinthDef } from '../core/layout';
import type { Finish, Mason, Skin } from './mason';

const compass = (a: number[], b: number[]) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, gap = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const pick = <T,>(m: Mason, a: T[]) => a[Math.floor(m.r() * a.length)];

/** Precast blocks 0.6 m long, each a little out of line, painted in turn where the style says so. */
export function kerbs(m: Mason, list: NonNullable<Layout['kerbs']>) {
  for (const k of list) {
    let turn = 0; for (let i = 0; i < k.path.length - 1; i++) {
      const a = k.path[i], b = k.path[i + 1], len = gap(a, b), n = Math.max(1, Math.round(len / 0.6)), w = len / n;
      m.frame(a[0], a[1], compass(a, b), () => {
        for (let j = 0; j < n; j++) {
          const pair = Math.floor((turn + j) / 2) % 2, paint = k.style === 'yellow' ? (pair ? '#33312d' : '#a98235') : k.style === 'white' ? (pair ? '#37352f' : '#b9b5a8') : pick(m, ['#aaa69e', '#a09c95', '#b2aea6', '#98948d']);
          // Knocked out of line by tyres over the years; now and then one has sunk.
          const off = (m.r() - 0.5) * 0.03, up = (m.r() - 0.5) * 0.018 - (m.r() < 0.05 ? 0.035 : 0), o: Finish = { tint: paint, bevel: 0.022, wear: k.style === 'plain' ? 0.15 : 0.32 + m.r() * 0.3, grime: [0.95, 0.4], skip: 'y-', shift: [m.r() * 2, m.r() * 2] };
          m.box(k.style === 'plain' ? 'slab' : 'plaster', j * w + 0.004, (j + 1) * w - 0.004, -0.3, 0.022 + up + (k.rise ?? 0), -0.08 + off, 0.08 + off, o);
        }
      });
      turn += n;
    }
  }
}

/** Painted lines on the road. */
export function marks(m: Mason, list: MarkDef[]) {
  for (const k of list) {
    let run = 0; const [on, off] = k.dash ?? [4, 0], y = (k.y ?? 0) + 0.005, h = k.width / 2, o = { tint: k.colour ?? '#dcd8cc', wear: k.wear ?? 0.5, n: [0, 1, 0] as [number, number, number] };
    for (let i = 0; i < k.path.length - 1; i++) {
      const a = k.path[i], b = k.path[i + 1], len = gap(a, b);
      m.frame(a[0], a[1], compass(a, b), () => { for (let u = -(run % (on + off)); u < len; u += on + off) { const u0 = Math.max(0, u), u1 = Math.min(len, u + on); if (u1 - u0 > 0.02) m.face('mark', [[u0, y, -h], [u1, y, -h], [u1, y, h], [u0, y, h]], o); } });
      run += len;
    }
  }
}

interface WallLook { skin: Skin; tints: string[]; panel: number; thick: number; cap?: { skin: Skin; tint: string; h: number; out: number }; base?: string; grime: [number, number]; bevel?: number }
export const WALLS: Record<string, WallLook> = {
  // The gate's side walls: coursed grey-brown stone with a cement top.
  campus: { skin: 'rubble', tints: ['#cdc2b2'], panel: 3, thick: 0.42, cap: { skin: 'slab', tint: '#b3a797', h: 0.07, out: 0.05 }, grime: [0.6, 0.45] },
  // Further west the same wall turns pinkish and rougher.
  rough: { skin: 'rubble', tints: ['#c98672', '#cf8f7b'], panel: 3, thick: 0.42, cap: { skin: 'slab', tint: '#a4978a', h: 0.07, out: 0.05 }, grime: [0.7, 0.5] },
  front: { skin: 'granite', tints: ['#cdb0a0', '#d5bcab', '#c4a593', '#d9c3b2'], panel: 0.6, thick: 0.34, cap: { skin: 'granite', tint: '#4b4442', h: 0.05, out: 0.04 }, base: '#5b514c', grime: [0.7, 0.25], bevel: 0.006 },
  garden: { skin: 'granite', tints: ['#6d6763', '#645e5b', '#77706b'], panel: 0.9, thick: 0.3, cap: { skin: 'granite', tint: '#3d3a39', h: 0.04, out: 0.035 }, grime: [0.6, 0.3], bevel: 0.004 },
  brick: { skin: 'brick', tints: ['#f2e6da'], panel: 3, thick: 0.35, cap: { skin: 'slab', tint: '#aaa093', h: 0.07, out: 0.04 }, grime: [0.75, 0.5] },
  plaster: { skin: 'plaster', tints: ['#d9cdb6'], panel: 3, thick: 0.35, cap: { skin: 'slab', tint: '#b0a697', h: 0.06, out: 0.04 }, grime: [0.85, 0.6] },
  bed: { skin: 'slab', tints: ['#b0a798', '#a89e8f'], panel: 1.2, thick: 0.2, grime: [0.8, 0.45], bevel: 0.02 },
  seat: { skin: 'slab', tints: ['#c08a1c', '#2b2a27'], panel: 0.6, thick: 0.42, grime: [0.7, 0.35], bevel: 0.02 },
  pillar: { skin: 'granite', tints: ['#2b2a2b'], panel: 9, thick: 0.5, cap: { skin: 'granite', tint: '#232223', h: 0.06, out: 0.05 }, grime: [0.5, 0.15], bevel: 0.008 },
};

export function masonry(m: Mason, list: MasonryDef[]) {
  for (const w of list) {
    const k = WALLS[w.style]; if (!k) throw new Error(`No wall style called ${w.style}`);
    const path = w.closed ? [...w.path, w.path[0]] : w.path, t = (w.thick ?? k.thick) / 2, y0 = w.y0 ?? 0, cap = k.cap?.h ?? 0, painted = w.style === 'seat';
    let turn = 0; for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], len = gap(a, b), e0 = i || w.closed ? t : 0, e1 = i < path.length - 2 || w.closed ? t : 0, n = Math.max(1, Math.round((len + e0 + e1) / k.panel)), s = (len + e0 + e1) / n;
      m.frame(a[0], a[1], compass(a, b), () => {
        // Corners overlap by half a thickness, so shave alternate runs a hair to keep faces from fighting.
        const thin = i % 2 ? 0.002 : 0; for (let j = 0; j < n; j++) {
          const plain = !k.bevel; m.box(k.skin, -e0 + j * s + (plain ? 0 : 0.0015), -e0 + (j + 1) * s - (plain ? 0 : 0.0015), y0 - 0.3, w.height - cap, -t + thin, t - thin, { tint: painted ? k.tints[Math.floor((turn + j) / 2) % 2] : pick(m, k.tints), bevel: k.bevel, grime: k.grime, wear: painted ? 0.4 : 0.1, skip: `y-${plain && j ? 'a-' : ''}${plain && j < n - 1 ? 'a+' : ''}`, shift: plain ? [0, 0] : [m.r() * 2, m.r() * 2] });
        }
        turn += n; m.solid(-e0, len + e1, y0 - 0.3, w.height, -t, t);
        if (k.base) m.box(k.skin, -e0, len + e1, y0 - 0.02, y0 + 0.12, -t - 0.012, t + 0.012, { tint: k.base, grime: 0.6, skip: 'y-' });
        if (k.cap) { const c = k.cap, q = Math.max(1, Math.round((len + e0 + e1) / 1.2)), v = (len + e0 + e1) / q; for (let j = 0; j < q; j++) m.box(c.skin, -e0 + j * v + (j ? 0.002 : -c.out), -e0 + (j + 1) * v + (j < q - 1 ? -0.002 : c.out), w.height - c.h, w.height + thin, -t - c.out, t + c.out, { tint: c.tint, bevel: 0.01, grime: 0.55, shift: [m.r() * 2, m.r() * 2] }); }
      });
    }
  }
}

/** Shop floors above the court: `top` paving, `side` facing, `tread` and `riser` of the steps. */
interface PlinthLook { top: Skin; topTint?: string; side: Skin; sideTint: string; tread: Skin; treadTint: string; riserTint: string; edge?: string }
export const PLINTHS: Record<string, PlinthLook> = {
  dark: { top: 'granite', topTint: '#6f6a67', side: 'granite', sideTint: '#4b4746', tread: 'granite', treadTint: '#4d4948', riserTint: '#5b5554' },
  cream: { top: 'granite', topTint: '#d6c8b6', side: 'granite', sideTint: '#dccfbd', tread: 'granite', treadTint: '#5a4a44', riserTint: '#e0d4c2' },
  grey: { top: 'kota', topTint: '#d9d6cf', side: 'slab', sideTint: '#bdb8ae', tread: 'granite', treadTint: '#a9a59e', riserTint: '#b4b0a8' },
  pale: { top: 'granite', topTint: '#cfd4c8', side: 'granite', sideTint: '#bfc5b9', tread: 'granite', treadTint: '#bcc2b6', riserTint: '#c7ccc0' },
  brick: { top: 'brickpave', topTint: '#b98a72', side: 'brickpave', sideTint: '#a87a63', tread: 'brickpave', treadTint: '#a3735c', riserTint: '#a87a63' },
  maroon: { top: 'granite', topTint: '#8d7a70', side: 'granite', sideTint: '#5d3a37', tread: 'granite', treadTint: '#6f3f3b', riserTint: '#5b3532', edge: '#2d2423' },
  deck: { top: 'granite', topTint: '#a49b92', side: 'granite', sideTint: '#6e6660', tread: 'granite', treadTint: '#7c746d', riserTint: '#857d75' },
  yellow: { top: 'kota', topTint: '#cfc9bd', side: 'slab', sideTint: '#b5ac9d', tread: 'slab', treadTint: '#b5ac9d', riserTint: '#aaa192', edge: '#c9982c' },
};
export const RISE = 0.15, TREAD = 0.32;

/** Where a plinth's floors are, in metres along it and out from its front line: the deck, then each step down. */
export function levels(p: PlinthDef): { u0: number; u1: number; v0: number; v1: number; y: number }[] {
  const len = gap(p.a, p.b), n = Math.max(1, Math.ceil(p.height / 0.2)), rise = p.height / n, out = [{ u0: 0, u1: len, v0: -p.back, v1: p.reach, y: p.height }];
  for (const s of p.steps) for (let k = 1; k < n; k++) out.push({ u0: s.from, u1: s.to, v0: p.reach + (k - 1) * TREAD, v1: p.reach + k * TREAD, y: p.height - k * rise });
  return out;
}

export function plinths(m: Mason, list: PlinthDef[]) {
  for (const p of list) {
    const k = PLINTHS[p.style]; if (!k) throw new Error(`No plinth style called ${p.style}`);
    // Going from a to b with the street on the right hand, so c is metres out from the front line.
    m.frame(p.a[0], p.a[1], compass(p.a, p.b), () => {
      const [deck, ...steps] = levels(p), H = p.height, nose = 0.035;
      m.solid(deck.u0, deck.u1, -0.3, H, deck.v0, deck.v1); if (p.edged) m.solid(deck.u0, deck.u1, H, H + 0.9, deck.v1 - 0.05, deck.v1); m.box(k.side, deck.u0 + 0.01, deck.u1 - 0.01, -0.05, H - 0.04, deck.v0, deck.v1 - 0.015, { tint: k.sideTint, grime: [0.85, 0.3], skip: 'y-y+c-' });
      m.box(k.top, deck.u0, deck.u1, H - 0.04, H, deck.v0, deck.v1 - 0.28, { tint: k.topTint, skip: 'y-c-c+', grime: 0.2 });
      for (let u = deck.u0, n = Math.max(1, Math.round((deck.u1 - deck.u0) / 1.2)), w = (deck.u1 - deck.u0) / n, i = 0; i < n; i++, u += w) m.box(k.tread, u + 0.0015, u + w - 0.0015, H - 0.04, H, deck.v1 - 0.28, deck.v1 + 0.012, { tint: k.edge ?? k.treadTint, bevel: 0.008, grime: 0.25, skip: 'y-c-', shift: [m.r() * 2, m.r() * 2], wear: k.edge ? 0.4 : 0 });
      for (const s of steps) {
        m.box(k.side, s.u0, s.u1, -0.05, s.y - 0.03, s.v0 - 0.02, s.v1 - 0.012, { tint: k.riserTint, grime: [0.7, 0.4], skip: 'y-y+c-' });
        for (let u = s.u0, n = Math.max(1, Math.round((s.u1 - s.u0) / 1.5)), w = (s.u1 - s.u0) / n, i = 0; i < n; i++, u += w) m.box(k.tread, u + 0.001, u + w - 0.001, s.y - 0.032, s.y, s.v0 - 0.02, s.v1 + 0.012, { tint: k.treadTint, bevel: 0.007, grime: 0.35, skip: 'y-c-', shift: [m.r() * 2, m.r() * 2] });
        if (k.edge) m.box('paint', s.u0 + 0.01, s.u1 - 0.01, s.y, s.y + 0.002, s.v1 - nose - 0.02, s.v1 - 0.02, { tint: k.edge, wear: 0.6, skip: 'y-' });
      }
      if (p.ramp) { // a side ramp along the front, with a steel rail; the slope itself is in the layout's ramps
        const { from, to, length } = p.ramp, c1 = deck.v1 + 1.05, dir = to > from ? 1 : -1, e = from + dir * length;
        const y = (u: number) => H * (1 - Math.abs(u - from) / length), posts = Math.max(2, Math.round(length / 1.1)); for (const h of [0.45, 0.9]) m.tube('metal', [[from, H + h, c1 - 0.05], [e, h, c1 - 0.05]], 0.02, { tint: '#b9bcbd', wear: 0.05, round: 8 }); for (let i = 0; i <= posts; i++) { const u = from + (dir * length * i) / posts; m.tube('metal', [[u, y(u), c1 - 0.05], [u, y(u) + 0.9, c1 - 0.05]], 0.02, { tint: '#b9bcbd', wear: 0.05, round: 8 }); }
        m.solid(Math.min(from, e), Math.max(from, e), 0, H + 0.9, c1 - 0.08, c1 - 0.02);
      }
    });
  }
}

