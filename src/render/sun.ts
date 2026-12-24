/** Where the sun stands and how strong the light is. Shared by the picture and the light bake. */
import { Vector3 } from 'three';
import { clamp } from '../core/geom';

/** Hours run from 6.2 to 18.2. x is east, z is south. */
export function sunDirection(hour: number): Vector3 {
  const t = ((clamp(hour, 6.2, 18.2) - 6) / 12) * Math.PI, d = new Vector3(Math.cos(t), Math.sin(t) * 0.8, Math.sin(t) * 0.6).normalize(); d.y = Math.max(d.y, 0.06); return d;
}
/** Full sunlight on a surface facing it, and light from the whole open sky on flat ground, red green blue. */
export const SUN_POWER = 3.4;
export const SKY_POWER: [number, number, number] = [2.7, 2.8, 3.0];
/** How long the camera looks. Set so shaded shopfronts read as bright as they do in the real market. */
export const EXPOSURE = 1.4;
