import * as THREE from 'three';
import osmData from '../data/osmCampus.json';
import { CollisionWorld } from '../engine/collision';
import { createSignTexture, drawWillesCrest } from '../engine/textures';
import { AnimatedFan, buildWalkableClassroom, SeatSpot } from './classrooms';
import { BotanicalFoliageFactory } from './foliage';
import { CampusMaterials } from './materials';

export interface CampusBuildArtifacts {
  fans: AnimatedFan[];
  seats: SeatSpot[];
  flagMesh: THREE.Mesh;
  fountainOrigin: THREE.Vector3;
}

export interface CampusCallbacks {
  onSitSeat: (seat: SeatSpot) => void;
  onShowInfo: (title: string, html: string) => void;
  onRingBell: () => void;
}

/**
 * Circular Willes Little Flower emblem medallion (used on Maroon Office & Gate).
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
    new THREE.CircleGeometry(radius, 32),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, side: THREE.DoubleSide })
  );
}

/**
 * Paints the colorful corner mural on top-left of the 6-story Sky-Blue Building (visible in ref_3, ref_5, ref_7!).
 */
function createBlueCornerMuralMaterial(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, '#2c537d');
  g.addColorStop(0.5, '#4682b4');
  g.addColorStop(1, '#2d5a4c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // Stylized Bengali river/floral motif
  ctx.fillStyle = '#f5c542';
  ctx.beginPath(); ctx.arc(64, 48, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e05a3f';
  ctx.beginPath(); ctx.arc(178, 56, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#74b85e';
  ctx.fillRect(0, 92, 256, 36);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 120);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
}

/**
 * Adds a subtle ground contact ambient-occlusion shadow strip along a wall edge
 * so buildings look physically grounded on the concrete courtyard!
 */
function addGroundContactAO(
  parent: THREE.Group,
  mat: THREE.MeshBasicMaterial,
  x: number,
  z: number,
  length: number,
  width: number,
  rotY: number
) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rotY;
  m.position.set(x, 0.028, z);
  parent.add(m);
}

/**
 * Helper to mount an authentic Bangladeshi outdoor split-AC condenser unit on any wall.
 */
function createSplitACUnit(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.32), mats.acUnitWhite);
  box.castShadow = true;
  g.add(box);
  // Dark circular fan grille on front face
  const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 14), mats.darkSteel);
  grille.rotation.x = Math.PI / 2;
  grille.position.set(-0.14, 0, 0.16);
  g.add(grille);
  // Wall mounting steel L-brackets
  for (const bx of [-0.28, 0.28]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.36), mats.galvanizedSteel);
    br.position.set(bx, -0.32, 0);
    g.add(br);
  }
  return g;
}

/**
 * Builds a TRUE 3D SEE-THROUGH SLIDING IRON GATE LEAF matching ref_1 & ref_6 EXACTLY:
 * - White steel outer perimeter frame & horizontal crossbars
 * - Alternating bold yellow & white painted horizontal steel slats in the lower half
 * - Real OPEN see-through upper bays with dark-steel diagonal X-bracing & vertical spear pickets!
 */
function createReal3DSlidingGateLeaf(
  mats: CampusMaterials,
  width: number,
  height: number
): THREE.Group {
  const g = new THREE.Group();

  // Outer perimeter white steel frame
  const postT = 0.09;
  const lPost = new THREE.Mesh(new THREE.BoxGeometry(postT, height, 0.08), mats.gateWhitePaint);
  lPost.position.set(-width / 2, height / 2, 0);
  const rPost = new THREE.Mesh(new THREE.BoxGeometry(postT, height, 0.08), mats.gateWhitePaint);
  rPost.position.set(width / 2, height / 2, 0);
  const bBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 0.08), mats.gateWhitePaint);
  bBar.position.set(0, 0.06, 0);
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.08), mats.gateWhitePaint);
  midBar.position.set(0, height * 0.52, 0);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.08), mats.gateWhitePaint);
  topBar.position.set(0, height - 0.05, 0);
  g.add(lPost, rPost, bBar, midBar, topBar);

  // Lower half: alternating bold yellow & white horizontal painted steel slats with small gaps
  const lowerSlats = 8;
  const lowerSpan = height * 0.46;
  for (let i = 0; i < lowerSlats; i++) {
    const sy = 0.16 + (i / lowerSlats) * lowerSpan;
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.12, lowerSpan / lowerSlats - 0.03, 0.045),
      i % 2 === 0 ? mats.gateYellowPaint : mats.gateWhitePaint
    );
    slat.position.set(0, sy, 0);
    slat.castShadow = true;
    g.add(slat);
  }

  // Upper half: OPEN SEE-THROUGH bays with white vertical mullions, yellow horizontal accents & dark steel X-braces!
  const bayCount = width > 2.2 ? 3 : 2;
  const bayW = (width - 0.1) / bayCount;
  const upperY0 = height * 0.52;
  const upperH = height * 0.46;
  const diagLen = Math.hypot(bayW * 0.88, upperH * 0.88);
  const diagAngle = Math.atan2(upperH * 0.88, bayW * 0.88);

  for (let b = 0; b < bayCount; b++) {
    const bx = -width / 2 + 0.05 + (b + 0.5) * bayW;
    if (b > 0) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.075, height, 0.075), mats.gateWhitePaint);
      mullion.position.set(-width / 2 + 0.05 + b * bayW, height / 2, 0);
      g.add(mullion);
    }
    // Yellow accent top/bottom bars inside bay
    const yTop = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.06, 0.11, 0.04), mats.gateYellowPaint);
    yTop.position.set(bx, upperY0 + upperH - 0.12, 0);
    const yMid = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.06, 0.1, 0.04), mats.gateYellowPaint);
    yMid.position.set(bx, upperY0 + upperH * 0.48, 0);
    g.add(yTop, yMid);

    // Real 3D Diagonal Dark Steel X-Bracing (open air around the X!)
    for (const sgn of [-1, 1]) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.042, 0.042), mats.darkSteel);
      diag.position.set(bx, upperY0 + upperH / 2, 0);
      diag.rotation.z = sgn * diagAngle;
      diag.castShadow = true;
      g.add(diag);
    }
  }

  // Sharp vertical black security spears along top rail
  for (let sx = -width / 2 + 0.12; sx <= width / 2 - 0.1; sx += 0.18) {
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 4), mats.darkSteel);
    spear.position.set(sx, height + 0.11, 0);
    g.add(spear);
  }

  return g;
}

/**
 * Builds the ENTIRE 1:1 PHOTOREALISTIC Willes Little Flower School & College Campus!
 * Every single building features TRUE 3D recessed window alcoves, protruding structural columns/slabs,
 * real reflective glass catching the HDR physical sky, alpha-cutout golden safety mesh & botanical ivy,
 * and zero flat-painted toy boxes!
 */
