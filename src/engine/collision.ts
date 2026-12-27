import * as THREE from 'three';

export interface WallBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface WalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Either fixed elevation or linear ramp along x or z */
  y0: number;
  rampAxis?: 'x' | 'z';
  y1?: number;
  label?: string;
}

export interface Interactable {
  id: string;
  position: THREE.Vector3;
  radius: number;
  prompt: string;
  onInteract: () => void;
}

/**
 * Lightweight 1:1 metric collision & multi-floor elevation engine.
 * Supports solid wall boxes, elevated floor slabs, staircases/ramps
 * (inside campus buildings AND the Kakrail Foot Overbridge!), and interactables.
 */
export class CollisionWorld {
  public walls: WallBox[] = [];
  public surfaces: WalkSurface[] = [];
  public interactables: Interactable[] = [];

  addWallBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) {
    this.walls.push({
      minX: cx - sx / 2,
      maxX: cx + sx / 2,
      minY: cy - sy / 2,
      maxY: cy + sy / 2,
      minZ: cz - sz / 2,
      maxZ: cz + sz / 2,
    });
  }

  addWallMinMax(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number) {
    this.walls.push({ minX, maxX, minY, maxY, minZ, maxZ });
  }

  addFloor(minX: number, maxX: number, minZ: number, maxZ: number, y: number, label?: string) {
    this.surfaces.push({ minX, maxX, minZ, maxZ, y0: y, label });
  }

  addRamp(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    axis: 'x' | 'z',
    yStart: number,
    yEnd: number,
    label?: string
  ) {
    this.surfaces.push({
      minX,
      maxX,
      minZ,
      maxZ,
      y0: yStart,
      y1: yEnd,
      rampAxis: axis,
      label,
    });
  }

  addInteractable(item: Interactable) {
    this.interactables.push(item);
  }

  /**
   * Compute highest walkable floor/stair elevation reachable from currentFootY.
   * Allows smooth step-up up to 0.72m (so stairs & steps feel fluid) without snapping onto roofs overhead.
   */
  getGroundHeight(x: number, z: number, currentFootY: number): number {
    let bestY = 0;
    const maxStepUp = currentFootY + 0.85;

    for (let i = 0; i < this.surfaces.length; i++) {
      const s = this.surfaces[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        let sy = s.y0;
        if (s.rampAxis === 'x' && s.y1 !== undefined) {
          const t = THREE.MathUtils.clamp((x - s.minX) / Math.max(0.01, s.maxX - s.minX), 0, 1);
          sy = THREE.MathUtils.lerp(s.y0, s.y1, t);
        } else if (s.rampAxis === 'z' && s.y1 !== undefined) {
          const t = THREE.MathUtils.clamp((z - s.minZ) / Math.max(0.01, s.maxZ - s.minZ), 0, 1);
          sy = THREE.MathUtils.lerp(s.y0, s.y1, t);
        }
        if (sy <= maxStepUp && sy > bestY) {
          bestY = sy;
        }
      }
    }
    return bestY;
  }

  /**
   * Resolve horizontal circle-vs-AABB collisions for player cylinder (radius r, feet at footY, height 1.75m).
   */
  resolveHorizontal(pos: THREE.Vector3, footY: number, radius = 0.36): void {
    const headY = footY + 1.65;
    const footClear = footY + 0.38; // allow small step-ups cleanly

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.walls.length; i++) {
        const w = this.walls[i];
        if (w.maxY <= footClear || w.minY >= headY) continue;

        const closestX = Math.max(w.minX, Math.min(pos.x, w.maxX));
        const closestZ = Math.max(w.minZ, Math.min(pos.z, w.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Inside box: push out along shallowest penetration axis
            const px1 = pos.x - w.minX;
            const px2 = w.maxX - pos.x;
            const pz1 = pos.z - w.minZ;
            const pz2 = w.maxZ - pos.z;
            const m = Math.min(px1, px2, pz1, pz2);
            if (m === px1) pos.x = w.minX - radius;
            else if (m === px2) pos.x = w.maxX + radius;
            else if (m === pz1) pos.z = w.minZ - radius;
            else pos.z = w.maxZ + radius;
          }
        }
      }
    }

    // Clamp to outer Kakrail world radius (~210m)
    pos.x = THREE.MathUtils.clamp(pos.x, -195, 195);
    pos.z = THREE.MathUtils.clamp(pos.z, -185, 185);
  }
}
