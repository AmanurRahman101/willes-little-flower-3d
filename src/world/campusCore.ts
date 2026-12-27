import * as THREE from 'three';
import osmData from '../data/osmCampus.json';
import { CollisionWorld } from '../engine/collision';
import { createSignTexture, drawWillesCrest } from '../engine/textures';
import { AnimatedFan, buildWalkableClassroom, SeatSpot } from './classrooms';
import { CampusMaterials } from './materials';

export interface CampusBuildArtifacts {
  fans: AnimatedFan[];
  seats: SeatSpot[];
  teacherSpots: { pos: THREE.Vector3; rotY: number; roomNo: string }[];
  studentSeatTransforms: { pos: THREE.Vector3; rotY: number }[];
  flagMesh: THREE.Mesh;
  fountainOrigin: THREE.Vector3;
}

export interface CampusCallbacks {
  onSitSeat: (seat: SeatSpot) => void;
  onShowInfo: (title: string, html: string) => void;
  onRingBell: () => void;
}

/**
 * Helper: create a realistic lush tropical Dhaka tree (banyan / mango / krishnachura / ashok).
 */
export function createTropicalTree(
  mats: CampusMaterials,
  height = 8.5,
  canopyRadius = 3.8,
  withBlossoms = false
): THREE.Group {
  const tree = new THREE.Group();

  const trunkH = height * 0.46;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(canopyRadius * 0.075, canopyRadius * 0.13, trunkH, 8),
    mats.treeBark
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Branching organic crown clusters
  const crownGeo = new THREE.IcosahedronGeometry(1, 2);
  const offsets: [number, number, number, number, boolean][] = [
    [0, trunkH + canopyRadius * 0.55, 0, canopyRadius * 0.85, false],
    [-canopyRadius * 0.52, trunkH + canopyRadius * 0.34, canopyRadius * 0.32, canopyRadius * 0.62, true],
    [canopyRadius * 0.5, trunkH + canopyRadius * 0.38, -canopyRadius * 0.28, canopyRadius * 0.65, false],
    [canopyRadius * 0.24, trunkH + canopyRadius * 0.46, canopyRadius * 0.48, canopyRadius * 0.56, true],
    [-canopyRadius * 0.32, trunkH + canopyRadius * 0.42, -canopyRadius * 0.44, canopyRadius * 0.58, false],
    [0, trunkH + canopyRadius * 0.92, 0.08, canopyRadius * 0.58, true],
    [-canopyRadius * 0.45, trunkH + canopyRadius * 0.68, -canopyRadius * 0.12, canopyRadius * 0.45, true],
    [canopyRadius * 0.38, trunkH + canopyRadius * 0.7, 0.24, canopyRadius * 0.46, false],
  ];

  const blossomMat = withBlossoms
    ? new THREE.MeshStandardMaterial({ color: 0xd94326, roughness: 0.82 }) // Krishnachura flame-of-the-forest!
    : null;

  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy, oz, r, bright] = offsets[i];
    const m =
      withBlossoms && i % 2 === 1 && blossomMat
        ? blossomMat
        : bright
          ? mats.foliageBright
          : mats.foliageDark;
    const blob = new THREE.Mesh(crownGeo, m);
    blob.position.set(ox, oy, oz);
    blob.scale.set(r, r * 0.72, r);
    blob.castShadow = true;
    blob.receiveShadow = true;
    tree.add(blob);
  }

  return tree;
}

/**
 * Helper: circular Willes crest badge mesh (used on Office Building & Gate).
 */
function createCrestMedallion(radius: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  drawWillesCrest(ctx, 128, 128, 120);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.CircleGeometry(radius, 28),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, side: THREE.DoubleSide })
  );
}

/**
 * Helper: clone a facade material with exact 1:1 UV repeat matching real metric dimensions.
 */
function tiledMat(
  baseMat: THREE.MeshStandardMaterial,
  repeatX: number,
  repeatY: number
): THREE.MeshStandardMaterial {
  const m = baseMat.clone();
  if (m.map) {
    m.map = m.map.clone();
    m.map.repeat.set(Math.max(1, Math.round(repeatX)), Math.max(1, Math.round(repeatY)));
    m.map.needsUpdate = true;
  }
  if (m.bumpMap) {
    m.bumpMap = m.bumpMap.clone();
    m.bumpMap.repeat.set(Math.max(1, Math.round(repeatX)), Math.max(1, Math.round(repeatY)));
    m.bumpMap.needsUpdate = true;
  }
  return m;
}

/**
 * Builds the ENTIRE 1:1 scale Willes Little Flower School & College Campus
 * anchored directly to OpenStreetMap metric footprints & verified against
 * all 8 Wikimedia Commons reference photographs of 85 Kakrail, Dhaka!
 */
