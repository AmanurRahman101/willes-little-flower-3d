import * as THREE from 'three';
import {
  createAsphaltPBR,
  createCourtyardPBR,
  createExposedBrickPBR,
  createGoldenWireMeshTexture,
  createPlasterPBR,
  createStackedStonePBR,
  heightCanvasToNormalTexture,
  wrapTex,
} from '../engine/pbr';
import {
  createBlueBuildingBannerTexture,
  createCanteenSignTexture,
  createCoachingBannerTexture,
  createMainGateSignTexture,
  createNoticeBoardTexture,
  createTerrazzoTexture,
  createWoodTexture,
} from '../engine/textures';

/**
 * Reddish-terracotta interlocking Dhaka footpath brick pavers (visible directly outside Willes Main Gate in ref_1!).
 */
function createGatePaverPBR(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const ac = document.createElement('canvas');
  ac.width = size;
  ac.height = size;
  const actx = ac.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  actx.fillStyle = '#5c524a';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, size, size);

  const pw = 32;
  const ph = 16;
  for (let row = 0; row < size / ph; row++) {
    const off = (row % 2) * (pw / 2);
    for (let col = -1; col < size / pw + 1; col++) {
      const x = col * pw + off;
      const y = row * ph;
      const t = Math.random();
      const greyTile = (row + col) % 7 === 0;
      const r = greyTile ? Math.floor(140 + t * 24) : Math.floor(148 + t * 34);
      const g = greyTile ? Math.floor(134 + t * 22) : Math.floor(104 + t * 24);
      const b = greyTile ? Math.floor(126 + t * 20) : Math.floor(92 + t * 20);
      actx.fillStyle = `rgb(${r},${g},${b})`;
      actx.fillRect(x + 1.5, y + 1.5, pw - 3, ph - 3);
      const hv = Math.floor(185 + t * 45);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x + 1.5, y + 1.5, pw - 3, ph - 3);
      const rv = Math.floor(185 + (1 - t) * 45);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 1.5, y + 1.5, pw - 3, ph - 3);
    }
  }

  // Dusty Dhaka footpath patina
  for (let i = 0; i < 35; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    const rad = 25 + Math.random() * 55;
    const gr = actx.createRadialGradient(gx, gy, 2, gx, gy, rad);
    gr.addColorStop(0, 'rgba(185, 174, 158, 0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = gr;
    actx.fillRect(0, 0, size, size);
  }

  return {
    map: wrapTex(ac, 14, 2, true),
    normalMap: heightCanvasToNormalTexture(hc, 2.5, 14, 2),
    roughnessMap: wrapTex(rc, 14, 2, false),
  };
}

/**
 * Smooth poured warm-grey Dhaka courtyard concrete (exact match to ref_3, ref_5, ref_7 — subtle joints, natural dust!).
 */
function createSmoothCourtyardPBR(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  return createCourtyardPBR(5, 7);
}

/**
 * Soft Ambient-Occlusion contact shadow strip texture (grounds every wall & step onto the courtyard!).
 */
function createContactAOTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(12, 14, 18, 0.42)');
  g.addColorStop(0.35, 'rgba(12, 14, 18, 0.16)');
  g.addColorStop(1, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export interface CampusMaterials {
  courtyardConcrete: THREE.MeshStandardMaterial;
  gatePaver: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
  interiorCeiling: THREE.MeshStandardMaterial;
  newTowerRed: THREE.MeshStandardMaterial;
  newTowerGrey: THREE.MeshStandardMaterial;
  newTowerMesh: THREE.MeshStandardMaterial;
  maroonPlaster: THREE.MeshStandardMaterial;
  whiteTrim: THREE.MeshStandardMaterial;
  bluePier: THREE.MeshStandardMaterial;
  blueSpandrel: THREE.MeshStandardMaterial;
  blueBanner: THREE.MeshStandardMaterial;
  exposedBrick: THREE.MeshStandardMaterial;
  rawConcrete: THREE.MeshStandardMaterial;
  gateStone: THREE.MeshStandardMaterial;
  gateCanopy: THREE.MeshStandardMaterial;
  gateSign: THREE.MeshStandardMaterial;
  gateYellowPaint: THREE.MeshStandardMaterial;
  gateWhitePaint: THREE.MeshStandardMaterial;
  gateWingCream: THREE.MeshStandardMaterial;
  coachingBanner: THREE.MeshStandardMaterial;
  canteenSign: THREE.MeshStandardMaterial;
  noticeBoard: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  galvanizedSteel: THREE.MeshStandardMaterial;
  corrugatedRoof: THREE.MeshStandardMaterial;
  whiteMarble: THREE.MeshStandardMaterial;
  crimsonSun: THREE.MeshStandardMaterial;
  reflectiveGlass: THREE.MeshPhysicalMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  darkInterior: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  warmLight: THREE.MeshStandardMaterial;
  contactAO: THREE.MeshBasicMaterial;
  acUnitWhite: THREE.MeshStandardMaterial;
}

export function createCampusMaterials(): CampusMaterials {
  const courtyard = createSmoothCourtyardPBR();
  const pavers = createGatePaverPBR();
  const asphalt = createAsphaltPBR();
  const brick = createExposedBrickPBR(4, 3);
  const stone = createStackedStonePBR(1, 2.5);
  const redPlaster = createPlasterPBR('#9e342b', 2, 2);
  const greyPlaster = createPlasterPBR('#cfd6dc', 2, 2);
  const maroonPlaster = createPlasterPBR('#722d2c', 3, 2);
  const bluePierPlaster = createPlasterPBR('#4c7fb4', 2, 2);
  const blueSpandrelPlaster = createPlasterPBR('#6f9ece', 2, 2);
  const rawConcrete = createPlasterPBR('#9b968e', 3, 2);
  const canopyPlaster = createPlasterPBR('#b98256', 2, 1);
  const creamPlaster = createPlasterPBR('#ded2ac', 2, 2);

  return {
    courtyardConcrete: new THREE.MeshStandardMaterial({
      map: courtyard.map,
      normalMap: courtyard.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: courtyard.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    }),
    gatePaver: new THREE.MeshStandardMaterial({
      map: pavers.map,
      normalMap: pavers.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: pavers.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      map: asphalt.map,
      normalMap: asphalt.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: asphalt.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    }),
    sidewalk: new THREE.MeshStandardMaterial({
      map: rawConcrete.map,
      normalMap: rawConcrete.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.9,
    }),
    grass: new THREE.MeshStandardMaterial({
      color: 0x3b6333,
      roughness: 0.95,
      metalness: 0.0,
    }),
    terrazzo: new THREE.MeshStandardMaterial({
      map: createTerrazzoTexture(),
      roughness: 0.34,
      metalness: 0.06,
    }),
    interiorWall: new THREE.MeshStandardMaterial({
      map: greyPlaster.map,
      normalMap: greyPlaster.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      color: 0xf4f2eb,
      roughness: 0.86,
    }),
    interiorCeiling: new THREE.MeshStandardMaterial({
      color: 0xf2f3f0,
      roughness: 0.92,
    }),
    newTowerRed: new THREE.MeshStandardMaterial({
      map: redPlaster.map,
      normalMap: redPlaster.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: redPlaster.roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    }),
    newTowerGrey: new THREE.MeshStandardMaterial({
      map: greyPlaster.map,
      normalMap: greyPlaster.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap: greyPlaster.roughnessMap,
      roughness: 0.82,
      metalness: 0.02,
    }),
    newTowerMesh: new THREE.MeshStandardMaterial({
      map: createGoldenWireMeshTexture(),
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.42,
      metalness: 0.62,
    }),
    maroonPlaster: new THREE.MeshStandardMaterial({
      map: maroonPlaster.map,
      normalMap: maroonPlaster.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: maroonPlaster.roughnessMap,
      roughness: 0.84,
      metalness: 0.02,
    }),
    whiteTrim: new THREE.MeshStandardMaterial({
      color: 0xedece6,
      roughness: 0.68,
      metalness: 0.03,
    }),
    bluePier: new THREE.MeshStandardMaterial({
      map: bluePierPlaster.map,
      normalMap: bluePierPlaster.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: bluePierPlaster.roughnessMap,
      roughness: 0.74,
      metalness: 0.04,
    }),
    blueSpandrel: new THREE.MeshStandardMaterial({
      map: blueSpandrelPlaster.map,
      normalMap: blueSpandrelPlaster.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.74,
      metalness: 0.04,
    }),
    blueBanner: new THREE.MeshStandardMaterial({
      map: createBlueBuildingBannerTexture(),
      roughness: 0.42,
      metalness: 0.06,
    }),
    exposedBrick: new THREE.MeshStandardMaterial({
      map: brick.map,
      normalMap: brick.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: brick.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
    rawConcrete: new THREE.MeshStandardMaterial({
      map: rawConcrete.map,
      normalMap: rawConcrete.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.88,
    }),
    gateStone: new THREE.MeshStandardMaterial({
      map: stone.map,
      normalMap: stone.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: stone.roughnessMap,
      roughness: 0.88,
      metalness: 0.03,
    }),
    gateCanopy: new THREE.MeshStandardMaterial({
      map: canopyPlaster.map,
      normalMap: canopyPlaster.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.72,
      metalness: 0.04,
    }),
    gateSign: new THREE.MeshStandardMaterial({
      map: createMainGateSignTexture(),
      roughness: 0.3,
      metalness: 0.06,
    }),
    gateYellowPaint: new THREE.MeshStandardMaterial({
      color: 0xdca71e,
      roughness: 0.38,
      metalness: 0.48,
    }),
    gateWhitePaint: new THREE.MeshStandardMaterial({
      color: 0xeeefe9,
      roughness: 0.42,
      metalness: 0.35,
    }),
    gateWingCream: new THREE.MeshStandardMaterial({
      map: creamPlaster.map,
      normalMap: creamPlaster.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.8,
    }),
    coachingBanner: new THREE.MeshStandardMaterial({
      map: createCoachingBannerTexture(),
      roughness: 0.5,
    }),
    canteenSign: new THREE.MeshStandardMaterial({
      map: createCanteenSignTexture(),
      roughness: 0.42,
    }),
    noticeBoard: new THREE.MeshStandardMaterial({
      map: createNoticeBoardTexture(),
      roughness: 0.74,
    }),
    woodDesk: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#8d582e', '#5e3516'),
      roughness: 0.54,
      metalness: 0.04,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#543219', '#351c0a'),
      roughness: 0.62,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.36,
      metalness: 0.78,
    }),
    galvanizedSteel: new THREE.MeshStandardMaterial({
      color: 0x9aa3ac,
      roughness: 0.38,
      metalness: 0.74,
    }),
    corrugatedRoof: new THREE.MeshStandardMaterial({
      color: 0x76808a,
      roughness: 0.48,
      metalness: 0.58,
    }),
    whiteMarble: new THREE.MeshStandardMaterial({
      color: 0xf0f1ec,
      roughness: 0.32,
      metalness: 0.05,
    }),
    crimsonSun: new THREE.MeshStandardMaterial({
      color: 0xc42026,
      roughness: 0.42,
      metalness: 0.04,
    }),
    reflectiveGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0b1520,
      roughness: 0.07,
      metalness: 0.24,
      reflectivity: 0.9,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
    clearGlass: new THREE.MeshPhysicalMaterial({
      color: 0x9fc4dc,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.38,
      reflectivity: 0.9,
    }),
    darkInterior: new THREE.MeshStandardMaterial({
      color: 0x181c21,
      roughness: 0.92,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x2278a8,
      roughness: 0.06,
      metalness: 0.1,
      reflectivity: 0.95,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    }),
    warmLight: new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffe4a8,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
    contactAO: new THREE.MeshBasicMaterial({
      map: createContactAOTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    acUnitWhite: new THREE.MeshStandardMaterial({
      color: 0xe3e5e8,
      roughness: 0.52,
      metalness: 0.25,
    }),
  };
}
