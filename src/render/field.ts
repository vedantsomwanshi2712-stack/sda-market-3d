/** Many things made of one surface, drawn in one go. Each has its own levels of detail and is left out when it is too far, out of view or behind a building. */
import * as THREE from 'three';
import { ease } from './ease';
import type { Cover } from './cover';

export interface Level { from: number; geo: THREE.BufferGeometry }
export interface Thing { levels: Level[]; at?: THREE.Matrix4; /** Not drawn from further than this. */ gone?: number; /** Light for the whole thing: 8 bytes, multiplied with the light on its corners. */ light?: Uint8Array; /** What must be hidden for it to be hidden, if that is more than itself. */ box?: THREE.Box3 }
interface Item { id: number; ids: number[]; from: number[]; box: THREE.Box3; gone: number; now: number }

/** Draws one step less detail into the shadow picture, where nobody can tell. */
function castPlainer(mesh: THREE.BatchedMesh, items: Item[]) {
  const cast = mesh.onBeforeShadow, next = (i: Item) => i.ids[Math.min(Math.max(i.now + 1, 2), i.ids.length - 1)];
  mesh.onBeforeShadow = function (...a) { for (const i of items) if (next(i) !== i.ids[i.now]) mesh.setGeometryIdAt(i.id, next(i)); cast.apply(mesh, a); for (const i of items) if (next(i) !== i.ids[i.now]) mesh.setGeometryIdAt(i.id, i.ids[i.now]); };
}

/** Leaves the marked instances out of the picture but not out of the shadows, which can still fall where you see them. */
export function veil(mesh: THREE.BatchedMesh, hidden: () => Iterable<number>) {
  const draw = mesh.onBeforeRender;
  mesh.onBeforeRender = function (...a) { const off: number[] = []; for (const i of hidden()) if (mesh.getVisibleAt(i)) { mesh.setVisibleAt(i, false); off.push(i); } draw.apply(mesh, a); for (const i of off) mesh.setVisibleAt(i, true); };
}

export class Field {
  readonly mesh: THREE.BatchedMesh; private items: Item[] = []; private hidden: number[] = [];

  /** `make` gets the table of light for each thing and returns the surface to draw with. */
  constructor(things: Thing[], make: (light: THREE.DataTexture) => THREE.Material, name: string, private cover: Cover | null) {
    const seen = new Map<THREE.BufferGeometry, number>(); let verts = 0, idx = 0; for (const t of things) for (const { geo } of t.levels) if (!seen.has(geo)) { seen.set(geo, -1); verts += geo.attributes.position.count; idx += geo.index!.count; }
    const table = new THREE.DataTexture(new Uint8Array(things.length * 8).fill(255), 2, things.length); this.mesh = new THREE.BatchedMesh(things.length, verts, idx, make(table)); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    const one = new THREE.Matrix4();
    for (const t of things) {
      const ids = t.levels.map(({ geo }) => { let id = seen.get(geo)!; if (id < 0) { seen.set(geo, id = this.mesh.addGeometry(geo)); } return id; }), id = this.mesh.addInstance(ids[ids.length - 1]), at = t.at ?? one; this.mesh.setMatrixAt(id, at); if (t.light) (table.image.data as Uint8Array).set(t.light, id * 8);
      const box = t.box ?? t.levels[0].geo.boundingBox ?? (t.levels[0].geo.computeBoundingBox(), t.levels[0].geo.boundingBox!); this.items.push({ id, ids, from: t.levels.map((l) => l.from), box: t.box ? box.clone() : box.clone().applyMatrix4(at), gone: t.gone ?? Infinity, now: ids.length - 1 });
    }
    table.needsUpdate = true; for (const g of seen.keys()) g.dispose(); castPlainer(this.mesh, this.items); veil(this.mesh, () => (cover?.off ? [] : this.hidden));
  }
  /** Call when the eye has moved. Detail goes by the nearest point of each thing, so nothing near you is ever simplified. */
  update(eye: THREE.Vector3) {
    this.hidden.length = 0;
    for (const i of this.items) {
      const d = i.box.distanceToPoint(eye), k = d * ease.far; let want = i.from.length - 1; while (want > 0 && k < i.from[want] * (i.now < want ? 1.08 : 1)) want--;
      if (want !== i.now) { this.mesh.setGeometryIdAt(i.id, i.ids[want]); i.now = want; } this.mesh.setVisibleAt(i.id, d < i.gone); if (d < i.gone && this.cover && !this.cover.off && this.cover.hides(i.box)) this.hidden.push(i.id);
    }
  }
}

/** Draws only into the shadow picture. */
export function shadowOnly(mesh: THREE.BatchedMesh) { mesh.castShadow = true; mesh.receiveShadow = false; const cast = mesh.onBeforeShadow; mesh.onBeforeRender = () => { (mesh as unknown as { _multiDrawCount: number })._multiDrawCount = 0; }; mesh.onBeforeShadow = function (...a) { cast.apply(mesh, a); }; }
