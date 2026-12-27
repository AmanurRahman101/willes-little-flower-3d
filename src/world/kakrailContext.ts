import * as THREE from 'three';
import osmData from '../data/osmCampus.json';
import { CollisionWorld } from '../engine/collision';
import { createReflectiveDhakaFacadePBR } from '../engine/pbr';
import { createSignTexture } from '../engine/textures';
import { BotanicalFoliageFactory } from './foliage';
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
 * Cleanly sculpted Dhaka green Bajaj CNG auto-rickshaw (no blocky character figure).
 */
function createDhakaCNG(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const cngGreen = new THREE.MeshStandardMaterial({ color: 0x167844, roughness: 0.34, metalness: 0.38 });
  const darkRoof = new THREE.MeshStandardMaterial({ color: 0x1d2323, roughness: 0.82 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.88 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.68, 1.32), cngGreen);
  lower.position.set(0, 0.62, 0);
  lower.castShadow = true;
  g.add(lower);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 1.12), cngGreen);
  nose.position.set(1.3, 0.62, 0);
  g.add(nose);

  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), mats.warmLight);
  headlight.rotation.z = Math.PI / 2;
  headlight.position.set(1.55, 0.66, 0);
  g.add(headlight);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 1.14), mats.reflectiveGlass);
  windshield.position.set(1.12, 1.22, 0);
  windshield.rotation.z = 0.2;
  g.add(windshield);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 1.26), darkRoof);
  roof.position.set(-0.1, 1.32, 0);
  roof.castShadow = true;
  g.add(roof);

  const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.16, 14);
  wGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [[-0.85, 0.66], [-0.85, -0.66], [1.1, 0]]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.26, wz);
    g.add(w);
  }
  return g;
}

/**
 * Cleanly sculpted Dhaka city bus or glossy metallic sedan with reflective tinted glass.
 */
function createDhakaVehicle(isBus: boolean, colorHex: number, mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.9 });

  if (isBus) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.45, 2.38), bodyMat);
    body.position.set(0, 1.65, 0);
    body.castShadow = true;
    g.add(body);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.82, 2.42), mats.reflectiveGlass);
    strip.position.set(0, 2.1, 0);
    g.add(strip);
    const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 16);
    wGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-2.5, 1.16], [-2.5, -1.16], [2.5, 1.16], [2.5, -1.16]]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.46, wz);
      g.add(w);
    }
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.66, 1.74), bodyMat);
    base.position.set(0, 0.62, 0);
    base.castShadow = true;
    g.add(base);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 1.56), mats.reflectiveGlass);
    cabin.position.set(-0.2, 1.2, 0);
    cabin.castShadow = true;
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.52), bodyMat);
    roof.position.set(-0.22, 1.48, 0);
    g.add(roof);
    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
    wGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-1.28, 0.86], [-1.28, -0.86], [1.28, 0.86], [1.28, -0.86]]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
  }
  return g;
}

/**
 * Builds the 1:1 Photorealistic Kakrail & Segunbagicha Neighborhood directly from OSM polygons,
 * with HDR-reflective high-rise glass facades, walkable Kakrail Foot Overbridge with botanical hanging vines,
 * 18-story Peach & Blue Curtain-Wall Glass Tower (ref_2), 11-story Cream Residential Tower (ref_3/5/7),
 * Hotel Razmoni Isha Kha, black-and-white Dhaka median, solar streetlights, Mama's cart, and overhead cables!
 */
