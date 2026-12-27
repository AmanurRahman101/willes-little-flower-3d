import * as THREE from 'three';
import osmData from '../data/osmCampus.json';
import { CollisionWorld } from '../engine/collision';
import { createDhakaTowerFacadeTexture, createSignTexture } from '../engine/textures';
import { createTropicalTree } from './campusCore';
import { CampusMaterials } from './materials';

export interface TrafficVehicle {
  group: THREE.Group;
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
}

/**
 * Helper: build a colorful iconic Dhaka hood-rickshaw (red/green/gold canopy + wheels + puller).
 */
function createDhakaRickshaw(hoodColor: number): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.6, metalness: 0.5 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: hoodColor, roughness: 0.65 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.45, metalness: 0.35 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x8c1d24, roughness: 0.7 });

  // Frame + body facing +X
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.95), darkMat);
  chassis.position.set(0, 0.48, 0);
  g.add(chassis);

  // Passenger seat box + painted rear rickshaw-art panel
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 1.02), seatMat);
  body.position.set(-0.35, 0.82, 0);
  body.castShadow = true;
  g.add(body);

  const artPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.96), goldTrim);
  artPanel.position.set(-0.87, 0.82, 0);
  g.add(artPanel);

  // Curved folded hood canopy
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.06, 10, 1, false, 0, Math.PI),
    hoodMat
  );
  hood.rotation.x = Math.PI / 2;
  hood.rotation.z = Math.PI / 2;
  hood.position.set(-0.32, 1.25, 0);
  hood.castShadow = true;
  g.add(hood);

  // 3 spoked wheels (2 back, 1 front)
  const wheelGeo = new THREE.TorusGeometry(0.38, 0.04, 6, 16);
  for (const wz of [-0.52, 0.52]) {
    const rw = new THREE.Mesh(wheelGeo, darkMat);
    rw.position.set(-0.42, 0.38, wz);
    g.add(rw);
  }
  const fw = new THREE.Mesh(wheelGeo, darkMat);
  fw.position.set(0.88, 0.38, 0);
  g.add(fw);

  // Rickshaw puller silhouette on front saddle
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.34), shirtMat);
  torso.position.set(0.45, 1.12, 0);
  torso.rotation.z = -0.22;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
  head.position.set(0.55, 1.48, 0);
  g.add(head);

  return g;
}

/**
 * Helper: build a classic Dhaka green CNG auto-rickshaw!
 */
function createDhakaCNG(): THREE.Group {
  const g = new THREE.Group();
  const cngGreen = new THREE.MeshStandardMaterial({ color: 0x168049, roughness: 0.45, metalness: 0.25 });
  const darkRoof = new THREE.MeshStandardMaterial({ color: 0x1e2524, roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ec5dc, roughness: 0.15, metalness: 0.2 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.85 });

  // Lower green metallic body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 1.32), cngGreen);
  lower.position.set(0, 0.62, 0);
  lower.castShadow = true;
  g.add(lower);

  // Curved front nose + headlight
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.68, 1.1), cngGreen);
  nose.position.set(1.32, 0.62, 0);
  g.add(nose);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 1.15), glass);
  windshield.position.set(1.12, 1.24, 0);
  windshield.rotation.z = 0.2;
  g.add(windshield);

  // Dark vinyl arched roof + green security grill side bars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 1.26), darkRoof);
  roof.position.set(-0.1, 1.32, 0);
  roof.castShadow = true;
  g.add(roof);

  // 3 compact wheels
  const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.16, 12);
  wGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.85, 0.66],
    [-0.85, -0.66],
    [1.1, 0],
  ]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.26, wz);
    g.add(w);
  }
  return g;
}

/**
 * Helper: build a Dhaka city bus or sedan.
 */