export function buildWillesCampusCore(
  scene: THREE.Scene,
  mats: CampusMaterials,
  collision: CollisionWorld,
  cb: CampusCallbacks
): CampusBuildArtifacts {
  const campus = new THREE.Group();
  campus.name = 'WillesLittleFlowerCampus';
  scene.add(campus);

  const fans: AnimatedFan[] = [];
  const seats: SeatSpot[] = [];
  const teacherSpots: { pos: THREE.Vector3; rotY: number; roomNo: string }[] = [];
  const studentSeatTransforms: { pos: THREE.Vector3; rotY: number }[] = [];

  const mergeRoom = (res: ReturnType<typeof buildWalkableClassroom>) => {
    fans.push(...res.fans);
    seats.push(...res.seats);
    teacherSpots.push(...res.teacherSpots);
    studentSeatTransforms.push(...res.studentSeatTransforms);
  };

  // =========================================================================
  // 1. EXACT 1:1 OSM CAMPUS GROUND & FRONT COURTYARD / PLAYGROUND
  // =========================================================================
  const boundaryPts = (osmData.core['447737249']?.pts ?? []) as [number, number][];
  if (boundaryPts.length >= 3) {
    const shape = new THREE.Shape();
    boundaryPts.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const groundGeo = new THREE.ShapeGeometry(shape);
    groundGeo.rotateX(-Math.PI / 2);
    // Scale UVs into meters for clean concrete tiling
    const uv = groundGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 72, uv.getY(i) / 72);
    }
    const campusPad = new THREE.Mesh(groundGeo, mats.courtyardConcrete);
    campusPad.position.y = 0.02;
    campusPad.receiveShadow = true;
    campus.add(campusPad);
  }

  // Painted white court lines on the main courtyard (basketball / badminton / assembly!)
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xebeae3, roughness: 0.9 });
  const addCourtLine = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.032, z);
    m.receiveShadow = true;
    campus.add(m);
  };
  // Central court rectangle (-18 to +4, z = -4 to +24)
  addCourtLine(-7, -4, 20, 0.14);
  addCourtLine(-7, 24, 20, 0.14);
  addCourtLine(-17, 10, 0.14, 28);
  addCourtLine(3, 10, 0.14, 28);
  addCourtLine(-7, 10, 20, 0.12);
  // Center circle ring
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.55, 36), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-7, 0.033, 10);
  campus.add(centerCircle);

  // =========================================================================
  // 2. ICONIC MAIN GATE ON KAKRAIL ROAD (matches ref_1 & ref_6!)
  //    Located at south frontage z = +42.2, x = -19.5 to -7.0
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-13.2, 0, 42.2);
  campus.add(gateGroup);

  // Twin chunky stacked-stone gate pillars (left & right)
  const pillarGeo = new THREE.BoxGeometry(1.75, 5.7, 1.55);
  const leftPillar = new THREE.Mesh(pillarGeo, mats.gateStone);
  leftPillar.position.set(-5.3, 2.85, 0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  gateGroup.add(leftPillar);
  collision.addWallBox(-13.2 - 5.3, 2.85, 42.2, 1.85, 5.7, 1.65);

  const rightPillar = new THREE.Mesh(pillarGeo, mats.gateStone);
  rightPillar.position.set(5.3, 2.85, 0);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;
  gateGroup.add(rightPillar);
  collision.addWallBox(-13.2 + 5.3, 2.85, 42.2, 1.85, 5.7, 1.65);

  // Main overhead structural slab + coffered underside ribs
  const canopyBase = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.55, 3.6), mats.gateCanopy);
  canopyBase.position.set(0, 5.75, 0);
  canopyBase.castShadow = true;
  gateGroup.add(canopyBase);

  // Ribbed coffered ceiling beams underneath gate arch (visible in ref_1 & ref_6!)
  for (let i = -5; i <= 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 3.2), mats.whiteMarble);
    rib.position.set(i * 0.92, 5.42, 0);
    gateGroup.add(rib);
  }

  // Signature SWOOPING CURVED TERRACOTTA ARCH CANOPY with CIRCULAR CUTOUT HOLE!
  const archShape = new THREE.Shape();
  archShape.moveTo(-7.2, 0);
  archShape.bezierCurveTo(-4.8, 2.15, -1.5, 2.55, 1.8, 1.85);
  archShape.bezierCurveTo(4.2, 1.35, 6.2, 2.05, 8.8, 2.25);
  archShape.lineTo(8.8, 1.35);
  archShape.bezierCurveTo(5.8, 1.0, 3.2, 0.55, 0, 0.65);
  archShape.bezierCurveTo(-3.2, 0.72, -5.4, 0.35, -7.2, -0.45);
  archShape.closePath();
  // Circular signature cutout hole in the center-left of the arch!
  const hole = new THREE.Path();
  hole.absellipse(-0.9, 1.48, 0.85, 0.52, 0, Math.PI * 2, false, 0);
  archShape.holes.push(hole);

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 2.8,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  archGeo.translate(0, 0, -1.4);
  const archMesh = new THREE.Mesh(archGeo, mats.gateCanopy);
  archMesh.position.set(0, 5.7, 0.15);
  archMesh.castShadow = true;
  gateGroup.add(archMesh);

  // Crisp White Fascia with Bold 3D Crimson "WILLES LITTLE FLOWER SCHOOL & COLLEGE" Sign (front facing Kakrail Rd + clean inner plate)
  const gateSignFront = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.18, 0.18), mats.gateSign);
  gateSignFront.position.set(0, 5.9, 1.72);
  gateGroup.add(gateSignFront);

  const gateSignBack = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.18, 0.18), mats.gateSign);
  gateSignBack.position.set(0, 5.9, -1.72);
  gateSignBack.rotation.y = Math.PI;
  gateGroup.add(gateSignBack);

  // Heavy Yellow & White Horizontal-Striped Sliding Iron Gates (slid open in center so player walks right in!)
  const leftGateLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.85, 0.12), mats.gateSliding);
  leftGateLeaf.position.set(-3.25, 1.45, 0.1);
  leftGateLeaf.castShadow = true;
  gateGroup.add(leftGateLeaf);
  collision.addWallBox(-13.2 - 3.25, 1.45, 42.3, 2.4, 2.9, 0.25);

  const rightGateLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.85, 0.12), mats.gateSliding);
  rightGateLeaf.position.set(3.25, 1.45, 0.1);
  rightGateLeaf.castShadow = true;
  gateGroup.add(rightGateLeaf);
  collision.addWallBox(-13.2 + 3.25, 1.45, 42.3, 2.4, 2.9, 0.25);

  // Top iron security spikes on gate leaves
  for (const gx of [-3.25, 3.25]) {
    for (let s = -1.0; s <= 1.05; s += 0.22) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 4), mats.darkSteel);
      spike.position.set(gx + s, 2.98, 0.1);
      gateGroup.add(spike);
    }
  }

  // Right-side Cream Curved Wing Wall with Circular Porthole Cutouts (exact match to ref_1 & ref_6!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0, 5.2);
  wingShape.lineTo(5.6, 6.1);
  wingShape.lineTo(5.6, 0);
  wingShape.closePath();
  for (const [hx, hy, hr] of [
    [1.7, 3.9, 0.42],
    [3.1, 4.1, 0.46],
    [4.5, 4.3, 0.42],
    [2.4, 2.8, 0.36],
    [3.8, 3.0, 0.38],
  ]) {
    const ch = new THREE.Path();
    ch.absarc(hx, hy, hr, 0, Math.PI * 2, false);
    wingShape.holes.push(ch);
  }
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.45, bevelEnabled: false });
  const wingMesh = new THREE.Mesh(wingGeo, mats.gateWingCream);
  wingMesh.position.set(6.15, 0, -0.2);
  wingMesh.castShadow = true;
  gateGroup.add(wingMesh);
  collision.addWallBox(-13.2 + 8.95, 2.5, 42.2, 5.6, 5.0, 0.6);

  // Iconic Dhaka Coaching Banner perched above the right wing wall (ref_1 & ref_6!)
  const coachingSign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.12), mats.coachingBanner);
  coachingSign.position.set(8.6, 6.85, 0.25);
  gateGroup.add(coachingSign);

  // Pedestrian side iron gate panel & Security Guard Post inside the gate
  const pedGate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 0.12), mats.gateSliding);
  pedGate.position.set(7.6, 1.38, 0.32);
  gateGroup.add(pedGate);

  const guardBooth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.7, 2.2), mats.gateWingCream);
  guardBooth.position.set(-5.8, 1.35, 39.2);
  guardBooth.castShadow = true;
  campus.add(guardBooth);
  collision.addWallBox(-5.8, 1.35, 39.2, 2.6, 2.7, 2.2);

  // South frontage boundary walls completing the Kakrail Road edge
  const addBoundaryWall = (x1: number, z1: number, x2: number, z2: number, h = 2.6) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, len), mats.gateWingCream);
    wall.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
    wall.rotation.y = angle;
    wall.castShadow = true;
    wall.receiveShadow = true;
    campus.add(wall);
    // Coping cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, len), mats.newTowerRed);
    cap.position.set((x1 + x2) / 2, h + 0.07, (z1 + z2) / 2);
    cap.rotation.y = angle;
    campus.add(cap);
    collision.addWallBox(
      (x1 + x2) / 2,
      h / 2,
      (z1 + z2) / 2,
      Math.abs(dx) + 0.45,
      h,
      Math.abs(dz) + 0.45
    );
  };
  addBoundaryWall(-36.5, 42.2, -19.5, 42.2, 2.65);
  addBoundaryWall(-1.4, 42.2, 12.6, 35.5, 2.65);
  // Retail/Stationery Kiosks next to the gate (OSM way 1119108581)
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.2, 4.8), mats.newTowerGrey);
  kiosk.position.set(-0.9, 1.6, 38.4);
  kiosk.castShadow = true;
  campus.add(kiosk);
  collision.addWallBox(-0.9, 1.6, 38.4, 9.6, 3.2, 4.8);
  const kioskSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.8, 0.12),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('WILLES STATIONERY & BOOKS', 'Uniforms • Khata • ID Cards • Photocopy', '#1e4273', '#ffffff', '#f5c542'),
      roughness: 0.45,
    })
  );
  kioskSign.position.set(-0.9, 2.85, 40.86);
  campus.add(kioskSign);

  // =========================================================================
  // 3. BUILDING 1 — ICONIC 12-STORY NEW ACADEMIC TOWER (OSM way 1097177328)
  //    Exact 1:1 footprint: x = -33.6 to -21.8 (11.8m), z = +11.6 to +41.1 (29.5m)
  //    12 stories × 3.4m = 40.8m tall! Matches ref_0, ref_1, ref_4, ref_6!
  // =========================================================================
  const t1MinX = -33.6;
  const t1MaxX = -21.8;
  const t1MinZ = 11.6;
  const t1MaxZ = 41.1;
  const t1W = t1MaxX - t1MinX; // 11.8m
  const t1D = t1MaxZ - t1MinZ; // 29.5m
  const t1CX = (t1MinX + t1MaxX) / 2; // -27.7
  const t1CZ = (t1MinZ + t1MaxZ) / 2; // +26.35
  const floorH = 3.4;
  const t1TotalH = 12 * floorH; // 40.8m

  // Walkable Ground Floor (0.0m) + 2nd Floor (3.4m) Open East Corridor (`x = -25.0 to -21.8`)
  for (let fl = 0; fl < 2; fl++) {
    const fy = fl * floorH;
    const corrSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, t1D), mats.terrazzo);
    corrSlab.position.set(t1MaxX - 1.6, fy - 0.11, t1CZ);
    corrSlab.receiveShadow = true;
    campus.add(corrSlab);
    collision.addFloor(t1MaxX - 3.3, t1MaxX + 0.3, t1MinZ, t1MaxZ, fy, `New Tower Floor ${fl + 1}`);

    // Crimson columns along open courtyard corridor
    for (let z = t1MinZ + 0.4; z <= t1MaxZ - 0.3; z += 4.8) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, floorH, 0.45), mats.newTowerRed);
      col.position.set(t1MaxX - 0.24, fy + floorH / 2, z);
      col.castShadow = true;
      campus.add(col);
    }

    // Balcony safety railing on 2nd floor overlooking courtyard
    if (fl > 0) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, t1D), mats.newTowerGrey);
      rail.position.set(t1MaxX - 0.12, fy + 0.54, t1CZ);
      campus.add(rail);
      const redCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, t1D), mats.newTowerRed);
      redCap.position.set(t1MaxX - 0.12, fy + 1.1, t1CZ);
      campus.add(redCap);
      collision.addWallBox(t1MaxX - 0.1, fy + 0.6, t1CZ, 0.22, 1.2, t1D);
    }

    // Two fully walkable furnished classrooms per floor!
    mergeRoom(
      buildWalkableClassroom(
        campus,
        mats,
        collision,
        {
          roomNo: fl === 0 ? '101' : '201',
          title: fl === 0 ? 'Class X Physics' : 'O-Level Math',
          cx: t1MinX + 4.25,
          cz: t1MinZ + 6.4,
          floorY: fy,
          width: 8.5,
          depth: 9.2,
          height: floorH,
          doorSide: 'east',
          boardVariant: fl === 0 ? 0 : 2,
          occupied: true,
        },
        cb.onSitSeat
      )
    );

    mergeRoom(
      buildWalkableClassroom(
        campus,
        mats,
        collision,
        {
          roomNo: fl === 0 ? '102' : '202',
          title: fl === 0 ? 'Bangla Literature' : 'Chemistry Lab',
          cx: t1MinX + 4.25,
          cz: t1MinZ + 16.4,
          floorY: fy,
          width: 8.5,
          depth: 9.2,
          height: floorH,
          doorSide: 'east',
          boardVariant: fl === 0 ? 1 : 3,
          isLab: fl === 1,
          occupied: fl === 0,
        },
        cb.onSitSeat
      )
    );
  }

  // Interior Staircase inside South end of New Tower (`z = 33.8 to 40.6`, smooth ramp from 0m to 3.4m!)
  const stairX = t1MinX + 4.5;
  const stairSteps = 18;
  for (let s = 0; s < stairSteps; s++) {
    const frac = (s + 0.5) / stairSteps;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.38), mats.terrazzo);
    step.position.set(stairX, frac * floorH - 0.1, 34.0 + frac * 6.0);
    step.castShadow = true;
    step.receiveShadow = true;
    campus.add(step);
  }
  collision.addRamp(stairX - 1.4, stairX + 1.4, 33.8, 40.2, 'z', 0, floorH, 'New Tower Stairs');
  collision.addFloor(t1MinX + 1.5, t1MaxX, 39.6, t1MaxZ, floorH, 'New Tower 2F Landing');

  // Stairwell enclosure wall on south & west of ground/2F
  const t1SouthLow = new THREE.Mesh(
    new THREE.BoxGeometry(t1W, floorH * 2, 0.35),
    tiledMat(mats.newTowerFacade, 3, 2)
  );
  t1SouthLow.position.set(t1CX, floorH, t1MaxZ - 0.17);
  t1SouthLow.castShadow = true;
  campus.add(t1SouthLow);
  collision.addWallBox(t1CX, floorH, t1MaxZ - 0.17, t1W, floorH * 2, 0.45);

  const t1WestLow = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, floorH * 2, t1D),
    tiledMat(mats.newTowerFacade, 8, 2)
  );
  t1WestLow.position.set(t1MinX + 0.17, floorH, t1CZ);
  campus.add(t1WestLow);

  // Upper 10 Stories of the Iconic 12-Story Red-Grid & Arched Golden-Mesh Tower (3F to 12F, y = 6.8m to 40.8m)
  const upperFloors = 10;
  const upperH = upperFloors * floorH;
  const t1EastWestMat = tiledMat(mats.newTowerFacade, 8, upperFloors);
  const t1NorthSouthMat = tiledMat(mats.newTowerFacade, 3, upperFloors);
  const t1RoofMat = mats.courtyardConcrete;

  const upperTower = new THREE.Mesh(new THREE.BoxGeometry(t1W, upperH, t1D), [
    t1EastWestMat,
    t1EastWestMat,
    t1RoofMat,
    mats.interiorCeiling,
    t1NorthSouthMat,
    t1NorthSouthMat,
  ]);
  upperTower.position.set(t1CX, floorH * 2 + upperH / 2, t1CZ);
  upperTower.castShadow = true;
  upperTower.receiveShadow = true;
  campus.add(upperTower);

  // Rooftop Parapet Walls (low 0.92m wall + slim top rail so panoramic Kakrail skyline stays wide open!)
  collision.addFloor(t1MinX + 0.3, t1MaxX - 0.3, t1MinZ + 0.3, t1MaxZ - 0.3, t1TotalH, '12F Rooftop Overlook');
  const pH = 0.92;
  const roofParapets: [number, number, number, number][] = [
    [t1CX, t1MinZ + 0.2, t1W, 0.32],
    [t1CX, t1MaxZ - 0.2, t1W, 0.32],
    [t1MinX + 0.2, t1CZ, 0.32, t1D],
    [t1MaxX - 0.2, t1CZ, 0.32, t1D],
  ];
  for (const [px, pz, pw, pd] of roofParapets) {
    const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, pH, pd), mats.newTowerGrey);
    pm.position.set(px, t1TotalH + pH / 2, pz);
    campus.add(pm);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.08, 0.12, pd + 0.08), mats.newTowerRed);
    cap.position.set(px, t1TotalH + pH + 0.06, pz);
    campus.add(cap);
    collision.addWallBox(px, t1TotalH + pH / 2, pz, pw, pH + 0.35, pd);
  }
  // Rooftop stair bulkhead & classic Dhaka black overhead water tanks
  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.2, 5.2), mats.newTowerGrey);
  bulkhead.position.set(t1CX, t1TotalH + 1.6, t1MaxZ - 4.2);
  bulkhead.castShadow = true;
  campus.add(bulkhead);
  for (const tx of [-1.4, 1.4]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 16), mats.darkSteel);
    tank.position.set(t1CX + tx, t1TotalH + 4.1, t1MaxZ - 4.2);
    campus.add(tank);
  }

  // External Red Steel Fire-Escape Staircase on the South-East Facade (exact signature detail from ref_0 & ref_4!)
  const fireGroup = new THREE.Group();
  fireGroup.position.set(t1MaxX + 0.95, 0, t1MaxZ - 3.6);
  for (let f = 0; f < 10; f++) {
    const fy = f * floorH + 1.2;
    const landing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 2.8), mats.newTowerRed);
    landing.position.set(0, fy, 0);
    fireGroup.add(landing);
    const flight = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 3.7), mats.newTowerRed);
    flight.position.set(0.1, fy + floorH * 0.5, 1.2);
    flight.rotation.x = -0.68;
    fireGroup.add(flight);
  }
  for (const px of [-0.8, 0.8]) {
    for (const pz of [-1.3, 1.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 36, 0.12), mats.newTowerRed);
      post.position.set(px, 18.5, pz);
      fireGroup.add(post);
    }
  }
  campus.add(fireGroup);

  // =========================================================================
  // 4. BUILDING 2 — 2-STORY MAROON HERITAGE OFFICE BUILDING (OSM way 376321660)
  //    Exact 1:1 footprint: x = -35.6 to -24.8 (10.8m), z = -14.6 to +10.8 (25.4m)
  //    Matches left side of ref_3, ref_5, ref_7!
  // =========================================================================
  const oMinX = -35.6;
  const oMaxX = -24.8;
  const oMinZ = -14.6;
  const oMaxZ = 10.8;
  const oW = oMaxX - oMinX; // 10.8m
  const oD = oMaxZ - oMinZ; // 25.4m
  const oCX = (oMinX + oMaxX) / 2;
  const oCZ = (oMinZ + oMaxZ) / 2;
  const oH = 7.4;

  // Wide white concrete front entrance stairs facing the courtyard (ref_3, ref_5, ref_7!)
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.45 + (3 - st) * 0.42, 0.16, oD - 2.2), mats.whiteMarble);
    step.position.set(oMaxX + 0.22 + (3 - st) * 0.21, 0.08 + st * 0.16, oCZ);
    step.receiveShadow = true;
    campus.add(step);
  }
  collision.addRamp(oMaxX, oMaxX + 1.8, oMinZ + 1.1, oMaxZ - 1.1, 'x', 0.64, 0, 'Office Steps');

  // Ground-floor walkable Office Lobby (north half) + Solid upper story + exterior maroon facade
  const oFloorY = 0.64;
  collision.addFloor(oMinX + 0.3, oMaxX, oMinZ + 0.3, oMaxZ - 0.3, oFloorY, 'Willes Office Building');
  const officeFloor = new THREE.Mesh(new THREE.BoxGeometry(oW - 0.4, 0.64, oD - 0.4), mats.terrazzo);
  officeFloor.position.set(oCX, 0.32, oCZ);
  officeFloor.receiveShadow = true;
  campus.add(officeFloor);

  // Exterior Maroon Walls (leaving a welcoming 3.0m central entrance arch open on the east side!)
  const oWallMatSide = tiledMat(mats.maroonOfficeFacade, 6, 1);
  const oWallMatEnd = tiledMat(mats.maroonOfficeFacade, 3, 1);

  // Upper 2nd floor solid volume (y = 3.9m to 7.4m)
  const oUpper = new THREE.Mesh(new THREE.BoxGeometry(oW, 3.6, oD), [
    tiledMat(mats.maroonOfficeFacade, 6, 0.5),
    tiledMat(mats.maroonOfficeFacade, 6, 0.5),
    mats.courtyardConcrete,
    mats.interiorCeiling,
    oWallMatEnd,
    oWallMatEnd,
  ]);
  oUpper.position.set(oCX, 5.6, oCZ);
  oUpper.castShadow = true;
  oUpper.receiveShadow = true;
  campus.add(oUpper);

  // Crisp white roofline cornice trim
  const oCornice = new THREE.Mesh(new THREE.BoxGeometry(oW + 0.35, 0.24, oD + 0.35), mats.whiteMarble);
  oCornice.position.set(oCX, oH + 0.1, oCZ);
  campus.add(oCornice);

  // Ground floor walls of Office Building (West, North, South, and East split around open door at z = -2)
  const addMaroonWall = (cx: number, cz: number, sx: number, sz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, 3.3, sz), mats.maroonTrim);
    m.position.set(cx, oFloorY + 1.65, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    campus.add(m);
    collision.addWallBox(cx, oFloorY + 1.65, cz, sx, 3.3, sz);
  };
  addMaroonWall(oMinX + 0.2, oCZ, 0.4, oD);
  addMaroonWall(oCX, oMinZ + 0.2, oW, 0.4);
  addMaroonWall(oCX, oMaxZ - 0.2, oW, 0.4);
  // East front wall split for 3.2m wide entrance
  addMaroonWall(oMaxX - 0.2, -9.2, 0.4, 10.6);
  addMaroonWall(oMaxX - 0.2, 5.2, 0.4, 11.2);

  // White-trimmed ground floor windows & Willes Crests on the Maroon Office East Facade (ref_3, ref_5!)
  for (const wz of [-11.5, -7.2, 2.6, 6.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 1.75), mats.whiteMarble);
    frame.position.set(oMaxX + 0.04, oFloorY + 1.75, wz);
    campus.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.55), mats.darkSteel);
    pane.position.set(oMaxX + 0.05, oFloorY + 1.75, wz);
    campus.add(pane);
  }
  for (const czBadge of [-5.0, 0.6]) {
    const badge = createCrestMedallion(0.55);
    badge.position.set(oMaxX + 0.07, oFloorY + 2.0, czBadge);
    badge.rotation.y = Math.PI / 2;
    campus.add(badge);
  }
  // White office signboard above entrance
  const officeSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.62, 3.6),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('ADMINISTRATIVE BUILDING', 'Principal Office • Accounts • Est. 1956', '#7b2c2a', '#ffffff', '#f5d276'),
      roughness: 0.45,
    })
  );
  officeSign.position.set(oMaxX + 0.08, oFloorY + 3.25, -2.0);
  campus.add(officeSign);

  // Inside the Maroon Office: Reception Desk, Trophy Cabinet, Notice Board, and School Bell Switch!
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.05, 4.4), mats.woodDark);
  recDesk.position.set(oCX - 1.5, oFloorY + 0.52, -2.0);
  campus.add(recDesk);
  collision.addWallBox(oCX - 1.5, oFloorY + 0.52, -2.0, 1.2, 1.05, 4.4);

  // Golden School Trophy Cabinet
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.1, 2.8), mats.woodDesk);
  cabinet.position.set(oMinX + 0.85, oFloorY + 1.05, -2.0);
  campus.add(cabinet);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b93d, roughness: 0.25, metalness: 0.85 });
  for (let t = 0; t < 5; t++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.34, 10), goldMat);
    cup.position.set(oMinX + 1.22, oFloorY + 1.25 + (t % 2) * 0.45, -3.0 + t * 0.5);
    campus.add(cup);
  }

  // Interactive Notice Board right outside/inside Office Building
  const noticeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 2.2), mats.noticeBoard);
  noticeMesh.position.set(oMaxX + 0.1, oFloorY + 1.85, -4.6);
  campus.add(noticeMesh);
  collision.addInteractable({
    id: 'notice-board',
    position: new THREE.Vector3(oMaxX + 0.8, oFloorY + 1.5, -4.6),
    radius: 3.0,
    prompt: 'Read Willes Official Notice Board',
    onInteract: () =>
      cb.onShowInfo(
        'Willes Little Flower School & College — Notice Board',
        `<p><strong>85 Bir Uttam Samsul Alam Sarak, Kakrail, Dhaka-1000</strong> • Founded Nov 16, 1956 by Josephine Willes.</p>
         <ul>
           <li><strong>Morning Shift:</strong> 7:30 AM – 12:00 PM (Assembly in Central Courtyard at 7:35 AM)</li>
           <li><strong>Day Shift:</strong> 12:40 PM – 5:10 PM</li>
           <li><strong>Sections:</strong> Bangla Medium, English Version (NCTB), English Medium (Edexcel O/A-Levels) &amp; College</li>
           <li><strong>Annual Sports &amp; Ekushey Tribute:</strong> Gather at Central Field &amp; Campus Shaheed Minar.</li>
         </ul>`
      ),
  });

  // Brass School Bell right beside the Office entrance!
  const bellMesh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 16), goldMat);
  bellMesh.position.set(oMaxX + 0.22, oFloorY + 2.05, 0.2);
  campus.add(bellMesh);
  collision.addInteractable({
    id: 'school-bell',
    position: new THREE.Vector3(oMaxX + 0.9, oFloorY + 1.4, 0.2),
    radius: 2.8,
    prompt: 'Ring the School Period Bell',
    onInteract: cb.onRingBell,
  });

  // =========================================================================
  // 5. BUILDING 3 — 6-STORY WILLES SKY-BLUE ACADEMIC BUILDING (East Wing of OSM 1097177327)
  //    x = +13.5 to +37.5 (24m), z = -44.0 to -4.5 (39.5m), 6 stories = 20.4m tall!
  //    Matches iconic blue building on right side of ref_3, ref_5, ref_7!
  // =========================================================================
  const bMinX = 13.5;
  const bMaxX = 37.5;
  const bMinZ = -44.0;
  const bMaxZ = -4.5;
  const bW = bMaxX - bMinX;
  const bD = bMaxZ - bMinZ;
  const bCX = (bMinX + bMaxX) / 2;
  const bCZ = (bMinZ + bMaxZ) / 2;
  const bTotalH = 6 * floorH; // 20.4m

  // Ground floor walkable open veranda + 2 active classrooms facing the courtyard/garden
  const bCorr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, bD), mats.terrazzo);
  bCorr.position.set(bMinX + 1.7, -0.1, bCZ);
  bCorr.receiveShadow = true;
  campus.add(bCorr);
  collision.addFloor(bMinX - 0.3, bMinX + 3.5, bMinZ, bMaxZ, 0, 'Blue Building Corridor');

  for (let z = bMinZ + 0.8; z <= bMaxZ - 0.5; z += 4.8) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, floorH, 0.5), mats.blueSolid);
    col.position.set(bMinX + 0.25, floorH / 2, z);
    col.castShadow = true;
    campus.add(col);
  }

  mergeRoom(
    buildWalkableClassroom(
      campus,
      mats,
      collision,
      {
        roomNo: '105',
        title: 'English Version IX',
        cx: bMinX + 8.0,
        cz: -12.0,
        floorY: 0,
        width: 8.8,
        depth: 9.2,
        height: floorH,
        doorSide: 'west',
        boardVariant: 2,
        occupied: true,
      },
      cb.onSitSeat
    )
  );
  mergeRoom(
    buildWalkableClassroom(
      campus,
      mats,
      collision,
      {
        roomNo: '106',
        title: 'College Science Lab',
        cx: bMinX + 8.0,
        cz: -23.0,
        floorY: 0,
        width: 8.8,
        depth: 9.2,
        height: floorH,
        doorSide: 'west',
        boardVariant: 3,
        isLab: true,
        occupied: false,
      },
      cb.onSitSeat
    )
  );

  // Solid back core behind the walkable classrooms on ground floor
  const bBackSolid = new THREE.Mesh(
    new THREE.BoxGeometry(bW - 12.6, floorH, bD),
    tiledMat(mats.blueBuildingFacade, 8, 1)
  );
  bBackSolid.position.set(bMaxX - (bW - 12.6) / 2, floorH / 2, bCZ);
  bBackSolid.castShadow = true;
  campus.add(bBackSolid);
  collision.addWallBox(bMaxX - (bW - 12.6) / 2, floorH / 2, bCZ, bW - 12.6, floorH, bD);

  // Upper 5 stories of the Sky-Blue Building (2F to 6F, y = 3.4m to 20.4m)
  const bUpperH = 5 * floorH;
  const blueSouthNorth = tiledMat(mats.blueBuildingFacade, 6, 5);
  const blueEastWest = tiledMat(mats.blueBuildingFacade, 9, 5);
  const blueUpper = new THREE.Mesh(new THREE.BoxGeometry(bW, bUpperH, bD), [
    blueEastWest,
    blueEastWest,
    mats.courtyardConcrete,
    mats.interiorCeiling,
    blueSouthNorth,
    blueSouthNorth,
  ]);
  blueUpper.position.set(bCX, floorH + bUpperH / 2, bCZ);
  blueUpper.castShadow = true;
  blueUpper.receiveShadow = true;
  campus.add(blueUpper);

  // Signature Blue Building Rooftop Parapet & Purple Bengali Banner (`উইলস লিটল ফ্লাওয়ার স্কুল এন্ড কলেজ`)!
  const blueParapet = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.3, 1.35, bD + 0.3), mats.blueSolid);
  blueParapet.position.set(bCX, bTotalH + 0.65, bCZ);
  campus.add(blueParapet);
  collision.addFloor(bMinX + 0.5, bMaxX - 0.5, bMinZ + 0.5, bMaxZ - 0.5, bTotalH, 'Blue Building 6F Roof');

  // Bengali signboard prominently mounted on the South courtyard-facing parapet (exact match to ref_3, ref_5, ref_7!)
  const bnBannerSouth = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.65, 0.16), mats.blueBanner);
  bnBannerSouth.position.set(bCX + 2.5, bTotalH - 0.65, bMaxZ + 0.18);
  campus.add(bnBannerSouth);

  const bnBannerWest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 17.5), mats.blueBanner);
  bnBannerWest.position.set(bMinX - 0.18, bTotalH - 0.65, bMaxZ - 11.5);
  campus.add(bnBannerWest);

  // =========================================================================
  // 6. BUILDING 4 & 5 — 5-STORY EXPOSED-BRICK IVY-COVERED HERITAGE WINGS
  //    NW Block (`x = -25.0 to -7.8, z = -58.0 to -20.0`) + North Wing (`x = -7.8 to +27.5, z = -61.0 to -45.5`)
  //    Exact match to center-left & back-center of ref_3, ref_5, ref_7!
  // =========================================================================
  const brickH = 5 * 3.5; // 17.5m

  // NW Brick Heritage Block
  const nwW = 17.2;
  const nwD = 38.0;
  const nwCX = -16.4;
  const nwCZ = -39.0;
  const nwBlock = new THREE.Mesh(new THREE.BoxGeometry(nwW, brickH, nwD), [
    tiledMat(mats.brickHeritage, 9, 5),
    tiledMat(mats.brickPlain, 9, 5),
    mats.courtyardConcrete,
    mats.interiorCeiling,
    tiledMat(mats.brickHeritage, 4, 5),
    tiledMat(mats.brickPlain, 4, 5),
  ]);
  nwBlock.position.set(nwCX, brickH / 2, nwCZ);
  nwBlock.castShadow = true;
  nwBlock.receiveShadow = true;
  campus.add(nwBlock);
  collision.addWallBox(nwCX, brickH / 2, nwCZ, nwW, brickH, nwD);

  // North Connecting Ivy-Draped Brick Block (behind the Fountain Garden!)
  const nW = 35.3;
  const nD = 15.5;
  const nCX = 9.85;
  const nCZ = -53.25;
  const nBlock = new THREE.Mesh(new THREE.BoxGeometry(nW, brickH, nD), [
    tiledMat(mats.brickPlain, 4, 5),
    tiledMat(mats.brickPlain, 4, 5),
    mats.courtyardConcrete,
    mats.interiorCeiling,
    tiledMat(mats.brickHeritage, 8, 5),
    tiledMat(mats.brickPlain, 8, 5),
  ]);
  nBlock.position.set(nCX, brickH / 2, nCZ);
  nBlock.castShadow = true;
  nBlock.receiveShadow = true;
  campus.add(nBlock);
  collision.addWallBox(nCX, brickH / 2, nCZ, nW, brickH, nD);

  // 3D Trailing Ivy Foliage Clusters draping organically down the brick facades (ref_3, ref_5, ref_7!)
  const ivyGeo = new THREE.IcosahedronGeometry(0.65, 1);
  for (let i = 0; i < 64; i++) {
    const onNorth = i >= 26;
    const ix = onNorth ? -6.5 + Math.random() * 28 : -8.0 + (Math.random() - 0.5) * 1.1;
    const iz = onNorth ? -45.3 + Math.random() * 0.4 : -20.5 - Math.random() * 24;
    const iy = 3.2 + Math.random() * 13.8;
    const vine = new THREE.Mesh(ivyGeo, i % 2 === 0 ? mats.foliageDark : mats.foliageBright);
    vine.position.set(ix, iy, iz);
    vine.scale.set(0.85 + Math.random() * 0.8, 1.3 + Math.random() * 1.4, 0.35);
    campus.add(vine);
  }

  // Heritage Framed Panels stacked vertically on the SE corner bay of NW Brick Block (ref_3, ref_5, ref_7!)
  const panelTitles = [
    ['ESTD. 1956', 'Josephine Willes'],
    ['BANGLA MEDIUM', 'Heritage Wing'],
    ['WILLES SPIRIT', 'Knowledge is Power'],
  ];
  panelTitles.forEach(([pt, ps], idx) => {
    const pMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.6, 0.14),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(pt, ps, idx === 1 ? '#f4f0e4' : '#243447', idx === 1 ? '#1e2c3d' : '#ffffff', '#c89b3c'),
        roughness: 0.6,
      })
    );
    pMesh.position.set(-9.6, 5.4 + idx * 3.8, -19.92);
    campus.add(pMesh);
  });

  // =========================================================================
  // 7. BUILDING 6 — SCHOOL CANTEEN (OSM way 376321658, x = +7.5 to +12.8, z = +1 to +31)
  // =========================================================================
  const cantGroup = new THREE.Group();
  campus.add(cantGroup);

  // Back & side walls of canteen (bright tiled cream wall + warm overhead tube lighting!)
  const cantWallMat = new THREE.MeshStandardMaterial({ color: 0xf0eadc, roughness: 0.72 });
  const cantBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 26.0), cantWallMat);
  cantBack.position.set(12.5, 1.8, 16.0);
  cantBack.castShadow = true;
  cantBack.receiveShadow = true;
  cantGroup.add(cantBack);
  collision.addWallBox(12.5, 1.8, 16.0, 0.4, 3.6, 26.0);

  const cantRoof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 27.2), mats.corrugatedRoof);
  cantRoof.position.set(10.0, 3.65, 16.0);
  cantRoof.castShadow = true;
  cantGroup.add(cantRoof);

  // Warm interior ceiling lights + glowing tubes so the canteen feels cozy and lively!
  for (const lz of [9.5, 15.5, 21.5]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.4), mats.warmLight);
    tube.position.set(10.4, 3.45, lz);
    cantGroup.add(tube);
  }
  const cantLight = new THREE.PointLight(0xffe9c4, 2.8, 16, 1.4);
  cantLight.position.set(9.8, 3.2, 15.5);
  cantGroup.add(cantLight);

  // Inner menu board mounted on canteen back wall behind the counter
  const innerMenu = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 4.8), mats.canteenSign);
  innerMenu.position.set(12.28, 2.35, 15.5);
  cantGroup.add(innerMenu);

  // Colorful drink bottles & snack jars on counter
  const bottleCols = [0xc9252c, 0x1ea352, 0xf59e0b, 0x2563eb];
  for (let b = 0; b < 8; b++) {
    const bot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: bottleCols[b % bottleCols.length], roughness: 0.25 })
    );
    bot.position.set(11.1, 1.18, 11.8 + b * 0.26);
    cantGroup.add(bot);
  }

  // Steel support columns along canteen front
  for (let cz = 3.2; cz <= 28.8; cz += 4.2) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), mats.galvanizedSteel);
    post.position.set(7.4, 1.8, cz);
    cantGroup.add(post);
  }

  // Canteen Signboard facing the courtyard
  const cantSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 8.2), mats.canteenSign);
  cantSign.position.set(7.32, 3.15, 15.5);
  cantGroup.add(cantSign);

  // Tiled serving counter + glass snack display case filled with golden Singaras & Samosas!
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.05, 10.0), mats.terrazzo);
  counter.position.set(10.8, 0.52, 15.5);
  cantGroup.add(counter);
  collision.addWallBox(10.8, 0.52, 15.5, 1.0, 1.05, 10.0);

  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 3.8), mats.glassWindow);
  glassCase.position.set(10.75, 1.38, 15.5);
  cantGroup.add(glassCase);

  const singaraMat = new THREE.MeshStandardMaterial({ color: 0xd48e2a, roughness: 0.72 });
  for (let s = 0; s < 16; s++) {
    const singara = new THREE.Mesh(new THREE.TetrahedronGeometry(0.085), singaraMat);
    singara.position.set(10.7 + ((s % 2) - 0.5) * 0.2, 1.15 + Math.floor(s / 8) * 0.22, 14.0 + (s % 8) * 0.42);
    cantGroup.add(singara);
  }

  // Wooden canteen hangout tables & benches
  for (let t = 0; t < 4; t++) {
    const tz = 6.2 + t * 5.8;
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 2.2), mats.woodDesk);
    tbl.position.set(8.6, 0.375, tz);
    tbl.castShadow = true;
    cantGroup.add(tbl);
    collision.addWallBox(8.6, 0.4, tz, 1.1, 0.8, 2.2);
  }

  collision.addInteractable({
    id: 'canteen-counter',
    position: new THREE.Vector3(9.4, 1.2, 15.5),
    radius: 3.6,
    prompt: 'Check Willes Canteen Tiffin Menu',
    onInteract: () =>
      cb.onShowInfo(
        'Willes Canteen — Tiffin Break Menu',
        `<p>Grab a quick bite between 4th &amp; 5th period before the bell rings!</p>
         <ul>
           <li><strong>Hot Singara (সিঙ্গারা)</strong> — ৳10</li>
           <li><strong>Crispy Samosa (সমুচা)</strong> — ৳10</li>
           <li><strong>Chicken Patties (প্যাটিস)</strong> — ৳35</li>
           <li><strong>Willes Mini Burger</strong> — ৳50</li>
           <li><strong>Velpuri &amp; Chips</strong> — ৳20</li>
           <li><strong>Chilled Drinks &amp; Milk Tea</strong> — ৳15–৳30</li>
         </ul>`
      ),
  });

  // =========================================================================
  // 8. COVERED WALKWAY / GUARDIAN SHED + PA SPEAKERS (matches ref_3, ref_5, ref_7!)
  //    Spans East-West across the north edge of the courtyard at z = -15.2
  // =========================================================================
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.16, 4.2), mats.corrugatedRoof);
  shedRoof.position.set(-5.8, 3.25, -15.4);
  shedRoof.castShadow = true;
  shedRoof.receiveShadow = true;
  campus.add(shedRoof);

  for (let sx = -23.0; sx <= 11.5; sx += 4.3) {
    for (const sz of [-13.6, -17.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.25, 8), mats.galvanizedSteel);
      post.position.set(sx, 1.62, sz);
      campus.add(post);
    }
  }
  // White PA horn loudspeakers mounted on the walkway roof (just like ref_3 & ref_5!)
  for (const lx of [-18.5, 4.2]) {
    const speaker = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 12), mats.whiteMarble);
    speaker.position.set(lx, 3.55, -13.3);
    speaker.rotation.x = Math.PI / 2.2;
    campus.add(speaker);
  }

  // =========================================================================
  // 9. THE SHAHEED MINAR (Language Martyrs Monument — OSM node 4448035835 + ref_3/5/7!)
  // =========================================================================
  const sm = new THREE.Group();
  sm.position.set(-7.2, 0, -11.6);
  campus.add(sm);

  // 2-step white marble plinth
  const smBase1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 3.8), mats.whiteMarble);
  smBase1.position.y = 0.11;
  smBase1.receiveShadow = true;
  sm.add(smBase1);
  const smBase2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 3.0), mats.whiteMarble);
  smBase2.position.y = 0.33;
  smBase2.receiveShadow = true;
  sm.add(smBase2);
  collision.addFloor(-7.2 - 3.6, -7.2 + 3.6, -11.6 - 1.9, -11.6 + 1.9, 0.44, 'Shaheed Minar Plinth');

  // Helper for classic Shaheed Minar white rectangular open frames
  const addMinarFrame = (x: number, w: number, h: number, tiltForward = false) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0.44, -0.35);
    const colW = 0.22;
    const colD = 0.24;
    const lowerH = tiltForward ? h * 0.68 : h;

    const lCol = new THREE.Mesh(new THREE.BoxGeometry(colW, lowerH, colD), mats.whiteMarble);
    lCol.position.set(-w / 2, lowerH / 2, 0);
    lCol.castShadow = true;
    fg.add(lCol);

    const rCol = new THREE.Mesh(new THREE.BoxGeometry(colW, lowerH, colD), mats.whiteMarble);
    rCol.position.set(w / 2, lowerH / 2, 0);
    rCol.castShadow = true;
    fg.add(rCol);

    // Center vertical thin bar
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, lowerH, 0.14), mats.whiteMarble);
    midBar.position.set(0, lowerH / 2, 0);
    fg.add(midBar);

    if (tiltForward) {
      const topPart = new THREE.Group();
      topPart.position.set(0, lowerH, 0);
      topPart.rotation.x = 0.38; // signature bowed-mother lean!
      const topH = h * 0.36;
      const tl = new THREE.Mesh(new THREE.BoxGeometry(colW, topH, colD), mats.whiteMarble);
      tl.position.set(-w / 2, topH / 2, 0);
      topPart.add(tl);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(colW, topH, colD), mats.whiteMarble);
      tr.position.set(w / 2, topH / 2, 0);
      topPart.add(tr);
      const tm = new THREE.Mesh(new THREE.BoxGeometry(0.11, topH, 0.14), mats.whiteMarble);
      tm.position.set(0, topH / 2, 0);
      topPart.add(tm);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + colW, 0.24, colD), mats.whiteMarble);
      cap.position.set(0, topH, 0);
      topPart.add(cap);
      fg.add(topPart);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + colW, 0.2, colD), mats.whiteMarble);
      cap.position.set(0, h, 0);
      fg.add(cap);
    }
    sm.add(fg);
  };

  // Central tall bowed frame + 4 flanking frames (exact Bangladeshi Shaheed Minar architecture!)
  addMinarFrame(0, 1.45, 4.4, true);
  addMinarFrame(-1.55, 0.9, 2.95, false);
  addMinarFrame(1.55, 0.9, 2.95, false);
  addMinarFrame(-2.55, 0.72, 2.2, false);
  addMinarFrame(2.55, 0.72, 2.2, false);

  // Crimson Sun Disc behind the central frame
  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 32), mats.crimsonSun);
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(0, 2.25, -0.78);
  sm.add(sunDisc);

  // Marigold wreath offering at base
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.09, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.85 })
  );
  wreath.position.set(0, 0.65, 0.45);
  wreath.rotation.x = 0.6;
  sm.add(wreath);

  collision.addWallBox(-7.2, 1.8, -12.0, 5.8, 3.6, 1.1);

  // =========================================================================
  // 10. BASKETBALL HOOP + PRACTICE NET (East courtyard, exact match to ref_3 & ref_5!)
  // =========================================================================
  const hoopGroup = new THREE.Group();
  hoopGroup.position.set(5.4, 0, 10.0);
  campus.add(hoopGroup);

  const bPole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.24), mats.blueSolid);
  bPole.position.set(0.9, 1.8, 0);
  bPole.castShadow = true;
  hoopGroup.add(bPole);
  const bArm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 0.2), mats.blueSolid);
  bArm.position.set(0.35, 3.45, 0);
  hoopGroup.add(bArm);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.8), mats.whiteMarble);
  backboard.position.set(-0.28, 3.35, 0);
  hoopGroup.add(backboard);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.025, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xe64d19, metalness: 0.6, roughness: 0.3 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.56, 3.05, 0);
  hoopGroup.add(rim);
  collision.addWallBox(6.3, 1.8, 10.0, 0.45, 3.6, 0.45);

  // Cricket / Badminton practice net beside basketball hoop (visible in ref_3, ref_5!)
  const netMat = new THREE.MeshStandardMaterial({
    color: 0x26332c,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });
  const practiceNet = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 3.2, 12, 8), netMat);
  practiceNet.position.set(6.4, 1.6, 26.8);
  practiceNet.rotation.y = Math.PI / 2;
  campus.add(practiceNet);

  // =========================================================================
  // 11. BANGLADESH NATIONAL FLAGPOLE IN COURTYARD
  // =========================================================================
  const poleX = -19.2;
  const poleZ = 14.5;
  const flagPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.55, 16), mats.whiteMarble);
  flagPedestal.position.set(poleX, 0.275, poleZ);
  campus.add(flagPedestal);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 9.5, 12), mats.galvanizedSteel);
  flagPole.position.set(poleX, 5.0, poleZ);
  flagPole.castShadow = true;
  campus.add(flagPole);

  // Waving Bangladesh Flag texture
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 154;
  const fctx = fc.getContext('2d')!;
  fctx.fillStyle = '#006a4e';
  fctx.fillRect(0, 0, 256, 154);
  fctx.fillStyle = '#f42a41';
  fctx.beginPath();
  fctx.arc(115, 77, 46, 0, Math.PI * 2);
  fctx.fill();
  const flagTex = new THREE.CanvasTexture(fc);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagGeo = new THREE.PlaneGeometry(2.1, 1.26, 14, 6);
  flagGeo.translate(1.05, 0, 0);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.72 })
  );
  flagMesh.position.set(poleX + 0.04, 8.95, poleZ);
  flagMesh.castShadow = true;
  campus.add(flagMesh);

  // =========================================================================
  // 12. INNER SHOW GARDEN & WILLES FOUNTAIN (OSM way 447737248 + node 4448035833)
  //     Centered around x = +3.5, z = -30.0 (fountain at x = +6.2, z = -30.0)
  // =========================================================================
  const fountainOrigin = new THREE.Vector3(4.5, 0, -30.5);

  // Manicured green garden lawn
  const gardenLawn = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.12, 20.0), mats.grass);
  gardenLawn.position.set(3.2, 0.06, -30.5);
  gardenLawn.receiveShadow = true;
  campus.add(gardenLawn);

  // Paved cross walkways through the garden
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 21.0), mats.terrazzo);
  pathNS.position.set(4.5, 0.07, -30.5);
  campus.add(pathNS);
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.14, 2.8), mats.terrazzo);
  pathEW.position.set(3.2, 0.07, -30.5);
  campus.add(pathEW);

  // Willes Little Flower Tiered Stone Fountain
  const fGroup = new THREE.Group();
  fGroup.position.copy(fountainOrigin);
  campus.add(fGroup);

  const fBasinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.68, 24), mats.whiteMarble);
  fBasinOuter.position.y = 0.34;
  fBasinOuter.castShadow = true;
  fGroup.add(fBasinOuter);

  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.52, 24), mats.water);
  fWater.position.y = 0.36;
  fGroup.add(fWater);

  const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.85, 16), mats.whiteMarble);
  fStem.position.y = 1.05;
  fGroup.add(fStem);

  const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.42, 0.32, 20), mats.whiteMarble);
  fBowl1.position.y = 1.48;
  fGroup.add(fBowl1);

  const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.24, 0.24, 18), mats.whiteMarble);
  fBowl2.position.y = 2.08;
  fGroup.add(fBowl2);

  collision.addWallBox(fountainOrigin.x, 1.0, fountainOrigin.z, 5.2, 2.0, 5.2);

  // Lush manicured flower shrubs (hibiscus red & marigold gold clusters) around Fountain Garden
  const flowerColors = [0xd92e38, 0xf59e0b, 0xec4899, 0xfacc15];
  const bushGeo = new THREE.IcosahedronGeometry(0.46, 2);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rad = 4.6 + (i % 3) * 1.4;
    const fx = fountainOrigin.x + Math.cos(a) * rad;
    const fz = fountainOrigin.z + Math.sin(a) * rad;
    if (Math.abs(fx - fountainOrigin.x) < 1.8 || Math.abs(fz - fountainOrigin.z) < 1.8) continue;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? mats.foliageBright : mats.foliageDark);
    bush.position.set(fx, 0.34, fz);
    bush.scale.set(1.15, 0.72, 1.15);
    bush.castShadow = true;
    campus.add(bush);
    const bloomMat = new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.65 });
    for (let fl = 0; fl < 3; fl++) {
      const ba = fl * 2.1 + i;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bloomMat);
      bloom.position.set(fx + Math.cos(ba) * 0.24, 0.62 + (fl % 2) * 0.06, fz + Math.sin(ba) * 0.24);
      campus.add(bloom);
    }
  }

  // Founder Josephine Willes Plaque in the Garden
  const plaquePost = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.32), mats.whiteMarble);
  plaquePost.position.set(-1.8, 0.7, -23.5);
  campus.add(plaquePost);
  collision.addInteractable({
    id: 'founder-plaque',
    position: new THREE.Vector3(-1.8, 1.2, -23.5),
    radius: 3.0,
    prompt: 'Read Josephine Willes Founder Memorial (1956)',
    onInteract: () =>
      cb.onShowInfo(
        'Josephine Willes — Founder (Nov 16, 1956)',
        `<p>Established on <strong>November 16, 1956</strong> by American philanthropist and educator <strong>Josephine Willes</strong> in memory of her late husband William Willes.</p>
         <p style="margin-top:8px;">Beginning with just 12 students in Kakrail, Willes Little Flower School &amp; College grew into one of Dhaka's most cherished educational landmarks across Bangla Medium, English Version, English Medium, and College streams.</p>`
      ),
  });

  // =========================================================================
  // 13. ICONIC LUSH CAMPUS TREES (matching exact positions in ref_3, ref_5, ref_7!)
  // =========================================================================
  const campusTrees: [number, number, number, number, boolean][] = [
    [9.8, -1.5, 9.2, 4.6, false],     // Huge lush tree right in front of the Blue Building!
    [-19.5, -18.5, 10.5, 4.8, false], // Big shade tree in front of NW exposed-brick wing!
    [-12.5, -19.2, 8.2, 3.6, false],  // Second shade tree beside NW brick wing
    [-4.0, -37.5, 10.0, 4.5, true],   // Krishnachura flame tree inside inner fountain garden!
    [10.2, -39.5, 8.8, 3.8, false],   // Garden shade tree by Blue/North corner
    [-21.2, 39.2, 7.5, 3.1, false],   // Gate corner tree
    [11.5, 34.0, 8.5, 3.7, true],     // Front east corner Krishnachura
  ];
  for (const [tx, tz, th, tr, blossom] of campusTrees) {
    const t = createTropicalTree(mats, th, tr, blossom);
    t.position.set(tx, 0, tz);
    campus.add(t);
    collision.addWallBox(tx, 2.0, tz, 0.9, 4.0, 0.9);
  }

  return {
    fans,
    seats,
    teacherSpots,
    studentSeatTransforms,
    flagMesh,
    fountainOrigin,
  };
}
