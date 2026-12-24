/** Surfaces: photo textures, and the shared shader additions for worked-out light, grime, leaves and the underpass. */
import * as THREE from 'three';
import { TOP } from '../market/light';
import { rng } from '../core/geom';
import { soft } from '../core/power';
import { Pictures } from './pictures';
import { openVault } from './vault';

const urls = import.meta.glob<string>('../assets/tex/*.webp', { eager: true, query: '?url', import: 'default' });
export const MAX = 12;

/** A block of random dots, 64 each way. The shaders read soft noise from it in one look-up instead of working it out from scratch at every dot of the screen. */
function grain(): THREE.Data3DTexture {
  const n = 64, r = rng(11), t = new THREE.Data3DTexture(Uint8Array.from({ length: n ** 3 }, () => r() * 256), n, n, n);
  t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export interface Extra {
  /** Light comes from the bake (attributes lightA and lightB) instead of the open sky. */ baked?: boolean;
  /** A table of light for each thing in a Field, multiplied with the baked light. */ item?: THREE.Texture;
  /** Has a grime attribute. */ grime?: boolean;
  /** Old paint comes off in flakes where it is dirtiest. */ peel?: boolean;
  /** Cool tints take the colour out of the photo first, for painted brick. */ pale?: boolean;
  /** Sunlight glows through from behind. */ leaf?: number;
  /** Someone who can walk into a room: daylight fades to lamplight on them. */ guest?: boolean;
  /** How much Delhi dust settles on faces that point up, 0 to 1. Things with grime get some anyway. */ dust?: number;
  /** Slow changes in tone across the world, which hide the repeat of a photo. */ vary?: number;
}

export class Materials {
  readonly manager = new THREE.LoadingManager(); readonly pictures = new Pictures(this.manager); private cache = new Map<string, THREE.Texture>();
  constructor(private uniforms: Record<string, THREE.IUniform>, private aniso: number) {
    const m = this.manager; m.onStart = () => { this.busy = true; }; m.onLoad = () => { this.busy = false; for (const w of this.waiting.splice(0)) w.done(); };
    m.onError = (u) => { const e = new Error(`A surface picture could not be loaded: ${u.startsWith('data:') ? 'built in' : u.split('/').pop()}`); console.error(e.message); this.wrong ??= e; for (const w of this.waiting.splice(0)) w.fail(e); };
    uniforms.sdaGrain = { value: grain() }; const v = openVault(); uniforms.sdaBelow ??= { value: new THREE.Vector3(0.5, 0.45, 0.4) };
    uniforms.sdaVault ??= { value: v.map }; uniforms.sdaLow ??= { value: v.low }; uniforms.sdaSize ??= { value: v.size };
  }

  private busy = false; private wrong: Error | null = null; private waiting: { done: () => void; fail: (e: Error) => void }[] = [];
  /** Settles once no file is on its way. Ask after everything has been requested: the loader also falls quiet for a moment in between. */
  idle(): Promise<void> { return new Promise((done, fail) => { if (this.wrong) fail(this.wrong); else if (this.busy) this.waiting.push({ done, fail }); else done(); }); }

  /** One picture of a texture set: diff (colour), nor (relief), arm (shade, roughness) or mask (where something shows). `metres` is how much one copy covers. */
  photo(name: string, kind: 'diff' | 'nor' | 'arm' | 'mask', metres: number): THREE.Texture {
    const key = `${name}-${kind}-${metres}`; let t = this.cache.get(key); if (t) return t;
    const url = urls[`../assets/tex/${name}-${kind}.webp`]; if (!url) throw new Error(`No texture called ${name}-${kind}`);
    t = this.pictures.load(url, `${name}-${kind}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / metres); t.anisotropy = this.aniso; if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace;
    this.cache.set(key, t); return t;
  }

  /** The maps of a whole texture set, ready to spread into a material. */
  set(name: string, metres: number, bump = 1, rough = 1): THREE.MeshStandardMaterialParameters {
    if (soft) return { map: this.photo(name, 'diff', metres), roughness: rough };
    return { map: this.photo(name, 'diff', metres), normalMap: this.photo(name, 'nor', metres), normalScale: new THREE.Vector2(bump, bump), roughnessMap: this.photo(name, 'arm', metres), aoMap: this.photo(name, 'arm', metres), roughness: rough };
  }

  make(o: THREE.MeshStandardMaterialParameters, x: Extra = {}): THREE.MeshStandardMaterial {
    if (soft) o = { ...o, normalMap: null, roughnessMap: null, aoMap: null, ...(o.metalnessMap ? { metalnessMap: null, metalness: 0 } : {}) };
    const m = new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...o });
    const dust = x.dust ?? (x.grime ? 0.35 : 0), flags = `${x.guest ? '#define SDA_GUEST\n' : ''}${x.item ? '#define SDA_ITEM\n' : ''}${x.baked ? '#define SDA_BAKED\n' : ''}${x.grime ? '#define SDA_GRIME\n' : ''}${x.peel ? '#define SDA_PEEL\n' : ''}${x.leaf ? `#define SDA_LEAF ${x.leaf.toFixed(2)}\n` : ''}${x.pale ? '#define SDA_PALE\n' : ''}${dust ? `#define SDA_DUST ${dust.toFixed(2)}\n` : ''}${x.vary ? `#define SDA_VARY ${x.vary.toFixed(3)}\n` : ''}`;
    m.customProgramCacheKey = () => flags;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms); if (x.item) s.uniforms.sdaItem = { value: x.item }; if (x.grime) s.uniforms.sdaStain = { value: this.photo('weather', 'mask', 1) };
      s.vertexShader = s.vertexShader.replace('#include <common>', `${flags}#include <common>
        varying vec3 vSda;
        #ifdef SDA_BAKED
          attribute vec4 lightA; attribute vec4 lightB; varying vec4 vLightA; varying vec4 vLightB; uniform mediump sampler3D sdaVault; uniform vec3 sdaLow; uniform vec3 sdaSize;
        #endif
        #ifdef SDA_ITEM
          uniform sampler2D sdaItem;
        #endif
        #ifdef SDA_GRIME
          attribute float grime; varying float vGrime;
        #endif`).replace('#include <project_vertex>', `#include <project_vertex>
        vec4 sdaP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          sdaP = instanceMatrix * sdaP;
        #endif
        #ifdef USE_BATCHING
          sdaP = batchingMatrix * sdaP;
        #endif
        vSda = (modelMatrix * sdaP).xyz;
        #ifdef SDA_BAKED
          vLightA = lightA; vLightB = lightB;
          #if defined(SDA_ITEM) && defined(USE_BATCHING)
            int sdaId = int(getIndirectIndex(gl_DrawID)); vLightA *= texelFetch(sdaItem, ivec2(0, sdaId), 0); vLightB *= texelFetch(sdaItem, ivec2(1, sdaId), 0);
          #endif
          // Trees take some of the open sky. Corners stand close together here, so once a corner is enough.
          vLightA.a *= mix(0.4, 1.0, texture(sdaVault, ((vSda - sdaLow) / sdaSize).xzy).g);
        #endif
        #ifdef SDA_GRIME
          vGrime = grime;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `${flags}#include <common>
        varying vec3 vSda; uniform vec3 sdaLamp[${MAX}]; uniform vec4 sdaOpen[${MAX}]; uniform vec2 sdaDir[${MAX}]; uniform vec3 sdaSky; uniform vec3 sdaBounce; uniform float sdaLamps; uniform float sdaIndoor; uniform mediump sampler3D sdaGrain; uniform mediump sampler3D sdaVault; uniform vec3 sdaLow; uniform vec3 sdaSize; uniform vec3 sdaBelow;
        #ifdef SDA_BAKED
          varying vec4 vLightA; varying vec4 vLightB;
        #endif
        #ifdef SDA_GRIME
          varying float vGrime; uniform sampler2D sdaStain;
        #endif
        float sdaHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float sdaNoise(vec3 p) { vec3 i = floor(p), f = fract(p); return texture(sdaGrain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 64.0).r; }`)
        .replace('#include <color_fragment>', `
        #ifdef SDA_PALE
          if (vColor.g > vColor.r * 1.02) diffuseColor.rgb = vec3(mix(0.3, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.6));
        #endif
        #include <color_fragment>
        #if defined(SDA_VARY) && !defined(SDA_GRIME)
          diffuseColor.rgb *= 1.0 + SDA_VARY * (sdaNoise(vSda * 0.37) * 1.1 + sdaNoise(vSda * 1.7) * 0.9 - 1.0);
        #endif
        #ifdef SDA_GRIME
          // One look-up in the weathering picture (tools/assets/weather.py). The market's walls stand at 15.2 degrees, so along + across runs level along any of them.
          float sdaAlong = vSda.x * 0.965 + vSda.z * 0.2622, sdaAcross = vSda.z * 0.965 - vSda.x * 0.2622, sdaFlat = step(0.7, abs(dot(normalize(vNormal), viewMatrix[1].xyz)));
          vec3 sdaWear = texture2D(sdaStain, mix(vec2(sdaAlong + sdaAcross, vSda.y), vec2(sdaAlong, sdaAcross), sdaFlat) / 6.0).rgb; float sdaMuck = mix(sdaWear.r, sdaWear.b, sdaFlat);
          #ifdef SDA_VARY
            diffuseColor.rgb *= 1.0 + SDA_VARY * (sdaWear.b * 2.0 - 1.0);
          #endif
          float sdaRain = smoothstep(1.02 - vGrime * 0.62, 1.32 - vGrime * 0.5, sdaMuck + 0.12 * (sdaWear.g - 0.5));
          diffuseColor.rgb *= 1.0 - vGrime * vec3(0.17, 0.175, 0.185) * (0.35 + sdaWear.b);
          #ifdef SDA_PEEL
            float sdaBare = smoothstep(0.0, 0.03, sdaWear.g * 0.75 + sdaWear.b * 0.25 - 1.0 + max(0.0, vGrime - 0.16) * 0.42);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.34, 0.30) * (0.75 + 0.4 * sdaWear.r), sdaBare);
          #endif
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.27, 0.26, 0.24), sdaRain * 0.85);
        #endif`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 sdaN = inverseTransformDirection(normal, viewMatrix);
        // How much sky this spot sees.
        #ifndef SDA_BAKED
          float sdaV = mix(1.0, texture(sdaVault, ((vSda + sdaN * 0.7 - sdaLow) / sdaSize).xzy).r, step(-0.3, vSda.y));
        #endif
        #ifdef SDA_DUST
        if (sdaN.y > 0.35) { float open = 1.0;
          #ifdef SDA_BAKED
            open = smoothstep(0.1, 0.45, vLightA.a);
          #endif
          float d = SDA_DUST * open * smoothstep(0.35, 0.95, sdaN.y) * (0.45 + 0.9 * sdaNoise(vSda * 2.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.285, 0.225), clamp(d, 0.0, 0.85)); roughnessFactor = mix(roughnessFactor, 0.95, clamp(d * 1.3, 0.0, 1.0)); }
        #endif`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef SDA_BAKED
          vec3 sdaGlow = vLightA.rgb * vLightA.rgb * sdaBounce * ${TOP.toFixed(1)} + vLightB.rgb * vLightB.rgb * (sdaLamps * ${TOP.toFixed(1)});
          irradiance = sdaSky * vLightA.a + sdaGlow;
          float sdaSee = clamp(vLightA.a * 1.7, 0.0, 1.0); radiance = radiance * sdaSee + sdaGlow * RECIPROCAL_PI * (1.0 - sdaSee);
        #else
          // Open sky from above, sunlit ground from below, and what little finds its way in under a roof or a crown.
          irradiance = sdaSky * (sdaV * (0.55 + 0.45 * sdaN.y) + 0.07) + sdaBelow * (0.5 - 0.5 * sdaN.y) * mix(0.3, 1.0, sdaV); radiance *= mix(0.2, 1.0, sdaV);
          if (vSda.y < -0.3) {
            float sky = 0.0; vec3 tube = vec3(0.0), wn = sdaN;
            for (int i = 0; i < ${MAX}; i++) {
              vec2 r = vSda.xz - sdaOpen[i].xy; vec2 q = vec2(abs(dot(r, sdaDir[i])), abs(dot(r, vec2(-sdaDir[i].y, sdaDir[i].x)))) - sdaOpen[i].zw;
              sky = max(sky, exp(-0.32 * length(max(q, 0.0))) * mix(1.0, 0.42, clamp(-vSda.y / 3.9, 0.0, 1.0)));
              vec3 l = sdaLamp[i] - vSda; float d2 = dot(l, l);
              tube += vec3(0.80, 0.95, 1.0) * (0.25 + 0.75 * max(dot(wn, l) / sqrt(d2 + 0.01), 0.0)) * 5.2 / (1.6 + d2);
            }
            irradiance = irradiance * (0.05 + 0.95 * sky) + tube; radiance = radiance * sky * 0.6 + tube * 0.12;
          }
        #endif
        #ifdef SDA_GUEST
          irradiance = mix(irradiance, vec3(1.25, 0.98, 0.7) * (0.75 + 0.45 * inverseTransformDirection(normal, viewMatrix).y), sdaIndoor); radiance *= 1.0 - 0.85 * sdaIndoor;
        #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        #ifdef SDA_GUEST
          reflectedLight.directDiffuse *= 1.0 - sdaIndoor; reflectedLight.directSpecular *= 1.0 - sdaIndoor;
        #endif
        #if defined(SDA_LEAF) && NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += directLight.color * max(dot(-geometryNormal, directLight.direction), 0.0) * material.diffuseColor * vec3(1.05, 1.12, 0.55) * RECIPROCAL_PI * SDA_LEAF;
        #endif`);
    };
    return m;
  }
}
