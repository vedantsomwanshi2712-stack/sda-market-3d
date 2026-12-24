/** Market axes (metres along the rows, u east and v north) to the map. */
export const uv = (u: number, v: number): [number, number] => { const t = (15.2 * Math.PI) / 180; return [u * Math.cos(t) + v * Math.sin(t), u * Math.sin(t) - v * Math.cos(t)]; };