function createDhakaVehicle(isBus: boolean, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.28 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.2, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.9 });

  if (isBus) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.45, 2.35), bodyMat);
    body.position.set(0, 1.65, 0);
    body.castShadow = true;
    g.add(body);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(7.84, 0.78, 2.38), winMat);
    strip.position.set(0, 2.1, 0);
    g.add(strip);
    const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12);
    wGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-2.4, 1.15],
      [-2.4, -1.15],
      [2.4, 1.15],
      [2.4, -1.15],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.46, wz);
      g.add(w);
    }
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.68, 1.72), bodyMat);
    base.position.set(0, 0.62, 0);
    base.castShadow = true;
    g.add(base);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 1.56), winMat);
    cabin.position.set(-0.2, 1.2, 0);
    g.add(cabin);
    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
    wGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.25, 0.85],
      [-1.25, -0.85],
      [1.25, 0.85],
      [1.25, -0.85],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
  }
  return g;
}

/**
 * Builds the 1:1 Kakrail & Segunbagicha neighborhood from real OSM polygons & roads,
 * including the WALKABLE Kakrail Foot Overbridge (ref_2), the 18-story Peach & Blue Glass Tower,
 * the 11-story Cream Residential Tower behind Willes, Hotel Razmoni Isha Kha,
 * Mama's Jhalmuri/Tea Stall, Dhaka overhead cables, and animated Kakrail traffic!
 */
