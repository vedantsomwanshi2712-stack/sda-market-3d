import { FOV } from '../core/config';
import { clamp } from '../core/geom';

export interface Settings { fov: number; look: number; bob: boolean; third: boolean; footsteps: number; surroundings: number; music: number; muted: boolean; map: boolean }
const DEFAULTS: Settings = { fov: FOV.default, look: 1, bob: true, third: false, footsteps: 0.8, surroundings: 0.8, music: 0.6, muted: false, map: true };
const KEY = 'sda-world';

export function loadSettings(): Settings {
  let saved: Partial<Settings> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* private window: use the defaults */ }
  const s = { ...DEFAULTS, ...saved };
  s.fov = clamp(s.fov, FOV.min, FOV.max);
  return s;
}
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* not critical */ } }
