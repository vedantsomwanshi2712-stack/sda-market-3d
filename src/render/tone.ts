/** How light becomes colour on screen, for every surface: like a phone camera, with muted greens, soft shadows and highlights that fade to white. */
import * as THREE from 'three';

// Matched by eye and by numbers to footage of the place. It replaces three's empty "custom" curve, so it costs no extra drawing.
const CURVE = `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure * vec3(0.86, 0.83, 0.80);
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722)); color = max(mix(vec3(grey), color, 0.95), 0.0);
  float green = max(color.g - max(color.r, color.b), 0.0); color += green * vec3(0.06, -0.13, 0.0); grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  vec4 v = vec4(color, grey); v = v * (2.4 * v + 0.05) / (v * (2.32 * v + 0.62) + 0.14);
  // Lit signs keep their own hue and burn out towards white, instead of red turning yellow.
  vec3 own = color * v.a / max(grey, 1e-4); float peak = max(own.r, max(own.g, own.b)); if (peak > 1.0) own = mix(own / peak, vec3(1.0), 0.4 - 0.4 / peak);
  return clamp(mix(v.rgb, own, 0.6), 0.0, 1.0); }`, EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

/** Sets the curve. Call before the first picture is drawn. */
export function setTone(renderer: THREE.WebGLRenderer) {
  const c = THREE.ShaderChunk as Record<string, string>; if (c.tonemapping_pars_fragment.includes(EMPTY)) c.tonemapping_pars_fragment = c.tonemapping_pars_fragment.replace(EMPTY, CURVE); else if (!c.tonemapping_pars_fragment.includes(CURVE)) throw new Error('This version of three.js keeps its tone curve somewhere else');
  renderer.toneMapping = THREE.CustomToneMapping;
}