export function buildKakrailNeighborhood(
  scene: THREE.Scene,
  mats: CampusMaterials,
  collision: CollisionWorld,
  onShowInfo: (title: string, html: string) => void
): TrafficVehicle[] {
  const ctxGroup = new THREE.Group();
  ctxGroup.name = 'KakrailContext';
  scene.add(ctxGroup);

  // =========================================================================
  // 1. BASE DHAKA URBAN TERRAIN & KAKRAIL DUAL-CARRIAGEWAY ROAD
  // =========================================================================
  const worldGround = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: 0x8e8b84, roughness: 0.94 })
  );
  worldGround.rotation.x = -Math.PI / 2;
  worldGround.position.y = -0.02;
  worldGround.receiveShadow = true;
  ctxGroup.add(worldGround);

  // Primary Kakrail Road / Bir Uttam Samsul Alam Sarak running East-West in front of Willes (z = 46 to 71)
  const mainRoadNorth = new THREE.Mesh(new THREE.PlaneGeometry(420, 10.5), mats.asphalt);
  mainRoadNorth.rotation.x = -Math.PI / 2;
  mainRoadNorth.rotation.z = Math.PI / 2; // align dashed lane marks along X
  mainRoadNorth.position.set(10, 0.015, 52.2);
  mainRoadNorth.receiveShadow = true;
  ctxGroup.add(mainRoadNorth);

  const mainRoadSouth = new THREE.Mesh(new THREE.PlaneGeometry(420, 10.5), mats.asphalt);
  mainRoadSouth.rotation.x = -Math.PI / 2;
  mainRoadSouth.rotation.z = Math.PI / 2;
  mainRoadSouth.position.set(10, 0.015, 65.2);
  mainRoadSouth.receiveShadow = true;
  ctxGroup.add(mainRoadSouth);

  // Footpaths along North (Willes Gate) and South sides of Kakrail Road
  const northWalk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.16, 4.8), mats.sidewalk);
  northWalk.position.set(0, 0.08, 44.6);
  northWalk.receiveShadow = true;
  ctxGroup.add(northWalk);

  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.16, 4.4), mats.sidewalk);
  southWalk.position.set(0, 0.08, 72.5);
  southWalk.receiveShadow = true;
  ctxGroup.add(southWalk);

  // Iconic Dhaka Black-and-White Striped Road Median + Iron Railings + Solar Street Lamps (exact match to ref_2!)
  const medianLen = 280;
  const medianZ = 58.7;
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.85 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.85 });
  const curbGeo = new THREE.BoxGeometry(2.0, 0.26, 2.2);
  for (let mx = -130; mx <= 130; mx += 2.0) {
    const curb = new THREE.Mesh(curbGeo, Math.floor(mx / 2) % 2 === 0 ? whiteMat : blackMat);
    curb.position.set(mx, 0.13, medianZ);
    curb.receiveShadow = true;
    ctxGroup.add(curb);
  }
  // Median iron guardrail + solar twin-arm Dhaka street lamps (visible in ref_2!)
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(medianLen, 0.08, 0.08), mats.galvanizedSteel);
  railBar.position.set(0, 1.05, medianZ);
  ctxGroup.add(railBar);

  for (let lx = -110; lx <= 110; lx += 22) {
    if (Math.abs(lx - 7) < 5) continue; // leave clearance at overbridge pier
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 7.6, 8), mats.galvanizedSteel);
    pole.position.set(lx, 3.8, medianZ);
    ctxGroup.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.8), mats.galvanizedSteel);
    arm.position.set(lx, 7.3, medianZ);
    ctxGroup.add(arm);
    // Solar panel perched on top (just like ref_2!)
    const solar = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.06, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x1a3052, roughness: 0.25, metalness: 0.6 })
    );
    solar.position.set(lx, 7.85, medianZ);
    solar.rotation.x = 0.25;
    ctxGroup.add(solar);
    // Median shrubs
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), mats.foliageDark);
    shrub.position.set(lx + 6, 0.65, medianZ);
    ctxGroup.add(shrub);
  }

  // Secondary Real OSM Roads (Segunbagicha Road, Kakrail More Road, Petrol Pump Rd, Service Lanes)
  for (const rd of osmData.roads) {
    if (rd.bridge || rd.hw === 'footway') continue;
    const pts = rd.pts as [number, number][];
    // Skip main Kakrail Road centerlines already laid cleanly above
    if (rd.id === 300655365 || rd.id === 23243013) continue;
    const w = rd.hw === 'primary' ? 11.5 : rd.hw === 'tertiary' ? 8.0 : rd.hw === 'residential' ? 7.2 : 5.0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1.5) continue;
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(w, len + 0.6), mats.asphalt);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = -Math.atan2(x2 - x1, z2 - z1);
      seg.position.set((x1 + x2) / 2, 0.008, (z1 + z2) / 2);
      seg.receiveShadow = true;
      ctxGroup.add(seg);
    }
  }

  // Segunbagicha Road & Kakrail More Street Direction Signboard!
  const streetSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.1, 0.12),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('← SEGUNBAGICHA   |   KAKRAIL MORE →', 'Bir Uttam Samsul Alam Sarak • Dhaka-1000', '#0b6e4f', '#ffffff', '#ffffff'),
      roughness: 0.4,
    })
  );
  streetSign.position.set(-46, 4.2, 46.2);
  ctxGroup.add(streetSign);
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), mats.galvanizedSteel);
  sPole.position.set(-46, 2.2, 46.2);
  ctxGroup.add(sPole);

  // =========================================================================
  // 2. WALKABLE ICONIC KAKRAIL FOOT OVERBRIDGE (OSM way 941966398 + ref_2!)
  //    Spans z = 44.2 (North / Willes side) to z = 73.2 (South side) at x = +7.0!
  //    Deck elevation = 5.4m, fully walkable stairs on both ends!
  // =========================================================================
  const obX = 7.0;
  const obY = 5.4;
  const obMinZ = 44.2;
  const obMaxZ = 73.2;
  const obSpan = obMaxZ - obMinZ; // 29.0m
  const obMidZ = (obMinZ + obMaxZ) / 2; // 58.7
  const obW = 3.2;

  // Main elevated bridge deck + walkable surface
  const deck = new THREE.Mesh(new THREE.BoxGeometry(obW, 0.35, obSpan), mats.courtyardConcrete);
  deck.position.set(obX, obY - 0.17, obMidZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  ctxGroup.add(deck);
  collision.addFloor(obX - obW / 2, obX + obW / 2, obMinZ - 1.5, obMaxZ + 1.5, obY, 'Kakrail Foot Overbridge');

  // Heavy grey steel bridge girders & safety railings along both edges
  for (const side of [-1, 1]) {
    const sx = obX + side * (obW / 2 + 0.08);
    const girder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, obSpan), mats.corrugatedRoof);
    girder.position.set(sx, obY - 0.08, obMidZ);
    girder.castShadow = true;
    ctxGroup.add(girder);

    // Upper horizontal hand-railings
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, obSpan), mats.galvanizedSteel);
    railTop.position.set(sx, obY + 1.15, obMidZ);
    ctxGroup.add(railTop);
    const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, obSpan), mats.galvanizedSteel);
    railMid.position.set(sx, obY + 0.72, obMidZ);
    ctxGroup.add(railMid);

    // Collision guardrails on the overbridge so you don't fall off!
    collision.addWallBox(sx, obY + 0.7, obMidZ, 0.25, 1.4, obSpan - 3.6);

    // Signature hanging planter boxes & drooping Dhaka foliage along the bridge side (exact detail from ref_2!)
    for (let pz = obMinZ + 3.0; pz <= obMaxZ - 3.0; pz += 3.2) {
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 1.8), mats.gateCanopy);
      pot.position.set(sx + side * 0.26, obY + 0.12, pz);
      ctxGroup.add(pot);
      const plant = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 0),
        Math.round(pz) % 2 === 0 ? mats.foliageBright : new THREE.MeshStandardMaterial({ color: 0x8f7d42, roughness: 0.92 })
      );
      plant.position.set(sx + side * 0.34, obY + 0.16, pz);
      plant.scale.set(0.7, 1.1, 1.6);
      ctxGroup.add(plant);
    }
  }

  // Curved Arched Corrugated Grey Tunnel Roof OVERHEAD over the entire Foot Overbridge (exact match to ref_2!)
  const obRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(obW * 0.62, obW * 0.62, obSpan + 1.2, 18, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xb7bec6,
      roughness: 0.52,
      metalness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  obRoof.rotation.x = Math.PI / 2;
  obRoof.position.set(obX, obY + 2.35, obMidZ);
  obRoof.castShadow = true;
  ctxGroup.add(obRoof);

  // Roof rib arches & support stanchions
  for (let rz = obMinZ; rz <= obMaxZ; rz += 3.6) {
    for (const side of [-1, 1]) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1), mats.galvanizedSteel);
      stanchion.position.set(obX + side * (obW / 2), obY + 1.15, rz);
      ctxGroup.add(stanchion);
    }
  }

  // Green Dhaka road signage mounted on the bridge side (ref_2!)
  const obSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.05, 3.2),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('WILLES LITTLE FLOWER', 'Kakrail Crossing • Use Foot Overbridge', '#0c7c48', '#ffffff', '#ffffff'),
      roughness: 0.38,
    })
  );
  obSign.position.set(obX - obW / 2 - 0.25, obY + 0.85, obMinZ + 4.5);
  ctxGroup.add(obSign);

  // Steel H-Column Support Piers on North curb, Center Median, and South curb
  for (const pierZ of [obMinZ + 1.2, medianZ, obMaxZ - 1.2]) {
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.48, obY, 0.48), mats.corrugatedRoof);
      pier.position.set(obX + side * 1.35, obY / 2, pierZ);
      pier.castShadow = true;
      ctxGroup.add(pier);
    }
  }

  // WALKABLE NORTH STAIRCASE (goes West from x = +7.0 down to x = -4.5 right beside Willes Main Gate! OSM way 941966397)
  const buildBridgeStairs = (
    startX: number,
    endX: number,
    zCenter: number,
    yStart: number,
    yEnd: number
  ) => {
    const steps = 26;
    const minX = Math.min(startX, endX);
    const maxX = Math.max(startX, endX);
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const sx = THREE.MathUtils.lerp(startX, endX, t);
      const sy = THREE.MathUtils.lerp(yStart, yEnd, t);
      const step = new THREE.Mesh(new THREE.BoxGeometry((maxX - minX) / steps + 0.08, 0.2, 2.2), mats.corrugatedRoof);
      step.position.set(sx, sy - 0.1, zCenter);
      step.castShadow = true;
      step.receiveShadow = true;
      ctxGroup.add(step);
    }
    collision.addRamp(
      minX,
      maxX,
      zCenter - 1.25,
      zCenter + 1.25,
      'x',
      startX < endX ? yStart : yEnd,
      startX < endX ? yEnd : yStart,
      'Overbridge Stairs'
    );
  };

  // North stairs descend from x=+5.4 (y=5.4m) westward to x=-5.6 (y=0.1m) along z=44.6!
  buildBridgeStairs(5.6, -5.8, 44.6, obY, 0.08);
  // South stairs descend from x=+8.4 (y=5.4m) eastward to x=+19.8 (y=0.1m) along z=72.6!
  buildBridgeStairs(8.4, 19.8, 72.6, obY, 0.08);

  // =========================================================================
  // 3. MAMA'S STREET-SIDE JHALMURI / FUCHKA & TEA CART OUTSIDE MAIN GATE!
  // =========================================================================
  const cartX = -22.2;
  const cartZ = 44.8;
  const cart = new THREE.Group();
  cart.position.set(cartX, 0.16, cartZ);
  ctxGroup.add(cart);

  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.95, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x267352, roughness: 0.7 })
  );
  cartBody.position.y = 0.72;
  cartBody.castShadow = true;
  cart.add(cartBody);

  const cartCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.1, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x2c6db8, roughness: 0.75 })
  );
  cartCanopy.position.y = 2.15;
  cart.add(cartCanopy);

  for (const [px, pz] of [
    [-0.9, -0.5],
    [0.9, -0.5],
    [-0.9, 0.5],
    [0.9, 0.5],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), mats.woodDark);
    p.position.set(px, 1.45, pz);
    cart.add(p);
  }
  const cartGlass = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.48, 0.65), mats.glassWindow);
  cartGlass.position.set(0, 1.42, 0);
  cart.add(cartGlass);

  // Classic red & blue Dhaka plastic stools around Mama's cart
  for (const [sx, sz, col] of [
    [-1.4, 0.9, 0xc82828],
    [1.3, 0.8, 0x2262b5],
    [0.1, 1.35, 0xc82828],
  ]) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.24, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    stool.position.set(sx, 0.22, sz);
    cart.add(stool);
  }
  collision.addWallBox(cartX, 1.1, cartZ, 2.0, 2.2, 1.2);
  collision.addInteractable({
    id: 'mamas-cart',
    position: new THREE.Vector3(cartX, 1.2, cartZ + 1.0),
    radius: 3.0,
    prompt: "Visit Mama's Fuchka, Chotpoti & Jhalmuri Cart",
    onInteract: () =>
      onShowInfo(
        "Kakrail Gate Mama's Street Cart",
        `<p>No dismissal at Willes Little Flower is complete without stopping right outside the gate!</p>
         <ul>
           <li><strong>Extra-spicy Jhalmuri (ঝালমুড়ি)</strong> with chanachur &amp; mustard oil — ৳20</li>
           <li><strong>Crispy Fuchka &amp; Doi Fuchka (ফুচকা)</strong> — ৳40</li>
           <li><strong>Achar (জলপাই / তেঁতুল আচার)</strong> — ৳10</li>
           <li><strong>Tong Cha (মাল্টি-লেয়ার দুধ চা)</strong> — ৳15</li>
         </ul>`
      ),
  });

  // =========================================================================
  // 4. DHAKA OVERHEAD UTILITY POLES & CRISSCROSSING CABLES (exact ref_1 & ref_6!)
  // =========================================================================
  const cableMat = new THREE.LineBasicMaterial({ color: 0x16191e });
  const poleXs = [-45, -24.5, -1.5, 22, 48];
  for (let i = 0; i < poleXs.length; i++) {
    const px = poleXs[i];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 9.2, 8), mats.courtyardConcrete);
    pole.position.set(px, 4.6, 44.2);
    pole.castShadow = true;
    ctxGroup.add(pole);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), mats.darkSteel);
    crossBar.position.set(px, 8.2, 44.2);
    ctxGroup.add(crossBar);

    if (i < poleXs.length - 1) {
      const nextX = poleXs[i + 1];
      for (let c = 0; c < 4; c++) {
        const yOff = 7.1 + c * 0.34;
        const zOff = 44.2 + (c - 1.5) * 0.22;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(px, yOff, zOff),
          new THREE.Vector3((px + nextX) / 2, yOff - 0.85 - (c % 2) * 0.25, zOff),
          new THREE.Vector3(nextX, yOff, zOff)
        );
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)), cableMat);
        ctxGroup.add(line);
      }
    }
  }

  // Roadside shade trees along Kakrail Road (visible in ref_2!)
  for (const [tx, tz] of [
    [-42, 43.5],
    [-34, 73.8],
    [-12, 74.0],
    [28, 74.2],
    [42, 44.5],
    [-58, 73.5],
  ]) {
    const t = createTropicalTree(mats, 8.5, 3.8, Math.abs(tx) % 4 === 2);
    t.position.set(tx, 0, tz);
    ctxGroup.add(t);
  }

  // =========================================================================
  // 5. ALL 171 REAL 1:1 OPENSTREETMAP SURROUNDING KAKRAIL BUILDINGS!
  // =========================================================================
  // Authentic Dhaka urban palette textures (matching real photo colors!)
  const facadeBank = [
    new THREE.MeshStandardMaterial({ map: createDhakaTowerFacadeTexture('#e2d8c5', '#c8bba4', '#26384a', 4, 4), roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ map: createDhakaTowerFacadeTexture('#d2d8de', '#9aa6b4', '#243a52', 4, 4), roughness: 0.74 }),
    new THREE.MeshStandardMaterial({ map: createDhakaTowerFacadeTexture('#c99474', '#9e6848', '#223344', 4, 4), roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ map: createDhakaTowerFacadeTexture('#d9c89e', '#bda87a', '#2b3a48', 5, 4), roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ map: createDhakaTowerFacadeTexture('#bfc6cc', '#8894a0', '#1d3654', 4, 4), roughness: 0.72 }),
  ];

  // Hero texture 1: 18-story Peach/Terracotta & Blue-Glass Tower across Kakrail Road (way 226516698, seen on left of ref_2!)
  const peachTowerMat = new THREE.MeshStandardMaterial({
    map: createDhakaTowerFacadeTexture('#d59563', '#235c9c', '#2965a8', 4, 6),
    roughness: 0.48,
    metalness: 0.25,
  });

  // Hero texture 2: 11-story Cream-Yellow Residential Tower directly north of Willes Brick Wing (way 1097177336, seen in ref_3/5/7!)
  const northCreamTowerMat = new THREE.MeshStandardMaterial({
    map: createDhakaTowerFacadeTexture('#ead9a7', '#c7b480', '#2c3138', 5, 5),
    roughness: 0.76,
  });

  // Hero texture 3: Hotel Razmoni Isha Kha (way 298104426, 10 stories east of campus!)
  const razmoniMat = new THREE.MeshStandardMaterial({
    map: createDhakaTowerFacadeTexture('#d5d9df', '#2d5c8c', '#1e4266', 5, 5),
    roughness: 0.52,
    metalness: 0.2,
  });

  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.9 });

  for (const b of osmData.surrounding) {
    const pts = b.pts as [number, number][];
    if (pts.length < 3) continue;

    // Exclude anything overlapping inside the core Willes courtyard bounds
    const [cx, cz] = b.center;
    if (cx > -34 && cx < 38 && cz > -62 && cz < 40) continue;

    const shape = new THREE.Shape();
    pts.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();

    const h = Math.max(3.6, b.levels * 3.35);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);

    // Normalize side UVs into ~12m tiles so windows stay realistic 1:1 scale!
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 14, uv.getY(i) / 13.5);
    }

    let wallMat = facadeBank[b.id % facadeBank.length];
    if (b.id === 226516698) wallMat = peachTowerMat;
    else if (b.id === 1097177336) wallMat = northCreamTowerMat;
    else if (b.id === 298104426) wallMat = razmoniMat;

    const mesh = new THREE.Mesh(geo, [roofCapMat, wallMat]);
    // Cast shadows only for nearby hero buildings (saves shadow map GPU time!)
    const dist = Math.hypot(cx, cz);
    mesh.castShadow = dist < 115;
    mesh.receiveShadow = true;
    ctxGroup.add(mesh);

    // Add bounding collision for nearby street buildings (<110m)
    if (dist < 110) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of pts) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      collision.addWallMinMax(minX, maxX, 0, h, minZ, maxZ);
    }
  }

  // Landmark Rooftop Sign on Hotel Razmoni Isha Kha (`x = 65, z = 16, y = 34m`)
  const razSign = new THREE.Mesh(
    new THREE.BoxGeometry(14.0, 2.4, 0.25),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('HOTEL RAZMONI ISHA KHA', 'Kakrail, Dhaka', '#19355c', '#ffffff', '#f4c553'),
      emissive: 0x1a2c44,
      emissiveIntensity: 0.35,
    })
  );
  razSign.position.set(65.5, 35.0, 28.8);
  ctxGroup.add(razSign);

  // =========================================================================
  // 6. ANIMATED DHAKA TRAFFIC ON KAKRAIL ROAD (Rickshaws, CNGs, Buses, Cars!)
  // =========================================================================
  const vehicles: TrafficVehicle[] = [];
  const hoodColors = [0xc9252c, 0x168049, 0xd4961a, 0x265999, 0xa8286b];

  // Westbound lane (z = 49.6 to 54.4, dir = -1) & Eastbound lane (z = 62.6 to 67.6, dir = +1)
  const spawnList: { kind: 'rickshaw' | 'cng' | 'car' | 'bus'; laneZ: number; dir: 1 | -1; x: number; speed: number }[] = [
    { kind: 'rickshaw', laneZ: 49.4, dir: -1, x: -28, speed: 3.2 },
    { kind: 'rickshaw', laneZ: 49.6, dir: -1, x: 18, speed: 3.5 },
    { kind: 'rickshaw', laneZ: 49.4, dir: -1, x: 64, speed: 3.0 },
    { kind: 'cng', laneZ: 52.8, dir: -1, x: -6, speed: 7.5 },
    { kind: 'cng', laneZ: 53.0, dir: -1, x: 46, speed: 8.2 },
    { kind: 'car', laneZ: 55.2, dir: -1, x: -55, speed: 10.5 },
    { kind: 'bus', laneZ: 54.8, dir: -1, x: 88, speed: 7.2 },

    { kind: 'rickshaw', laneZ: 68.0, dir: 1, x: -44, speed: 3.3 },
    { kind: 'rickshaw', laneZ: 67.8, dir: 1, x: 12, speed: 3.6 },
    { kind: 'cng', laneZ: 64.6, dir: 1, x: -72, speed: 8.0 },
    { kind: 'cng', laneZ: 64.8, dir: 1, x: 32, speed: 7.6 },
    { kind: 'car', laneZ: 62.4, dir: 1, x: -16, speed: 10.8 },
    { kind: 'bus', laneZ: 63.0, dir: 1, x: -95, speed: 6.8 },
  ];

  spawnList.forEach((sp, idx) => {
    let vg: THREE.Group;
    if (sp.kind === 'rickshaw') vg = createDhakaRickshaw(hoodColors[idx % hoodColors.length]);
    else if (sp.kind === 'cng') vg = createDhakaCNG();
    else if (sp.kind === 'bus') vg = createDhakaVehicle(true, idx % 2 === 0 ? 0xc9352b : 0x2467a8);
    else vg = createDhakaVehicle(false, idx % 2 === 0 ? 0xebeef2 : 0x354354);

    vg.position.set(sp.x, 0.02, sp.laneZ);
    if (sp.dir === -1) vg.rotation.y = Math.PI;
    ctxGroup.add(vg);
    vehicles.push({
      group: vg,
      laneZ: sp.laneZ,
      dir: sp.dir,
      speed: sp.speed,
      minX: -140,
      maxX: 140,
    });
  });

  return vehicles;
}
