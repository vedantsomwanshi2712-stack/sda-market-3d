/** The photographed skies: a dome to look at, and the same sky boiled down to light and reflections. */
import * as THREE from 'three';
import skies from '../assets/sky/skies.json';
import dayUrl from '../assets/sky/day.webp?url';
import eveningUrl from '../assets/sky/evening.webp?url';
import type { Pictures } from './pictures';
import { SKY_POWER, SUN_POWER } from './sun';

export type SkyName = keyof typeof skies;
const URLS: Record<SkyName, string> = { day: dayUrl, evening: eveningUrl };
const FRAG = `varying vec3 d; uniform sampler2D map; uniform float turn; uniform float rows; uniform float range; uniform vec3 gain; uniform vec3 below;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() { vec3 v = normalize(d); float up = acos(clamp(v.y, -1.0, 1.0)) / PI;
    vec2 uv = vec2(fract(atan(v.x, -v.z) / PI2 + turn), 1.0 - min(up, rows - 0.004) / rows);
    vec3 c = pow(textureLod(map, uv, 0.0).rgb, vec3(2.2)) * range * gain;
    #ifdef LIGHT
      if (v.y < 0.0) c = mix(c, below, smoothstep(0.0, 0.05, -v.y));
    #endif
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (h(gl_FragCoord.xy) - 0.5) / 160.0;
  }`;

export class Sky {
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private light: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private scene = new THREE.Scene();
  private maps = new Map<SkyName, THREE.Texture>(); private pmrem: THREE.PMREMGenerator; private target: THREE.WebGLRenderTarget | null = null;

  /** Settles once both skies have arrived. */ readonly ready: Promise<void>;

  constructor(renderer: THREE.WebGLRenderer, pictures: Pictures) {
    this.ready = Promise.all((Object.keys(URLS) as SkyName[]).map((n) => { const t = pictures.load(URLS[n]); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; this.maps.set(n, t); return pictures.when(URLS[n]); })).then(() => undefined);
    const make = (r: number, defines: Record<string, string>) => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: { PI2: '6.283185307', ...defines }, toneMapped: true, uniforms: { map: { value: null }, turn: { value: 0 }, rows: { value: 0.5 }, range: { value: 6 }, gain: { value: new THREE.Vector3(1, 1, 1) }, below: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `#define PI 3.141592653589793\n${FRAG}` }));
    this.dome = make(700, {}); this.dome.frustumCulled = false; this.dome.renderOrder = -1; this.dome.name = 'sky'; this.light = make(50, { LIGHT: '' }); this.scene.add(this.light); this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  /** Light coming back up off sunlit ground, as light on a surface facing down. */ readonly below = new THREE.Vector3();
  /** Turns the photographed sun to where ours is, and works out the light the sky gives. */
  set(name: SkyName, sun: THREE.Vector3, power: number, sunColour: THREE.Color): THREE.Texture {
    const s = skies[name], turn = s.sunU - Math.atan2(sun.x, -sun.z) / (Math.PI * 2), level = SKY_POWER.map((v, i) => (v * power) / (Math.PI * s.mean[i]));
    for (const m of [this.dome.material, this.light.material]) { const u = m.uniforms; u.map.value = this.maps.get(name); u.turn.value = turn; u.rows.value = s.rows; u.range.value = s.range; }
    // The sky you look at keeps more of its own blue than the light it gives.
    const dusk = name === 'evening'; this.light.material.uniforms.gain.value.set(level[0] * (dusk ? 1.2 : 1), level[1] * (dusk ? 0.98 : 1), level[2] * (dusk ? 0.74 : 1)); this.dome.material.uniforms.gain.value.set(level[0] * (dusk ? 1.22 : 1.02), level[1] * (dusk ? 0.98 : 1.07), level[2] * (dusk ? 0.78 : 1.16));
    const flat = Math.max(0.1, sun.y) * SUN_POWER * 0.75; this.light.material.uniforms.below.value.set((0.24 * (sunColour.r * flat + SKY_POWER[0] * power)) / Math.PI, (0.21 * (sunColour.g * flat + SKY_POWER[1] * power)) / Math.PI, (0.17 * (sunColour.b * flat + SKY_POWER[2] * power)) / Math.PI);
    this.below.copy(this.light.material.uniforms.below.value).multiplyScalar(Math.PI); this.target?.dispose(); this.target = this.pmrem.fromScene(this.scene, 0, 0.1, 100); return this.target.texture;
  }
}