export function buildWillesCampusCore(
  scene: THREE.Scene,
  mats: CampusMaterials,
  foliage: BotanicalFoliageFactory,
  collision: CollisionWorld,
  cb: CampusCallbacks
): CampusBuildArtifacts {
  const campus = new THREE.Group();
  campus.name = 'WillesLittleFlowerCampus';
  scene.add(campus);

  const fans: AnimatedFan[] = [];
  const seats: SeatSpot[] = [];

  const mergeRoom = (res: ReturnType<typeof buildWalkableClassroom>) => {
    fans.push(...res.fans);
    seats.push(...res.seats);
  };

  // =========================================================================
  // 1. EXACT 1:1 OSM CAMPUS GROUND & SMOOTH CONCRETE COURTYARD (ref_3/5/7!)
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
    const uv = groundGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 72, uv.getY(i) / 72);
    }
    const campusPad = new THREE.Mesh(groundGeo, mats.courtyardConcrete);
    campusPad.position.y = 0.02;
    campusPad.receiveShadow = true;
    campus.add(campusPad);
  }

  // Subtle faded painted court lines (delicate, weathered — matches ref_3 & ref_7!)
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xe6e4dc,
    roughness: 0.92,
    transparent: true,
    opacity: 0.58,
  });
  const addCourtLine = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.028, z);
    m.receiveShadow = true;
    campus.add(m);
  };
  addCourtLine(-7, -3.5, 19, 0.11);
  addCourtLine(-7, 23.5, 19, 0.11);
  addCourtLine(-16.5, 10, 0.11, 27);
  addCourtLine(2.5, 10, 0.11, 27);
  addCourtLine(-7, 10, 19, 0.1);
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.46, 40), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-7, 0.029, 10);
  campus.add(centerCircle);

  // =========================================================================
  // 2. PHOTOREALISTIC 1:1 MAIN GATE ON KAKRAIL ROAD (ref_1 & ref_6!)
  // =========================================================================
  // Interlocking brick-red paver apron right outside the Main Gate (visible at bottom of ref_1!)
  const gateApron = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 6.2), mats.gatePaver);
  gateApron.position.set(-13.2, 0.06, 44.6);
  gateApron.receiveShadow = true;
  campus.add(gateApron);

  const gateGroup = new THREE.Group();
  gateGroup.position.set(-13.2, 0, 42.2);
  campus.add(gateGroup);

  // Twin Massive Stacked-Stone Pillars with Concrete Base Plinths & Stone Relief
  const pillarGeo = new THREE.BoxGeometry(1.85, 5.45, 1.65);
  for (const px of [-5.4, 5.4]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.34, 1.82), mats.rawConcrete);
    plinth.position.set(px, 0.17, 0);
    gateGroup.add(plinth);
    const pillar = new THREE.Mesh(pillarGeo, mats.gateStone);
    pillar.position.set(px, 2.75, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gateGroup.add(pillar);
    collision.addWallBox(-13.2 + px, 2.75, 42.2, 1.92, 5.5, 1.72);
  }

  // Left angled terracotta side-entry wing with vertical slit louvers (exact ref_1 & ref_6 left detail!)
  const leftSideWing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.85, 1.15), mats.gateCanopy);
  leftSideWing.position.set(-7.6, 1.92, -0.1);
  leftSideWing.castShadow = true;
  gateGroup.add(leftSideWing);
  const leftSideOverhang = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.32, 2.4), mats.gateCanopy);
  leftSideOverhang.position.set(-7.8, 3.9, 0.3);
  leftSideOverhang.castShadow = true;
  gateGroup.add(leftSideOverhang);
  for (let sl = 0; sl < 5; sl++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 0.14), mats.darkInterior);
    slit.position.set(-8.6 + sl * 0.42, 2.25, 0.44);
    gateGroup.add(slit);
  }
  collision.addWallBox(-13.2 - 7.6, 2.0, 42.2, 3.3, 4.0, 1.3);

  // Deep Coffered Gate Ceiling Slab + 13 Ribbed White Concrete Rafters + Warm Recessed Downlights!
  const soffitPlate = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 3.55), mats.darkInterior);
  soffitPlate.position.set(0, 5.46, 0);
  gateGroup.add(soffitPlate);

  const canopyDeck = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.45, 3.7), mats.gateCanopy);
  canopyDeck.position.set(0, 5.78, 0);
  canopyDeck.castShadow = true;
  gateGroup.add(canopyDeck);

  for (let i = -6; i <= 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 3.32), mats.whiteTrim);
    rib.position.set(i * 0.84, 5.34, 0);
    gateGroup.add(rib);
    if (i % 2 === 0) {
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), mats.warmLight);
      bulb.position.set(i * 0.84 + 0.42, 5.36, 0);
      gateGroup.add(bulb);
    }
  }

  // Signature S-Wave Swooping Terracotta Arch Canopy with Beveled Circular Cutout Hole (ref_1 & ref_6!)
  const archShape = new THREE.Shape();
  archShape.moveTo(-7.6, -1.65);
  archShape.bezierCurveTo(-5.8, 1.65, -2.0, 2.48, 1.6, 1.85);
  archShape.bezierCurveTo(4.2, 1.38, 6.4, 2.02, 9.6, 2.32);
  archShape.lineTo(9.6, 1.38);
  archShape.bezierCurveTo(6.2, 1.04, 3.4, 0.62, 0, 0.68);
  archShape.bezierCurveTo(-3.4, 0.75, -5.6, 0.25, -6.7, -1.65);
  archShape.closePath();

  const hole = new THREE.Path();
  hole.absellipse(-0.95, 1.5, 0.9, 0.56, 0, Math.PI * 2, false, 0);
  archShape.holes.push(hole);

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  archGeo.translate(0, 0, -1.55);
  const archMesh = new THREE.Mesh(archGeo, mats.gateCanopy);
  archMesh.position.set(0, 5.65, 0.12);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  gateGroup.add(archMesh);

  // Crisp White Fascia Board with Bold Crimson "WILLES LITTLE FLOWER SCHOOL & COLLEGE" Sign (front & back!)
  const gateSignFront = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.12, 0.16), mats.gateSign);
  gateSignFront.position.set(0, 5.86, 1.82);
  gateGroup.add(gateSignFront);

  const gateSignBack = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.12, 0.16), mats.gateSign);
  gateSignBack.position.set(0, 5.86, -1.82);
  gateSignBack.rotation.y = Math.PI;
  gateGroup.add(gateSignBack);

  // REAL 3D SEE-THROUGH SLIDING IRON GATES (yellow/white slats + open X-braced upper panels!)
  const leftGate = createReal3DSlidingGateLeaf(mats, 2.45, 2.75);
  leftGate.position.set(-3.2, 0.05, 0.12);
  gateGroup.add(leftGate);
  collision.addWallBox(-13.2 - 3.2, 1.4, 42.3, 2.45, 2.8, 0.25);

  const rightGate = createReal3DSlidingGateLeaf(mats, 2.45, 2.75);
  rightGate.position.set(3.2, 0.05, 0.12);
  gateGroup.add(rightGate);
  collision.addWallBox(-13.2 + 3.2, 1.4, 42.3, 2.45, 2.8, 0.25);

  // Steel bottom sliding track rail embedded in ground
  const trackRail = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.04, 0.12), mats.darkSteel);
  trackRail.position.set(0, 0.04, 0.12);
  gateGroup.add(trackRail);

  // Right-side Cream Curved Wing Wall with Circular Porthole Cutouts + Side Iron Gate (ref_1 & ref_6!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0, 5.25);
  wingShape.lineTo(5.8, 6.2);
  wingShape.lineTo(5.8, 0);
  wingShape.closePath();
  for (const [hx, hy, hr] of [
    [1.65, 4.05, 0.44],
    [3.15, 4.25, 0.48],
    [4.65, 4.45, 0.44],
    [2.4, 2.95, 0.38],
    [3.9, 3.15, 0.4],
  ]) {
    const ch = new THREE.Path();
    ch.absarc(hx, hy, hr, 0, Math.PI * 2, false);
    wingShape.holes.push(ch);
  }
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  const wingMesh = new THREE.Mesh(wingGeo, mats.gateWingCream);
  wingMesh.position.set(6.3, 0, -0.24);
  wingMesh.castShadow = true;
  wingMesh.receiveShadow = true;
  gateGroup.add(wingMesh);
  collision.addWallBox(-13.2 + 9.2, 2.5, 42.2, 5.8, 5.0, 0.65);

  const pedGate = createReal3DSlidingGateLeaf(mats, 2.5, 2.65);
  pedGate.position.set(7.7, 0.05, 0.34);
  gateGroup.add(pedGate);

  // Coaching Center Banner on top of the right wing wall (exact match to ref_1 & ref_6!)
  const coachingFrame = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.35, 0.16), mats.darkSteel);
  coachingFrame.position.set(8.8, 6.95, 0.22);
  gateGroup.add(coachingFrame);
  const coachingSign = new THREE.Mesh(new THREE.BoxGeometry(3.86, 2.22, 0.18), mats.coachingBanner);
  coachingSign.position.set(8.8, 6.95, 0.24);
  gateGroup.add(coachingSign);

  // Security Guard Booth right inside the gate
  const guardBooth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.75, 2.2), mats.gateWingCream);
  guardBooth.position.set(-5.8, 1.38, 39.2);
  guardBooth.castShadow = true;
  guardBooth.receiveShadow = true;
  campus.add(guardBooth);
  const guardWindow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 1.2), mats.reflectiveGlass);
  guardWindow.position.set(-7.11, 1.65, 39.2);
  campus.add(guardWindow);
  collision.addWallBox(-5.8, 1.38, 39.2, 2.6, 2.75, 2.2);

  // Boundary walls along Kakrail Road frontage
  const addBoundaryWall = (x1: number, z1: number, x2: number, z2: number, h = 2.65) => {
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
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, len), mats.newTowerRed);
    cap.position.set((x1 + x2) / 2, h + 0.07, (z1 + z2) / 2);
    cap.rotation.y = angle;
    campus.add(cap);
    collision.addWallBox((x1 + x2) / 2, h / 2, (z1 + z2) / 2, Math.abs(dx) + 0.45, h, Math.abs(dz) + 0.45);
  };
  addBoundaryWall(-36.5, 42.2, -21.0, 42.2, 2.65);
  addBoundaryWall(-1.2, 42.2, 12.6, 35.5, 2.65);

  // Stationery & Book Shop Kiosks next to the gate (OSM way 1119108581)
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.25, 4.8), mats.newTowerGrey);
  kiosk.position.set(-0.9, 1.62, 38.4);
  kiosk.castShadow = true;
  kiosk.receiveShadow = true;
  campus.add(kiosk);
  collision.addWallBox(-0.9, 1.62, 38.4, 9.6, 3.25, 4.8);
  const kioskSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.78, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('WILLES STATIONERY & BOOKS', 'Uniforms • Khata • ID Cards • Photocopy', '#1c3e6e', '#ffffff', '#f5c542'),
      roughness: 0.42,
    })
  );
  kioskSign.position.set(-0.9, 2.86, 40.86);
  campus.add(kioskSign);

  // =========================================================================
  // 3. BUILDING 1 — TRUE 3D 12-STORY RED-GRID NEW ACADEMIC TOWER (OSM way 1097177328)
  //    x = -33.6 to -21.8 (11.8m), z = +11.6 to +41.1 (29.5m), 12 floors × 3.4m = 40.8m!
  //    TRUE 3D protruding crimson pilasters & beams, recessed arched glass bays,
  //    physical alpha-cutout golden diamond wire safety mesh & lower vent louvers!
  // =========================================================================
  const t1MinX = -33.6;
  const t1MaxX = -21.8;
  const t1MinZ = 11.6;
  const t1MaxZ = 41.1;
  const t1W = t1MaxX - t1MinX; // 11.8m
  const t1D = t1MaxZ - t1MinZ; // 29.5m
  const t1CX = (t1MinX + t1MaxX) / 2;
  const t1CZ = (t1MinZ + t1MaxZ) / 2;
  const floorH = 3.4;
  const t1TotalH = 12 * floorH; // 40.8m

  // Ground contact AO along courtyard face
  addGroundContactAO(campus, mats.contactAO, t1MaxX + 0.65, t1CZ, t1D, 1.4, 0);

  // Walkable Ground (0m) + 2F (3.4m) Open East Corridor & Active Classrooms
  for (let fl = 0; fl < 2; fl++) {
    const fy = fl * floorH;
    const corrSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, t1D), mats.terrazzo);
    corrSlab.position.set(t1MaxX - 1.6, fy - 0.12, t1CZ);
    corrSlab.receiveShadow = true;
    campus.add(corrSlab);
    collision.addFloor(t1MaxX - 3.3, t1MaxX + 0.3, t1MinZ, t1MaxZ, fy, `New Tower Floor ${fl + 1}`);

    // Real 3D protruding crimson corridor columns
    const bayStep = t1D / 8;
    for (let i = 0; i <= 8; i++) {
      const cz = t1MinZ + i * bayStep;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, floorH, 0.42), mats.newTowerRed);
      col.position.set(t1MaxX - 0.18, fy + floorH / 2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      campus.add(col);
    }

    // Horizontal red spandrel beam at top of floor
    const spandrel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, t1D + 0.1), mats.newTowerRed);
    spandrel.position.set(t1MaxX - 0.1, fy + floorH - 0.13, t1CZ);
    campus.add(spandrel);

    // 2F Balcony Parapet Wall + Crimson Coping + Safety Grille
    if (fl > 0) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, t1D), mats.newTowerGrey);
      parapet.position.set(t1MaxX - 0.12, fy + 0.52, t1CZ);
      parapet.castShadow = true;
      campus.add(parapet);
      const redCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, t1D), mats.newTowerRed);
      redCap.position.set(t1MaxX - 0.12, fy + 1.08, t1CZ);
      campus.add(redCap);
      collision.addWallBox(t1MaxX - 0.1, fy + 0.6, t1CZ, 0.24, 1.2, t1D);
    }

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
        },
        cb.onSitSeat
      )
    );
  }

  // Interior Terrazzo Staircase with Metal Handrail connecting Ground -> 2F (`z = 34 to 40`)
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

  // South & West lower closure walls
  const t1SouthLow = new THREE.Mesh(new THREE.BoxGeometry(t1W, floorH * 2, 0.34), mats.newTowerGrey);
  t1SouthLow.position.set(t1CX, floorH, t1MaxZ - 0.17);
  t1SouthLow.castShadow = true;
  campus.add(t1SouthLow);
  collision.addWallBox(t1CX, floorH, t1MaxZ - 0.17, t1W, floorH * 2, 0.45);

  const t1WestLow = new THREE.Mesh(new THREE.BoxGeometry(0.34, floorH * 2, t1D), mats.newTowerGrey);
  t1WestLow.position.set(t1MinX + 0.17, floorH, t1CZ);
  campus.add(t1WestLow);

  // Upper 10-Story Core Volume (recessed 0.18m behind the protruding 3D crimson structural grid!)
  const upperH = 10 * floorH;
  const t1Core = new THREE.Mesh(new THREE.BoxGeometry(t1W - 0.3, upperH, t1D - 0.3), mats.newTowerGrey);
  t1Core.position.set(t1CX, floorH * 2 + upperH / 2, t1CZ);
  t1Core.castShadow = true;
  t1Core.receiveShadow = true;
  campus.add(t1Core);

  // TRUE 3D INSTANCED ARCHITECTURAL BAYS for ALL 12 Floors (East, West, South & North facades!)
  // Every bay has: recessed dark reflective glass + alpha-cutout golden diamond wire safety mesh
  // + crimson arch top molding + two lower concrete vent louvers!
  const bayShape = new THREE.Shape();
  bayShape.moveTo(-1.32, -0.52);
  bayShape.lineTo(-1.32, 0.62);
  bayShape.quadraticCurveTo(0, 1.18, 1.32, 0.62);
  bayShape.lineTo(1.32, -0.52);
  bayShape.closePath();

  const archFrameOuter = new THREE.Shape();
  archFrameOuter.moveTo(-1.42, -0.58);
  archFrameOuter.lineTo(-1.42, 0.68);
  archFrameOuter.quadraticCurveTo(0, 1.28, 1.42, 0.68);
  archFrameOuter.lineTo(1.42, -0.58);
  archFrameOuter.closePath();
  archFrameOuter.holes.push(bayShape);

  const archTrimGeo = new THREE.ExtrudeGeometry(archFrameOuter, { depth: 0.16, bevelEnabled: false });
  const glassBayGeo = new THREE.ShapeGeometry(bayShape);
  const meshBayGeo = new THREE.ShapeGeometry(bayShape);
  // Scale mesh UVs neatly so diamond pattern is true 1:1 wire gauge
  const muv = meshBayGeo.attributes.uv;
  for (let i = 0; i < muv.count; i++) {
    muv.setXY(i, muv.getX(i) * 1.1, muv.getY(i) * 1.1);
  }
  const lowerVentGeo = new THREE.BoxGeometry(1.18, 0.44, 0.14);

  const dummy = new THREE.Object3D();
  const bayMatrices: THREE.Matrix4[] = [];
  const glassMatrices: THREE.Matrix4[] = [];
  const meshMatrices: THREE.Matrix4[] = [];
  const ventMatrices: THREE.Matrix4[] = [];

  const pushTowerBay = (x: number, y: number, z: number, rotY: number) => {
    const nx = Math.sin(rotY);
    const nz = Math.cos(rotY);

    // Crimson arch frame protruding cleanly from wall
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bayMatrices.push(dummy.matrix.clone());

    // Reflective recessed glass pane
    dummy.position.set(x + nx * 0.03, y, z + nz * 0.03);
    dummy.updateMatrix();
    glassMatrices.push(dummy.matrix.clone());

    // Golden diamond safety wire mesh sitting 0.11m proud of glass!
    dummy.position.set(x + nx * 0.12, y, z + nz * 0.12);
    dummy.updateMatrix();
    meshMatrices.push(dummy.matrix.clone());

    // Two lower rectangular concrete vent slots beneath the arch
    const tx = Math.cos(rotY);
    const tz = -Math.sin(rotY);
    for (const side of [-0.68, 0.68]) {
      dummy.position.set(x + tx * side + nx * 0.04, y - 0.92, z + tz * side + nz * 0.04);
      dummy.updateMatrix();
      ventMatrices.push(dummy.matrix.clone());
    }
  };

  // East & West facades (8 bays wide, floors 2..11) + South & North facades (3 bays wide, floors 0..11 on South!)
  const ewStep = t1D / 8;
  for (let fl = 2; fl < 12; fl++) {
    const fy = fl * floorH + 1.85;
    for (let i = 0; i < 8; i++) {
      const bz = t1MinZ + (i + 0.5) * ewStep;
      pushTowerBay(t1MaxX - 0.14, fy, bz, Math.PI / 2);
      pushTowerBay(t1MinX + 0.14, fy, bz, -Math.PI / 2);
    }
  }
  const nsStep = t1W / 3;
  for (let fl = 0; fl < 12; fl++) {
    const fy = fl * floorH + 1.85;
    for (let i = 0; i < 3; i++) {
      const bx = t1MinX + (i + 0.5) * nsStep;
      pushTowerBay(bx, fy, t1MaxZ - 0.14, 0);
      if (fl >= 2) pushTowerBay(bx, fy, t1MinZ + 0.14, Math.PI);
    }
  }

  const buildInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, matsArr: THREE.Matrix4[], cast = false) => {
    const im = new THREE.InstancedMesh(geo, mat, matsArr.length);
    matsArr.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    campus.add(im);
  };

  buildInstanced(archTrimGeo, mats.newTowerRed, bayMatrices, true);
  buildInstanced(glassBayGeo, mats.reflectiveGlass, glassMatrices, false);
  buildInstanced(meshBayGeo, mats.newTowerMesh, meshMatrices, false);
  buildInstanced(lowerVentGeo, mats.darkInterior, ventMatrices, false);

  // TRUE 3D PROTRUDING CRIMSON STRUCTURAL GRID (Vertical Piers & Horizontal Floor Bands across all 12 stories!)
  const beamH = new THREE.BoxGeometry(t1W + 0.18, 0.24, t1D + 0.18);
  for (let fl = 2; fl <= 12; fl++) {
    const slabBand = new THREE.Mesh(beamH, mats.newTowerRed);
    slabBand.position.set(t1CX, fl * floorH, t1CZ);
    slabBand.castShadow = true;
    campus.add(slabBand);
  }
  // Vertical crimson columns along East & West faces
  const vPierGeo = new THREE.BoxGeometry(0.28, upperH + 0.2, 0.28);
  for (let i = 0; i <= 8; i++) {
    const pz = t1MinZ + i * ewStep;
    for (const px of [t1MaxX - 0.04, t1MinX + 0.04]) {
      const p = new THREE.Mesh(vPierGeo, mats.newTowerRed);
      p.position.set(px, floorH * 2 + upperH / 2, pz);
      p.castShadow = true;
      campus.add(p);
    }
  }
  // Vertical crimson columns along South & North faces
  const vPierFull = new THREE.BoxGeometry(0.28, t1TotalH, 0.28);
  for (let i = 0; i <= 3; i++) {
    const px = t1MinX + i * nsStep;
    const pS = new THREE.Mesh(vPierFull, mats.newTowerRed);
    pS.position.set(px, t1TotalH / 2, t1MaxZ - 0.04);
    campus.add(pS);
    const pN = new THREE.Mesh(vPierGeo, mats.newTowerRed);
    pN.position.set(px, floorH * 2 + upperH / 2, t1MinZ + 0.04);
    campus.add(pN);
  }

  // Detailed 3D External Red Steel Fire-Escape Staircase (South-East corner, exact match to ref_0 & ref_4!)
  const fireGroup = new THREE.Group();
  fireGroup.position.set(t1MaxX + 0.92, 0, t1MaxZ - 3.6);
  for (let f = 0; f < 10; f++) {
    const fy = f * floorH + 1.2;
    const landing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 2.7), mats.newTowerRed);
    landing.position.set(0, fy, 0);
    landing.castShadow = true;
    fireGroup.add(landing);
    // Landing handrail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.7), mats.newTowerRed);
    rail.position.set(0.84, fy + 0.92, 0);
    fireGroup.add(rail);
    // Stair flight stringers
    for (const sx of [-0.35, 0.45]) {
      const flight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 3.85), mats.newTowerRed);
      flight.position.set(sx, fy + floorH * 0.5, 1.15);
      flight.rotation.x = -0.68;
      fireGroup.add(flight);
    }
  }
  for (const px of [-0.82, 0.82]) {
    for (const pz of [-1.32, 1.32]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 36.2, 0.11), mats.newTowerRed);
      post.position.set(px, 18.4, pz);
      post.castShadow = true;
      fireGroup.add(post);
    }
  }
  campus.add(fireGroup);

  // Walkable 12F Rooftop (low parapet + tubular top railing so skyline view is completely open!)
  collision.addFloor(t1MinX + 0.3, t1MaxX - 0.3, t1MinZ + 0.3, t1MaxZ - 0.3, t1TotalH, '12F Rooftop Overlook');
  const pH = 0.88;
  for (const [px, pz, pw, pd] of [
    [t1CX, t1MinZ + 0.18, t1W, 0.28],
    [t1CX, t1MaxZ - 0.18, t1W, 0.28],
    [t1MinX + 0.18, t1CZ, 0.28, t1D],
    [t1MaxX - 0.18, t1CZ, 0.28, t1D],
  ]) {
    const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, pH, pd), mats.newTowerGrey);
    pm.position.set(px, t1TotalH + pH / 2, pz);
    campus.add(pm);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.08, 0.1, pd + 0.08), mats.newTowerRed);
    cap.position.set(px, t1TotalH + pH + 0.05, pz);
    campus.add(cap);
    collision.addWallBox(px, t1TotalH + pH / 2, pz, pw, pH + 0.3, pd);
  }
  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.2, 5.4), mats.newTowerGrey);
  bulkhead.position.set(t1CX, t1TotalH + 1.6, t1MaxZ - 4.2);
  bulkhead.castShadow = true;
  campus.add(bulkhead);
  for (const tx of [-1.45, 1.45]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.85, 20), mats.darkSteel);
    tank.position.set(t1CX + tx, t1TotalH + 4.15, t1MaxZ - 4.2);
    tank.castShadow = true;
    campus.add(tank);
  }

  // =========================================================================
  // 4. BUILDING 2 — TRUE 3D 2-STORY MAROON HERITAGE OFFICE (OSM way 376321660, ref_3/5/7!)
  //    x = -35.6 to -24.8, z = -14.6 to +10.8, height = 7.4m
  // =========================================================================
  const oMinX = -35.6;
  const oMaxX = -24.8;
  const oMinZ = -14.6;
  const oMaxZ = 10.8;
  const oW = oMaxX - oMinX;
  const oD = oMaxZ - oMinZ;
  const oCX = (oMinX + oMaxX) / 2;
  const oCZ = (oMinZ + oMaxZ) / 2;
  const oH = 7.4;
  const oFloorY = 0.64;

  // Wide 4-step Pale-Grey Concrete Entrance Stairs (exact ref_3 left foreground!)
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.45 + (3 - st) * 0.42, 0.16, oD - 1.6), mats.whiteMarble);
    step.position.set(oMaxX + 0.22 + (3 - st) * 0.21, 0.08 + st * 0.16, oCZ);
    step.castShadow = true;
    step.receiveShadow = true;
    campus.add(step);
  }
  addGroundContactAO(campus, mats.contactAO, oMaxX + 2.2, oCZ, oD - 1.2, 1.2, 0);
  collision.addRamp(oMaxX, oMaxX + 1.85, oMinZ + 0.8, oMaxZ - 0.8, 'x', oFloorY, 0, 'Office Steps');
  collision.addFloor(oMinX + 0.3, oMaxX, oMinZ + 0.3, oMaxZ - 0.3, oFloorY, 'Willes Office Building');

  const officeFloor = new THREE.Mesh(new THREE.BoxGeometry(oW - 0.3, 0.64, oD - 0.3), mats.terrazzo);
  officeFloor.position.set(oCX, 0.32, oCZ);
  officeFloor.receiveShadow = true;
  campus.add(officeFloor);

  // Upper 2nd-story Maroon Block + Crisp 3D White Horizontal Belt Course & Roof Cornice!
  const oUpper = new THREE.Mesh(new THREE.BoxGeometry(oW, 3.55, oD), mats.maroonPlaster);
  oUpper.position.set(oCX, 5.62, oCZ);
  oUpper.castShadow = true;
  oUpper.receiveShadow = true;
  campus.add(oUpper);

  for (const [cy, ch, ext] of [
    [3.92, 0.18, 0.22],
    [oH + 0.08, 0.24, 0.34],
  ]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(oW + ext, ch, oD + ext), mats.whiteTrim);
    band.position.set(oCX, cy, oCZ);
    band.castShadow = true;
    campus.add(band);
  }

  // Ground-floor maroon walls with welcoming open central doorway
  const addMaroonWall = (cx: number, cz: number, sx: number, sz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, 3.3, sz), mats.maroonPlaster);
    m.position.set(cx, oFloorY + 1.65, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    campus.add(m);
    collision.addWallBox(cx, oFloorY + 1.65, cz, sx, 3.3, sz);
  };
  addMaroonWall(oMinX + 0.2, oCZ, 0.4, oD);
  addMaroonWall(oCX, oMinZ + 0.2, oW, 0.4);
  addMaroonWall(oCX, oMaxZ - 0.2, oW, 0.4);
  addMaroonWall(oMaxX - 0.2, -9.2, 0.4, 10.6);
  addMaroonWall(oMaxX - 0.2, 5.2, 0.4, 11.2);

  // TRUE 3D Recessed White-Trimmed Windows + Reflective Glass + Split AC Units on Both Floors (ref_3!)
  const addOfficeWindow = (wy: number, wz: number, addAC = false) => {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 1.92), mats.whiteTrim);
    sill.position.set(oMaxX + 0.08, wy - 0.82, wz);
    campus.add(sill);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 1.92), mats.whiteTrim);
    lintel.position.set(oMaxX + 0.08, wy + 0.82, wz);
    campus.add(lintel);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.56, 1.78), mats.whiteTrim);
    frame.position.set(oMaxX + 0.03, wy, wz);
    campus.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.38, 1.6), mats.reflectiveGlass);
    glass.position.set(oMaxX + 0.04, wy, wz);
    campus.add(glass);
    // Thin white window mullion crossbars
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.05), mats.whiteTrim);
    vBar.position.set(oMaxX + 0.05, wy, wz);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.6), mats.whiteTrim);
    hBar.position.set(oMaxX + 0.05, wy + 0.18, wz);
    campus.add(vBar, hBar);

    if (addAC) {
      const ac = createSplitACUnit(mats);
      ac.position.set(oMaxX + 0.24, wy - 1.25, wz + 0.55);
      ac.rotation.y = Math.PI / 2;
      campus.add(ac);
    }
  };
  for (const wz of [-11.4, -7.2, 2.8, 7.0]) addOfficeWindow(oFloorY + 1.75, wz, false);
  for (const wz of [-11.4, -7.2, -2.0, 2.8, 7.0]) addOfficeWindow(5.55, wz, wz === -7.2 || wz === 2.8);

  for (const czBadge of [-5.0, 0.6]) {
    const badge = createCrestMedallion(0.54);
    badge.position.set(oMaxX + 0.06, oFloorY + 2.0, czBadge);
    badge.rotation.y = Math.PI / 2;
    campus.add(badge);
  }
  const officeSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.62, 3.6),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('ADMINISTRATIVE BUILDING', 'Principal Office • Accounts • Est. 1956', '#722d2c', '#ffffff', '#f5d276'),
      roughness: 0.42,
    })
  );
  officeSign.position.set(oMaxX + 0.08, oFloorY + 3.25, -2.0);
  campus.add(officeSign);

  // Walkable Office Interior + Trophy Cabinet + Notice Board + School Bell
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.05, 4.4), mats.woodDark);
  recDesk.position.set(oCX - 1.5, oFloorY + 0.52, -2.0);
  campus.add(recDesk);
  collision.addWallBox(oCX - 1.5, oFloorY + 0.52, -2.0, 1.2, 1.05, 4.4);

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.1, 2.8), mats.woodDesk);
  cabinet.position.set(oMinX + 0.85, oFloorY + 1.05, -2.0);
  campus.add(cabinet);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b93d, roughness: 0.22, metalness: 0.88 });
  for (let t = 0; t < 5; t++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.34, 12), goldMat);
    cup.position.set(oMinX + 1.22, oFloorY + 1.25 + (t % 2) * 0.45, -3.0 + t * 0.5);
    campus.add(cup);
  }

  const noticeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 2.2), mats.noticeBoard);
  noticeMesh.position.set(oMaxX + 0.09, oFloorY + 1.85, -4.6);
  campus.add(noticeMesh);
  collision.addInteractable({
    id: 'notice-board',
    position: new THREE.Vector3(oMaxX + 0.9, oFloorY + 1.5, -4.6),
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
         </ul>`
      ),
  });

  const bellMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 16), goldMat);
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
  // 5. BUILDING 3 — TRUE 3D 6-STORY WILLES SKY-BLUE ACADEMIC BUILDING (ref_3, ref_5, ref_7!)
  //    x = +13.5 to +37.5, z = -44.0 to -4.5, 6 stories = 20.4m!
  //    TRUE 3D protruding blue piers, lighter powder-blue sunshades & recessed reflective glass bays!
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

  addGroundContactAO(campus, mats.contactAO, bCX, bMaxZ + 0.65, bW, 1.4, Math.PI / 2);

  // Ground floor walkable open veranda + 2 classrooms facing courtyard/garden
  const bCorr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, bD), mats.terrazzo);
  bCorr.position.set(bMinX + 1.7, -0.1, bCZ);
  bCorr.receiveShadow = true;
  campus.add(bCorr);
  collision.addFloor(bMinX - 0.3, bMinX + 3.5, bMinZ, bMaxZ, 0, 'Blue Building Corridor');

  for (let z = bMinZ + 0.8; z <= bMaxZ - 0.5; z += 4.8) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.54, floorH, 0.54), mats.bluePier);
    col.position.set(bMinX + 0.27, floorH / 2, z);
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
      },
      cb.onSitSeat
    )
  );

  // Solid back core behind ground classrooms
  const bBackSolid = new THREE.Mesh(new THREE.BoxGeometry(bW - 12.6, floorH, bD), mats.bluePier);
  bBackSolid.position.set(bMaxX - (bW - 12.6) / 2, floorH / 2, bCZ);
  bBackSolid.castShadow = true;
  campus.add(bBackSolid);
  collision.addWallBox(bMaxX - (bW - 12.6) / 2, floorH / 2, bCZ, bW - 12.6, floorH, bD);

  // Upper 5-story recessed dark-glass core (inset 0.42m behind 3D blue structural fins & spandrels!)
  const bUpperH = 5 * floorH;
  const bCore = new THREE.Mesh(new THREE.BoxGeometry(bW - 0.85, bUpperH, bD - 0.85), mats.reflectiveGlass);
  bCore.position.set(bCX, floorH + bUpperH / 2, bCZ);
  bCore.castShadow = true;
  campus.add(bCore);

  // 3D Horizontal Powder-Blue Spandrels & Sunshade Chajjas on EVERY floor!
  for (let fl = 1; fl <= 6; fl++) {
    const fy = fl * floorH;
    const spandrel = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.08, 1.18, bD + 0.08), mats.blueSpandrel);
    spandrel.position.set(bCX, fy - 0.52, bCZ);
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    campus.add(spandrel);
    // Crisp projecting concrete sunshade drip-ledge
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.36, 0.14, bD + 0.36), mats.bluePier);
    ledge.position.set(bCX, fy + 0.08, bCZ);
    ledge.castShadow = true;
    campus.add(ledge);
  }

  // 3D Protruding Vertical Cornflower-Blue Piers dividing clean window bays (exact ref_3, ref_5, ref_7 rhythm!)
  const bSouthCols = 6;
  for (let i = 0; i <= bSouthCols; i++) {
    const px = bMinX + (i / bSouthCols) * bW;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.66, bUpperH + 1.2, 0.65), mats.bluePier);
    pier.position.set(px, floorH + bUpperH / 2 + 0.5, bMaxZ - 0.15);
    pier.castShadow = true;
    campus.add(pier);
    const pierN = pier.clone();
    pierN.position.z = bMinZ + 0.15;
    campus.add(pierN);
  }
  const bWestCols = 9;
  for (let i = 0; i <= bWestCols; i++) {
    const pz = bMinZ + (i / bWestCols) * bD;
    const pierW = new THREE.Mesh(new THREE.BoxGeometry(0.65, bUpperH + 1.2, 0.66), mats.bluePier);
    pierW.position.set(bMinX + 0.15, floorH + bUpperH / 2 + 0.5, pz);
    pierW.castShadow = true;
    campus.add(pierW);
    const pierE = pierW.clone();
    pierE.position.x = bMaxX - 0.15;
    campus.add(pierE);
  }

  // Rooftop slab + parapet + Purple Bengali Signboard (`উইলস লিটল ফ্লাওয়ার স্কুল এন্ড কলেজ`) + Corner Mural!
  const bRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.35, bD), mats.courtyardConcrete);
  bRoofSlab.position.set(bCX, bTotalH, bCZ);
  bRoofSlab.receiveShadow = true;
  campus.add(bRoofSlab);
  collision.addFloor(bMinX + 0.5, bMaxX - 0.5, bMinZ + 0.5, bMaxZ - 0.5, bTotalH, 'Blue Building 6F Roof');

  const blueParapet = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.24, 1.35, bD + 0.24), mats.bluePier);
  blueParapet.position.set(bCX, bTotalH + 0.65, bCZ);
  campus.add(blueParapet);

  const bnBannerSouth = new THREE.Mesh(new THREE.BoxGeometry(17.8, 1.52, 0.16), mats.blueBanner);
  bnBannerSouth.position.set(bCX + 2.4, bTotalH - 0.6, bMaxZ + 0.28);
  campus.add(bnBannerSouth);

  const bnBannerWest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.52, 17.8), mats.blueBanner);
  bnBannerWest.position.set(bMinX - 0.28, bTotalH - 0.6, bMaxZ - 11.5);
  campus.add(bnBannerWest);

  // Painted floral corner mural on upper-left corner bay of Blue Building (exact ref_5 & ref_7!)
  const muralPanel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.12), createBlueCornerMuralMaterial());
  muralPanel.position.set(bMinX + 2.1, bTotalH - 0.62, bMaxZ + 0.24);
  campus.add(muralPanel);

  // =========================================================================
  // 6. BUILDING 4 & 5 — TRUE 3D 4-STORY EXPOSED-BRICK IVY HERITAGE WINGS (ref_3, ref_5, ref_7!)
  //    NW Block (`x = -25.0 to -7.8, z = -58.0 to -20.0`) + North Wing (`x = -7.8 to +27.5, z = -61.0 to -45.5`)
  //    Real 3D recessed corridor verandas, brick piers, concrete floor slabs, rooftop brick parapets,
  //    and alpha-cutout hanging botanical ivy curtains!
  // =========================================================================
  const brickFloors = 4;
  const brickFloorH = 3.55;
  const brickH = brickFloors * brickFloorH; // 14.2m — exact 4-story match to ref_3 & ref_7!

  const buildBrickWing = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    baysX: number,
    baysZ: number
  ) => {
    // Deep shadowed weathered brick inner corridor back-wall (no giant mirror wall on ground floor!)
    const innerBrickMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c25,
      roughness: 0.94,
      metalness: 0.0,
    });
    const core = new THREE.Mesh(new THREE.BoxGeometry(w - 1.15, brickH, d - 1.15), innerBrickMat);
    core.position.set(cx, brickH / 2, cz);
    core.castShadow = true;
    core.receiveShadow = true;
    campus.add(core);
    collision.addWallBox(cx, brickH / 2, cz, w, brickH, d);

    // Recessed dark-glass classroom windows set inside each floor's veranda bays!
    for (let fl = 0; fl < brickFloors; fl++) {
      const wy = fl * brickFloorH + 1.85;
      const winBandS = new THREE.Mesh(new THREE.BoxGeometry(w - 1.4, 1.45, 0.12), mats.reflectiveGlass);
      winBandS.position.set(cx, wy, cz + d / 2 - 0.56);
      const winBandE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, d - 1.4), mats.reflectiveGlass);
      winBandE.position.set(cx + w / 2 - 0.56, wy, cz);
      campus.add(winBandS, winBandE);
    }

    // 3D Concrete Floor Slabs & Brick Spandrel Veranda Railings on EVERY story!
    for (let fl = 0; fl < brickFloors; fl++) {
      const fy = fl * brickFloorH;
      // Raw weathered concrete slab edge
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.24, d + 0.16), mats.rawConcrete);
      slab.position.set(cx, fy + brickFloorH - 0.12, cz);
      slab.castShadow = true;
      slab.receiveShadow = true;
      campus.add(slab);

      // Exposed brick veranda parapet wall on upper floors
      if (fl > 0) {
        const railN = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.24), mats.exposedBrick);
        railN.position.set(cx, fy + 0.52, cz - d / 2 + 0.12);
        const railS = railN.clone();
        railS.position.z = cz + d / 2 - 0.12;
        const railW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, d), mats.exposedBrick);
        railW.position.set(cx - w / 2 + 0.12, fy + 0.52, cz);
        const railE = railW.clone();
        railE.position.x = cx + w / 2 - 0.12;
        campus.add(railN, railS, railW, railE);
      }
    }

    // 3D Exposed-Brick Vertical Structural Piers along South/North & East/West faces
    for (let i = 0; i <= baysX; i++) {
      const px = cx - w / 2 + (i / baysX) * w;
      for (const pz of [cz + d / 2 - 0.28, cz - d / 2 + 0.28]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, brickH, 0.58), mats.exposedBrick);
        pier.position.set(px, brickH / 2, pz);
        pier.castShadow = true;
        pier.receiveShadow = true;
        campus.add(pier);
      }
    }
    for (let i = 0; i <= baysZ; i++) {
      const pz = cz - d / 2 + (i / baysZ) * d;
      for (const px of [cx - w / 2 + 0.28, cx + w / 2 - 0.28]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.58, brickH, 0.68), mats.exposedBrick);
        pier.position.set(px, brickH / 2, pz);
        pier.castShadow = true;
        pier.receiveShadow = true;
        campus.add(pier);
      }
    }

    // Roof slab + Iconic Perforated Decorative Brick Parapet Blocks along Rooftop (visible in ref_7!)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), mats.rawConcrete);
    roof.position.set(cx, brickH, cz);
    campus.add(roof);
    const paraRail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.22, 0.34), mats.exposedBrick);
    paraRail.position.set(cx, brickH + 0.9, cz + d / 2 - 0.16);
    campus.add(paraRail);
    for (let bx = cx - w / 2 + 0.4; bx <= cx + w / 2 - 0.4; bx += 0.95) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.28), mats.exposedBrick);
      block.position.set(bx, brickH + 0.45, cz + d / 2 - 0.16);
      campus.add(block);
    }
  };

  buildBrickWing(-16.4, -39.0, 17.2, 38.0, 4, 9); // NW 4-story Brick Wing
  buildBrickWing(9.85, -53.25, 35.3, 15.5, 8, 3); // North 4-story Brick Wing

  // REALISTIC ALPHA-CUTOUT BOTANICAL HANGING IVY CURTAINS draping down the Brick Wings (exact ref_3, ref_5, ref_7!)
  const ivyPlacements: [number, number, number, number, number, number][] = [
    [-8.1, 8.2, -19.86, 5.2, 11.5, 0],
    [-7.68, 8.5, -24.0, 6.2, 11.8, Math.PI / 2],
    [-7.68, 7.8, -31.5, 6.5, 11.2, Math.PI / 2],
    [-7.68, 8.2, -39.5, 6.5, 11.6, Math.PI / 2],
    [-3.5, 8.0, -45.32, 7.2, 11.5, 0],
    [3.8, 8.4, -45.32, 7.2, 12.0, 0],
    [11.2, 7.9, -45.32, 7.2, 11.2, 0],
    [18.5, 8.3, -45.32, 7.2, 11.8, 0],
  ];
  for (const [ix, iy, iz, iw, ih, ry] of ivyPlacements) {
    const curtain = foliage.createIvyCurtain(iw, ih);
    curtain.position.set(ix, iy, iz);
    curtain.rotation.y = ry;
    campus.add(curtain);
  }

  // 3 Stacked Commemorative Portrait Panels on SE corner bay of NW Brick Wing (ref_3, ref_5, ref_7!)
  const panelTitles = [
    ['ESTD. 1956', 'Josephine Willes'],
    ['HERITAGE WING', 'Willes Little Flower'],
    ['KAKRAIL, DHAKA', 'Knowledge is Power'],
  ];
  panelTitles.forEach(([pt, ps], idx) => {
    const pMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 2.35, 0.14),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(pt, ps, idx === 1 ? '#f2eee2' : '#243447', idx === 1 ? '#1e2c3d' : '#ffffff', '#c89b3c'),
        roughness: 0.58,
      })
    );
    pMesh.position.set(-9.65, 4.9 + idx * 3.55, -19.85);
    campus.add(pMesh);
  });

  // =========================================================================
  // 7. BUILDING 6 — WILLES SCHOOL CANTEEN (OSM way 376321658, tucked cleanly along East wall)
  // =========================================================================
  const cantGroup = new THREE.Group();
  campus.add(cantGroup);

  const cantWallMat = new THREE.MeshStandardMaterial({ color: 0xeee8da, roughness: 0.74 });
  const cantBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 24.0), cantWallMat);
  cantBack.position.set(12.5, 1.8, 16.0);
  cantBack.castShadow = true;
  cantBack.receiveShadow = true;
  cantGroup.add(cantBack);
  collision.addWallBox(12.5, 1.8, 16.0, 0.4, 3.6, 24.0);

  const cantRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 25.0), mats.corrugatedRoof);
  cantRoof.position.set(10.0, 3.65, 16.0);
  cantRoof.castShadow = true;
  cantGroup.add(cantRoof);

  for (let cz = 4.2; cz <= 27.8; cz += 4.6) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.6, 10), mats.galvanizedSteel);
    post.position.set(7.4, 1.8, cz);
    post.castShadow = true;
    cantGroup.add(post);
  }
  for (const lz of [9.5, 15.5, 21.5]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.35), mats.warmLight);
    tube.position.set(10.3, 3.46, lz);
    cantGroup.add(tube);
  }
  const cantLight = new THREE.PointLight(0xffe9c4, 2.4, 16, 1.4);
  cantLight.position.set(9.8, 3.2, 15.5);
  cantGroup.add(cantLight);

  const cantSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 7.6), mats.canteenSign);
  cantSign.position.set(7.32, 3.12, 15.5);
  cantGroup.add(cantSign);

  const innerMenu = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 4.6), mats.canteenSign);
  innerMenu.position.set(12.28, 2.35, 15.5);
  cantGroup.add(innerMenu);

  // Tiled serving counter + stainless lip + glass showcase with singaras & drinks
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.05, 9.6), mats.terrazzo);
  counter.position.set(10.8, 0.52, 15.5);
  cantGroup.add(counter);
  collision.addWallBox(10.8, 0.52, 15.5, 1.0, 1.05, 9.6);

  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 3.6), mats.clearGlass);
  glassCase.position.set(10.75, 1.36, 15.5);
  cantGroup.add(glassCase);

  const singaraMat = new THREE.MeshStandardMaterial({ color: 0xc98224, roughness: 0.72 });
  for (let s = 0; s < 16; s++) {
    const singara = new THREE.Mesh(new THREE.TetrahedronGeometry(0.08), singaraMat);
    singara.position.set(10.7 + ((s % 2) - 0.5) * 0.18, 1.14 + Math.floor(s / 8) * 0.2, 14.0 + (s % 8) * 0.42);
    cantGroup.add(singara);
  }
  const bottleCols = [0xc9252c, 0x1ea352, 0xf59e0b, 0x2563eb];
  for (let b = 0; b < 8; b++) {
    const bot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: bottleCols[b % bottleCols.length], roughness: 0.2, metalness: 0.1 })
    );
    bot.position.set(11.08, 1.18, 11.8 + b * 0.26);
    cantGroup.add(bot);
  }

  for (let t = 0; t < 3; t++) {
    const tz = 8.2 + t * 6.5;
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.74, 2.0), mats.woodDesk);
    tbl.position.set(8.6, 0.37, tz);
    tbl.castShadow = true;
    cantGroup.add(tbl);
    collision.addWallBox(8.6, 0.4, tz, 1.05, 0.8, 2.0);
  }
  collision.addInteractable({
    id: 'canteen-counter',
    position: new THREE.Vector3(9.4, 1.2, 15.5),
    radius: 3.6,
    prompt: 'Check Willes Canteen Tiffin Menu',
    onInteract: () =>
      cb.onShowInfo(
        'Willes Canteen — Tiffin Break Menu',
        `<ul>
           <li><strong>Hot Singara (সিঙ্গারা)</strong> — ৳10</li>
           <li><strong>Crispy Samosa (সমুচা)</strong> — ৳10</li>
           <li><strong>Chicken Patties (প্যাটিস)</strong> — ৳35</li>
           <li><strong>Willes Mini Burger</strong> — ৳50</li>
           <li><strong>Milk Tea &amp; Cold Drinks</strong> — ৳15–৳30</li>
         </ul>`
      ),
  });

  // =========================================================================
  // 8. LONG COVERED WALKWAY / GUARDIAN SHED + PA HORNS (ref_3, ref_5, ref_7!)
  // =========================================================================
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.14, 4.1), mats.corrugatedRoof);
  shedRoof.position.set(-5.8, 3.22, -15.4);
  shedRoof.castShadow = true;
  shedRoof.receiveShadow = true;
  campus.add(shedRoof);

  const shedFascia = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.16, 0.08), mats.whiteTrim);
  shedFascia.position.set(-5.8, 3.22, -13.35);
  campus.add(shedFascia);

  for (let sx = -23.0; sx <= 11.5; sx += 4.3) {
    for (const sz of [-13.6, -17.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.22, 10), mats.galvanizedSteel);
      post.position.set(sx, 1.61, sz);
      post.castShadow = true;
      campus.add(post);
    }
  }
  for (const lx of [-18.5, 4.2]) {
    const speaker = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 14), mats.whiteMarble);
    speaker.position.set(lx, 3.52, -13.32);
    speaker.rotation.x = Math.PI / 2.2;
    campus.add(speaker);
  }

  // =========================================================================
  // 9. CAMPUS SHAHEED MINAR (OSM node 4448035835 + exact ref_5 & ref_7!)
  // =========================================================================
  const sm = new THREE.Group();
  sm.position.set(-7.2, 0, -11.6);
  campus.add(sm);

  const smBase1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 3.6), mats.whiteMarble);
  smBase1.position.y = 0.1;
  smBase1.castShadow = true;
  smBase1.receiveShadow = true;
  sm.add(smBase1);
  const smBase2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 2.8), mats.whiteMarble);
  smBase2.position.y = 0.3;
  smBase2.castShadow = true;
  smBase2.receiveShadow = true;
  sm.add(smBase2);
  collision.addFloor(-7.2 - 3.4, -7.2 + 3.4, -11.6 - 1.8, -11.6 + 1.8, 0.4, 'Shaheed Minar Plinth');

  const addMinarFrame = (x: number, w: number, h: number, tiltForward = false) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0.4, -0.32);
    const colW = 0.19;
    const colD = 0.22;
    const lowerH = tiltForward ? h * 0.68 : h;

    for (const sx of [-w / 2, w / 2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(colW, lowerH, colD), mats.whiteMarble);
      col.position.set(sx, lowerH / 2, 0);
      col.castShadow = true;
      fg.add(col);
    }
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, lowerH, 0.12), mats.whiteMarble);
    midBar.position.set(0, lowerH / 2, 0);
    fg.add(midBar);

    if (tiltForward) {
      const topPart = new THREE.Group();
      topPart.position.set(0, lowerH, 0);
      topPart.rotation.x = 0.36;
      const topH = h * 0.36;
      for (const sx of [-w / 2, w / 2]) {
        const tc = new THREE.Mesh(new THREE.BoxGeometry(colW, topH, colD), mats.whiteMarble);
        tc.position.set(sx, topH / 2, 0);
        tc.castShadow = true;
        topPart.add(tc);
      }
      const tm = new THREE.Mesh(new THREE.BoxGeometry(0.09, topH, 0.12), mats.whiteMarble);
      tm.position.set(0, topH / 2, 0);
      topPart.add(tm);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + colW, 0.2, colD), mats.whiteMarble);
      cap.position.set(0, topH, 0);
      topPart.add(cap);
      fg.add(topPart);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + colW, 0.18, colD), mats.whiteMarble);
      cap.position.set(0, h, 0);
      fg.add(cap);
    }
    sm.add(fg);
  };

  addMinarFrame(0, 1.38, 4.1, true);
  addMinarFrame(-1.45, 0.86, 2.75, false);
  addMinarFrame(1.45, 0.86, 2.75, false);
  addMinarFrame(-2.4, 0.68, 2.05, false);
  addMinarFrame(2.4, 0.68, 2.05, false);

  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.06, 36), mats.crimsonSun);
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(0, 2.1, -0.74);
  sm.add(sunDisc);
  collision.addWallBox(-7.2, 1.8, -12.0, 5.6, 3.6, 1.0);

  // =========================================================================
  // 10. BASKETBALL HOOP + PRACTICE NET (exact ref_3 & ref_5 right edge!)
  // =========================================================================
  const hoopGroup = new THREE.Group();
  hoopGroup.position.set(5.6, 0, 7.5);
  campus.add(hoopGroup);

  const bPole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 0.24), mats.bluePier);
  bPole.position.set(0.95, 1.82, 0);
  bPole.castShadow = true;
  hoopGroup.add(bPole);
  const bArm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.2, 0.2), mats.bluePier);
  bArm.position.set(0.38, 3.45, 0);
  hoopGroup.add(bArm);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.08, 1.82), mats.whiteMarble);
  backboard.position.set(-0.28, 3.35, 0);
  hoopGroup.add(backboard);
  // Red shooter's target square on backboard
  const sq = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.45, 0.62), mats.crimsonSun);
  sq.position.set(-0.285, 3.16, 0);
  hoopGroup.add(sq);
  const sqIn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.37, 0.54), mats.whiteMarble);
  sqIn.position.set(-0.287, 3.16, 0);
  hoopGroup.add(sqIn);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.022, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0xe64d19, metalness: 0.68, roughness: 0.28 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.55, 3.05, 0);
  hoopGroup.add(rim);
  collision.addWallBox(6.55, 1.8, 7.5, 0.45, 3.6, 0.45);

  // Practice cricket net tucked cleanly south of canteen
  const netMat = new THREE.MeshStandardMaterial({ color: 0x243028, wireframe: true, transparent: true, opacity: 0.5 });
  const practiceNet = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 3.2, 12, 8), netMat);
  practiceNet.position.set(6.4, 1.6, 27.5);
  practiceNet.rotation.y = Math.PI / 2;
  campus.add(practiceNet);

  // =========================================================================
  // 11. BANGLADESH NATIONAL FLAGPOLE IN COURTYARD
  // =========================================================================
  const poleX = -19.2;
  const poleZ = 14.5;
  const flagPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.88, 0.52, 20), mats.whiteMarble);
  flagPedestal.position.set(poleX, 0.26, poleZ);
  flagPedestal.castShadow = true;
  campus.add(flagPedestal);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 9.6, 14), mats.galvanizedSteel);
  flagPole.position.set(poleX, 5.05, poleZ);
  flagPole.castShadow = true;
  campus.add(flagPole);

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
  const flagGeo = new THREE.PlaneGeometry(2.1, 1.26, 16, 6);
  flagGeo.translate(1.05, 0, 0);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.72 })
  );
  flagMesh.position.set(poleX + 0.04, 9.0, poleZ);
  flagMesh.castShadow = true;
  campus.add(flagMesh);

  // =========================================================================
  // 12. INNER SHOW GARDEN & WILLES FOUNTAIN (OSM way 447737248 + node 4448035833)
  // =========================================================================
  const fountainOrigin = new THREE.Vector3(4.5, 0, -30.5);

  // Garden lawn + brick-curbed perimeter edging
  const gardenLawn = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.14, 20.0), mats.grass);
  gardenLawn.position.set(3.2, 0.07, -30.5);
  gardenLawn.receiveShadow = true;
  campus.add(gardenLawn);

  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 21.0), mats.terrazzo);
  pathNS.position.set(4.5, 0.08, -30.5);
  pathNS.receiveShadow = true;
  campus.add(pathNS);
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.16, 2.8), mats.terrazzo);
  pathEW.position.set(3.2, 0.08, -30.5);
  pathEW.receiveShadow = true;
  campus.add(pathEW);

  // Sculpted Tiered Stone Willes Fountain
  const fGroup = new THREE.Group();
  fGroup.position.copy(fountainOrigin);
  campus.add(fGroup);

  const fBasinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.68, 32), mats.whiteMarble);
  fBasinOuter.position.y = 0.34;
  fBasinOuter.castShadow = true;
  fBasinOuter.receiveShadow = true;
  fGroup.add(fBasinOuter);

  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.56, 32), mats.water);
  fWater.position.y = 0.38;
  fGroup.add(fWater);

  const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.9, 20), mats.whiteMarble);
  fStem.position.y = 1.05;
  fStem.castShadow = true;
  fGroup.add(fStem);

  const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.4, 0.3, 24), mats.whiteMarble);
  fBowl1.position.y = 1.48;
  fBowl1.castShadow = true;
  fGroup.add(fBowl1);

  const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.24, 0.24, 20), mats.whiteMarble);
  fBowl2.position.y = 2.08;
  fBowl2.castShadow = true;
  fGroup.add(fBowl2);

  collision.addWallBox(fountainOrigin.x, 1.0, fountainOrigin.z, 5.2, 2.0, 5.2);

  // REALISTIC BOTANICAL FLOWERING HIBISCUS/MARIGOLD SHRUBS (zero cartoon geometric blobs!)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rad = 4.6 + (i % 3) * 1.45;
    const fx = fountainOrigin.x + Math.cos(a) * rad;
    const fz = fountainOrigin.z + Math.sin(a) * rad;
    if (Math.abs(fx - fountainOrigin.x) < 1.9 || Math.abs(fz - fountainOrigin.z) < 1.9) continue;
    const shrub = foliage.createFloweringShrub(0.72 + (i % 3) * 0.14, i + 1);
    shrub.position.set(fx, 0.14, fz);
    campus.add(shrub);
  }

  // Founder Josephine Willes Plaque
  const plaquePost = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.3), mats.whiteMarble);
  plaquePost.position.set(-1.8, 0.7, -23.5);
  plaquePost.castShadow = true;
  campus.add(plaquePost);
  collision.addInteractable({
    id: 'founder-plaque',
    position: new THREE.Vector3(-1.8, 1.2, -23.5),
    radius: 3.0,
    prompt: 'Read Josephine Willes Founder Memorial (1956)',
    onInteract: () =>
      cb.onShowInfo(
        'Josephine Willes — Founder (Nov 16, 1956)',
        `<p>Established on <strong>November 16, 1956</strong> by American educator <strong>Josephine Willes</strong> in memory of her late husband William Willes.</p>
         <p style="margin-top:8px;">Starting with 12 students in Kakrail, Willes Little Flower School &amp; College grew into one of Dhaka's most historic campuses across Bangla Medium, English Version, English Medium, and College streams.</p>`
      ),
  });

  // =========================================================================
  // 13. BOTANICAL LEAFY CAMPUS TREES (REAL ALPHA-CUTOUT LEAVES, EXACT ref_3/5/7 POSITIONS!)
  // =========================================================================
  const campusTrees: [number, number, number, number, boolean][] = [
    [9.4, -1.2, 9.6, 4.8, false],      // Huge spreading shade tree right in front of the Sky-Blue Building!
    [-19.5, -18.5, 10.6, 4.9, false],  // Big shade tree in front of NW Brick Wing!
    [-12.5, -19.0, 8.6, 3.9, false],   // Companion tree beside NW Brick Wing
    [-3.6, -37.5, 10.2, 4.6, true],    // Flame-of-the-forest Krishnachura tree in Inner Garden!
    [9.8, -39.5, 9.0, 4.0, false],     // Garden shade tree by Blue/North corner
    [-21.0, 39.2, 7.6, 3.4, false],    // Gate corner tree
    [11.0, 33.8, 8.8, 3.9, true],      // South-east corner Krishnachura
  ];
  campusTrees.forEach(([tx, tz, th, tr, blossom], idx) => {
    const t = foliage.createTree(th, tr, blossom, idx + 1);
    t.position.set(tx, 0, tz);
    campus.add(t);
    // Concrete tree ring planter curb around campus trees
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.34, 16), mats.rawConcrete);
    curb.position.set(tx, 0.17, tz);
    campus.add(curb);
    collision.addWallBox(tx, 2.0, tz, 1.1, 4.0, 1.1);
  });

  return {
    fans,
    seats,
    flagMesh,
    fountainOrigin,
  };
}
