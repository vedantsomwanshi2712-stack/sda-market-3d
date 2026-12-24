/** Chooses how detailed each person or vehicle is. Shadows use one step less detail than the picture, which nobody can see and which costs far less. */
import type * as THREE from 'three';

export class Shapes {
  private seen: number[] = []; private cast: number[] = [];

  attach(mesh: THREE.BatchedMesh) {
    const before = mesh.onBeforeShadow, after = mesh.onAfterShadow;
    const swap = (ids: number[]) => { for (let i = 0; i < ids.length; i++) if (ids[i] !== undefined && this.seen[i] !== this.cast[i]) mesh.setGeometryIdAt(i, ids[i]); };
    mesh.onBeforeShadow = function (...a) { swap(cast); before.apply(mesh, a); };
    mesh.onAfterShadow = function (...a) { after.apply(mesh, a); swap(seen); };
    const { seen, cast } = this;
    this.put = (i, id) => mesh.setGeometryIdAt(i, id);
  }

  private put: (i: number, id: number) => void = () => {};

  /** `levels` runs from most to least detailed. */
  set(i: number, levels: number[], level: number) {
    this.seen[i] = levels[level]; this.cast[i] = levels[Math.min(level + 1, levels.length - 1)]; this.put(i, this.seen[i]);
  }
}