export function buildKakrailNeighborhood(
  scene: THREE.Scene,
  mats: CampusMaterials,
  foliage: BotanicalFoliageFactory,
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
    new THREE.PlaneGeometry(580, 580),
    new THREE.MeshStandardMaterial({ color: 0x807d76, roughness: 0.94 })
  );
  worldGround.rotation.x = -Math.PI / 2;
  worldGround.position.y = -0.025;
  worldGround.receiveShadow = true;
  ctxGroup.add(worldGround);

  // Dual carriageway Kakrail Road / Bir Uttam Samsul Alam Sarak
  const mainRoadNorth = new THREE.Mesh(new THREE.PlaneGeometry(420, 10.6), mats.asphalt);
  mainRoadNorth.rotation.x = -Math.PI / 2;
  mainRoadNorth.rotation.z = Math.PI / 2;
  mainRoadNorth.position.set(10, 0.015, 52.2);
  mainRoadNorth.receiveShadow = true;
  ctxGroup.add(mainRoadNorth);

  const mainRoadSouth = new THREE.Mesh(new THREE.PlaneGeometry(420, 10.6), mats.asphalt);
  mainRoadSouth.rotation.x = -Math.PI / 2;
  mainRoadSouth.rotation.z = Math.PI / 2;
  mainRoadSouth.position.set(10, 0.015, 65.2);
  mainRoadSouth.receiveShadow = true;
  ctxGroup.add(mainRoadSouth);

  // Concrete sidewalks along Kakrail Road
  const northWalk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.14, 4.8), mats.sidewalk);
  northWalk.position.set(0, 0.05, 44.6);
  northWalk.receiveShadow = true;
  ctxGroup.add(northWalk);

  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.16, 4.4), mats.sidewalk);
  southWalk.position.set(0, 0.08, 72.5);
  southWalk.receiveShadow = true;
  ctxGroup.add(southWalk);

  // Iconic Dhaka Black-and-White Striped Road Median + Slotted Metal Fence + Solar Street Lamps (ref_2!)
  const medianZ = 58.7;
  const whiteCurbMat = new THREE.MeshStandardMaterial({ color: 0xeaeae5, roughness: 0.84 });
  const blackCurbMat = new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.86 });
  const curbGeo = new THREE.BoxGeometry(2.0, 0.26, 2.2);
  for (let mx = -130; mx <= 130; mx += 2.0) {
    const curb = new THREE.Mesh(curbGeo, Math.floor(mx / 2) % 2 === 0 ? whiteCurbMat : blackCurbMat);
    curb.position.set(mx, 0.13, medianZ);
    curb.receiveShadow = true;
    ctxGroup.add(curb);
  }
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(260, 0.07, 0.07), mats.galvanizedSteel);
  railBar.position.set(0, 1.05, medianZ);
  ctxGroup.add(railBar);

  for (let lx = -110; lx <= 110; lx += 22) {
    if (Math.abs(lx - 7) < 5) continue;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 7.8, 10), mats.galvanizedSteel);
    pole.position.set(lx, 3.9, medianZ);
    pole.castShadow = true;
    ctxGroup.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.9), mats.galvanizedSteel);
    arm.position.set(lx, 7.45, medianZ);
    ctxGroup.add(arm);
    const solar = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.06, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x182d4d, roughness: 0.2, metalness: 0.72 })
    );
    solar.position.set(lx, 8.0, medianZ);
    solar.rotation.x = 0.26;
    ctxGroup.add(solar);
  }

  // Secondary Real OSM Roads (Segunbagicha Road, Kakrail More, Petrol Pump Road)
  for (const rd of osmData.roads) {
    if (rd.bridge || rd.hw === 'footway') continue;
    if (rd.id === 300655365 || rd.id === 23243013) continue;
    const pts = rd.pts as [number, number][];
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

  // Segunbagicha / Kakrail Road Green Signboard
  const streetSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.1, 0.12),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('← SEGUNBAGICHA   |   KAKRAIL MORE →', 'Bir Uttam Samsul Alam Sarak • Dhaka-1000', '#0a694b', '#ffffff', '#ffffff'),
      roughness: 0.36,
    })
  );
  streetSign.position.set(-46, 4.2, 46.2);
  ctxGroup.add(streetSign);
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 10), mats.galvanizedSteel);
  sPole.position.set(-46, 2.2, 46.2);
  ctxGroup.add(sPole);

  // =========================================================================
  // 2. WALKABLE ICONIC KAKRAIL FOOT OVERBRIDGE (OSM way 941966398 + exact ref_2!)
  // =========================================================================
  const obX = 7.0;
  const obY = 5.4;
  const obMinZ = 44.2;
  const obMaxZ = 73.2;
  const obSpan = obMaxZ - obMinZ;
  const obMidZ = (obMinZ + obMaxZ) / 2;
  const obW = 3.2;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(obW, 0.34, obSpan), mats.courtyardConcrete);
  deck.position.set(obX, obY - 0.17, obMidZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  ctxGroup.add(deck);
  collision.addFloor(obX - obW / 2, obX + obW / 2, obMinZ - 1.5, obMaxZ + 1.5, obY, 'Kakrail Foot Overbridge');

  for (const side of [-1, 1]) {
    const sx = obX + side * (obW / 2 + 0.08);
    // Steel structural I-beam girder along deck edge
    const girder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, obSpan), mats.corrugatedRoof);
    girder.position.set(sx, obY - 0.1, obMidZ);
    girder.castShadow = true;
    ctxGroup.add(girder);

    // Sleek galvanized tubular handrails (3 horizontal rails + vertical balusters)
    for (const ry of [0.55, 0.85, 1.15]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, obSpan), mats.galvanizedSteel);
      rail.position.set(sx, obY + ry, obMidZ);
      ctxGroup.add(rail);
    }
    collision.addWallBox(sx, obY + 0.7, obMidZ, 0.25, 1.4, obSpan - 3.6);

    // Authentic Hanging Planter Boxes + REAL Botanical Drooping Vines along both sides (exact ref_2!)
    for (let pz = obMinZ + 2.8; pz <= obMaxZ - 2.8; pz += 3.2) {
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 2.2), mats.rawConcrete);
      pot.position.set(sx + side * 0.26, obY + 0.14, pz);
      ctxGroup.add(pot);
      const vineSheet = foliage.createIvyCurtain(2.4, 1.45);
      vineSheet.position.set(sx + side * 0.44, obY - 0.18, pz);
      vineSheet.rotation.y = Math.PI / 2;
      ctxGroup.add(vineSheet);
    }
  }

  // Curved Arched Corrugated Silver-Grey Roof OVERHEAD + Steel Roof Ribs (exact ref_2!)
  const obRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(obW * 0.62, obW * 0.62, obSpan + 1.2, 22, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xbac2ca,
      roughness: 0.45,
      metalness: 0.52,
      side: THREE.DoubleSide,
    })
  );
  obRoof.rotation.x = Math.PI / 2;
  obRoof.position.set(obX, obY + 2.38, obMidZ);
  obRoof.castShadow = true;
  ctxGroup.add(obRoof);

  for (let rz = obMinZ; rz <= obMaxZ; rz += 3.6) {
    for (const side of [-1, 1]) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.38, 0.09), mats.galvanizedSteel);
      stanchion.position.set(obX + side * (obW / 2), obY + 1.19, rz);
      ctxGroup.add(stanchion);
    }
  }

  // Green Dhaka Traffic Signboard mounted on Overbridge side (ref_2!)
  const obSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.05, 3.2),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('WILLES LITTLE FLOWER', 'Kakrail Crossing • Use Foot Overbridge', '#0a7a46', '#ffffff', '#ffffff'),
      roughness: 0.36,
    })
  );
  obSign.position.set(obX - obW / 2 - 0.25, obY + 0.92, obMinZ + 4.5);
  ctxGroup.add(obSign);

  // Support Piers on curbs & median
  for (const pierZ of [obMinZ + 1.2, medianZ, obMaxZ - 1.2]) {
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, obY, 0.46), mats.corrugatedRoof);
      pier.position.set(obX + side * 1.35, obY / 2, pierZ);
      pier.castShadow = true;
      ctxGroup.add(pier);
    }
  }

  // Walkable Steel Staircases on North & South Ends of the Overbridge
  const buildBridgeStairs = (startX: number, endX: number, zCenter: number, yStart: number, yEnd: number) => {
    const steps = 26;
    const minX = Math.min(startX, endX);
    const maxX = Math.max(startX, endX);
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const sx = THREE.MathUtils.lerp(startX, endX, t);
      const sy = THREE.MathUtils.lerp(yStart, yEnd, t);
      const step = new THREE.Mesh(new THREE.BoxGeometry((maxX - minX) / steps + 0.08, 0.18, 2.2), mats.corrugatedRoof);
      step.position.set(sx, sy - 0.09, zCenter);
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
  buildBridgeStairs(5.6, -5.8, 44.6, obY, 0.08);
  buildBridgeStairs(8.4, 19.8, 72.6, obY, 0.08);

  // =========================================================================
  // 3. MAMA'S STREET-SIDE JHALMURI / FUCHKA & TEA CART OUTSIDE MAIN GATE
  // =========================================================================
  const cartX = -22.4;
  const cartZ = 44.8;
  const cart = new THREE.Group();
  cart.position.set(cartX, 0.14, cartZ);
  ctxGroup.add(cart);

  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.92, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x20684a, roughness: 0.58, metalness: 0.25 })
  );
  cartBody.position.y = 0.72;
  cartBody.castShadow = true;
  cart.add(cartBody);

  const cartCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 1.42),
    new THREE.MeshStandardMaterial({ color: 0x2862a8, roughness: 0.72 })
  );
  cartCanopy.position.y = 2.15;
  cartCanopy.castShadow = true;
  cart.add(cartCanopy);

  for (const [px, pz] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.5, 8), mats.woodDark);
    p.position.set(px, 1.45, pz);
    cart.add(p);
  }
  const cartGlass = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.46, 0.64), mats.clearGlass);
  cartGlass.position.set(0, 1.42, 0);
  cart.add(cartGlass);

  for (const [sx, sz, col] of [[-1.35, 0.88, 0xb82626], [1.28, 0.82, 0x2158a6], [0.08, 1.32, 0xb82626]]) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.23, 0.43, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
    );
    stool.position.set(sx, 0.215, sz);
    stool.castShadow = true;
    cart.add(stool);
  }
  collision.addWallBox(cartX, 1.1, cartZ, 2.0, 2.2, 1.2);
  collision.addInteractable({
    id: 'mamas-cart',
    position: new THREE.Vector3(cartX, 1.2, cartZ + 1.0),
    radius: 3.0,
    prompt: "Check Mama's Fuchka & Jhalmuri Cart",
    onInteract: () =>
      onShowInfo(
        "Kakrail Gate Mama's Street Cart",
        `<ul>
           <li><strong>Extra-spicy Jhalmuri (ঝালমুড়ি)</strong> — ৳20</li>
           <li><strong>Crispy Fuchka &amp; Doi Fuchka (ফুচকা)</strong> — ৳40</li>
           <li><strong>Achar (জলপাই / তেঁতুল আচার)</strong> — ৳10</li>
           <li><strong>Tong Milk Tea (দুধ চা)</strong> — ৳15</li>
         </ul>`
      ),
  });

  // =========================================================================
  // 4. DHAKA OVERHEAD UTILITY POLES & CRISSCROSSING CABLES + BOTANICAL TREES (ref_1, ref_2, ref_6!)
  // =========================================================================
  const cableMat = new THREE.LineBasicMaterial({ color: 0x14171c });
  const poleXs = [-45, -24.5, -1.5, 22, 48];
  for (let i = 0; i < poleXs.length; i++) {
    const px = poleXs[i];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 9.4, 10), mats.rawConcrete);
    pole.position.set(px, 4.7, 44.2);
    pole.castShadow = true;
    ctxGroup.add(pole);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.45), mats.darkSteel);
    crossBar.position.set(px, 8.3, 44.2);
    ctxGroup.add(crossBar);

    if (i < poleXs.length - 1) {
      const nextX = poleXs[i + 1];
      for (let c = 0; c < 5; c++) {
        const yOff = 6.95 + c * 0.32;
        const zOff = 44.2 + (c - 2) * 0.2;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(px, yOff, zOff),
          new THREE.Vector3((px + nextX) / 2, yOff - 0.85 - (c % 2) * 0.26, zOff),
          new THREE.Vector3(nextX, yOff, zOff)
        );
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), cableMat);
        ctxGroup.add(line);
      }
    }
  }

  // Lush Botanical Shade Trees along Kakrail Road (exact ref_2!)
  [
    [-42, 43.2],
    [-34, 74.2],
    [-12, 74.2],
    [28, 74.2],
    [42, 44.4],
    [-58, 73.8],
  ].forEach(([tx, tz], idx) => {
    const t = foliage.createTree(8.8, 4.1, idx % 3 === 1, idx + 40);
    t.position.set(tx, 0, tz);
    ctxGroup.add(t);
  });

  // =========================================================================
  // 5. ALL 171 REAL 1:1 OSM SURROUNDING KAKRAIL BUILDINGS WITH HDR-REFLECTIVE PBR FACADES!
  // =========================================================================
  const makeReflMat = (wall: string, accent: string, glass: string, cols = 4, rows = 4) => {
    const pbr = createReflectiveDhakaFacadePBR(wall, accent, glass, cols, rows);
    return new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      metalnessMap: pbr.metalnessMap,
      roughness: 1.0,
      metalness: 0.72,
    });
  };

  const facadeBank = [
    makeReflMat('#dfd5c3', '#c2b59d', '#1c2f42', 4, 4),
    makeReflMat('#cfd6dd', '#97a4b2', '#19324d', 4, 4),
    makeReflMat('#c48f6e', '#996547', '#1a2c3d', 4, 4),
    makeReflMat('#d9c89f', '#baa577', '#203140', 5, 4),
    makeReflMat('#bcc4cc', '#8793a0', '#162f4d', 4, 4),
  ];

  // Hero 1: 18-story Peach/Terracotta & Reflective Blue-Glass High-Rise across Kakrail Rd (way 226516698, ref_2!)
  const peachTowerMat = makeReflMat('#d2915e', '#b57445', '#1d5a9e', 4, 6);
  // Hero 2: 11-story Cream-Yellow Residential Tower directly behind Willes Brick Wings (way 1097177336, ref_3/5/7!)
  const northCreamTowerMat = makeReflMat('#e8d7a6', '#c9b682', '#232b34', 5, 5);
  // Hero 3: Hotel Razmoni Isha Kha (way 298104426, east of campus!)
  const razmoniMat = makeReflMat('#d5dae0', '#2b5887', '#1a3f66', 5, 5);

  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x86888c, roughness: 0.92 });

  for (const b of osmData.surrounding) {
    const pts = b.pts as [number, number][];
    if (pts.length < 3) continue;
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

    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 14, uv.getY(i) / 13.5);
    }

    let wallMat = facadeBank[b.id % facadeBank.length];
    if (b.id === 226516698) wallMat = peachTowerMat;
    else if (b.id === 1097177336) wallMat = northCreamTowerMat;
    else if (b.id === 298104426) wallMat = razmoniMat;

    const mesh = new THREE.Mesh(geo, [roofCapMat, wallMat]);
    const dist = Math.hypot(cx, cz);
    mesh.castShadow = dist < 115;
    mesh.receiveShadow = true;
    ctxGroup.add(mesh);

    // Extra 3D architectural realism for the 18-story Peach & Blue Curtain-Wall Tower across Kakrail Rd (ref_2!)
    if (b.id === 226516698) {
      const curtainGlass = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, h - 2, 1.2),
        new THREE.MeshPhysicalMaterial({
          color: 0x1a5696,
          roughness: 0.06,
          metalness: 0.35,
          reflectivity: 1.0,
          clearcoat: 1.0,
        })
      );
      curtainGlass.position.set(cx - 4.5, h / 2, cz - 13.0);
      ctxGroup.add(curtainGlass);
    }
    // Rooftop penthouse & parapet crown on the 11-story Cream Residential Tower behind Willes (ref_3/5/7!)
    if (b.id === 1097177336) {
      const pent = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, 7), mats.rawConcrete);
      pent.position.set(cx, h + 1.6, cz);
      ctxGroup.add(pent);
    }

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

  // Hotel Razmoni Isha Kha Illuminated Landmark Rooftop Sign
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
  // 6. CLEAN ANIMATED DHAKA TRAFFIC ON KAKRAIL ROAD (CNGs, Sedans, Buses)
  // =========================================================================
  const vehicles: TrafficVehicle[] = [];
  const spawnList: { kind: 'cng' | 'car' | 'bus'; laneZ: number; dir: 1 | -1; x: number; speed: number }[] = [
    { kind: 'cng', laneZ: 50.4, dir: -1, x: -34, speed: 6.8 },
    { kind: 'cng', laneZ: 50.6, dir: -1, x: 32, speed: 7.4 },
    { kind: 'car', laneZ: 54.4, dir: -1, x: -58, speed: 10.2 },
    { kind: 'bus', laneZ: 54.2, dir: -1, x: 85, speed: 6.8 },
    { kind: 'cng', laneZ: 66.8, dir: 1, x: -72, speed: 7.5 },
    { kind: 'cng', laneZ: 66.6, dir: 1, x: 26, speed: 7.1 },
    { kind: 'car', laneZ: 63.0, dir: 1, x: -22, speed: 10.5 },
    { kind: 'bus', laneZ: 63.2, dir: 1, x: -102, speed: 6.6 },
  ];

  spawnList.forEach((sp, idx) => {
    const vg =
      sp.kind === 'cng'
        ? createDhakaCNG(mats)
        : createDhakaVehicle(sp.kind === 'bus', sp.kind === 'bus' ? (idx % 2 === 0 ? 0xb83028 : 0x22609e) : (idx % 2 === 0 ? 0xe4e8ec : 0x2c3846), mats);

    vg.position.set(sp.x, 0.02, sp.laneZ);
    if (sp.dir === -1) vg.rotation.y = Math.PI;
    ctxGroup.add(vg);
    vehicles.push({
      group: vg,
      laneZ: sp.laneZ,
      dir: sp.dir,
      speed: sp.speed,
      minX: -145,
      maxX: 145,
    });
  });

  return vehicles;
}
