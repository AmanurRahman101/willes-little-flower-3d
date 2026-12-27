import * as THREE from 'three';
import {
  createAsphaltTexture,
  createBlueBuildingBannerTexture,
  createBlueBuildingTexture,
  createBrickHeritageTexture,
  createCanteenSignTexture,
  createCoachingBannerTexture,
  createCourtyardConcreteTexture,
  createMainGateSignTexture,
  createMaroonOfficeTexture,
  createNewTowerBayTextures,
  createNoticeBoardTexture,
  createSlidingGateTexture,
  createStackedStoneTexture,
  createTerrazzoTexture,
  createWoodTexture,
} from '../engine/textures';

export interface CampusMaterials {
  courtyardConcrete: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
  interiorCeiling: THREE.MeshStandardMaterial;
  newTowerFacade: THREE.MeshStandardMaterial;
  newTowerRed: THREE.MeshStandardMaterial;
  newTowerGrey: THREE.MeshStandardMaterial;
  maroonOfficeFacade: THREE.MeshStandardMaterial;
  maroonTrim: THREE.MeshStandardMaterial;
  blueBuildingFacade: THREE.MeshStandardMaterial;
  blueSolid: THREE.MeshStandardMaterial;
  blueBanner: THREE.MeshStandardMaterial;
  brickHeritage: THREE.MeshStandardMaterial;
  brickPlain: THREE.MeshStandardMaterial;
  gateStone: THREE.MeshStandardMaterial;
  gateCanopy: THREE.MeshStandardMaterial;
  gateSign: THREE.MeshStandardMaterial;
  gateSliding: THREE.MeshStandardMaterial;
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
  glassWindow: THREE.MeshPhysicalMaterial;
  water: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageBright: THREE.MeshStandardMaterial;
  treeBark: THREE.MeshStandardMaterial;
  warmLight: THREE.MeshStandardMaterial;
}

export function createCampusMaterials(): CampusMaterials {
  const courtyard = createCourtyardConcreteTexture();
  const newTower = createNewTowerBayTextures();
  const maroon = createMaroonOfficeTexture();
  const blue = createBlueBuildingTexture();
  const brickIvy = createBrickHeritageTexture(true);
  const brickClean = createBrickHeritageTexture(false);
  const stone = createStackedStoneTexture();

  return {
    courtyardConcrete: new THREE.MeshStandardMaterial({
      map: courtyard.map,
      bumpMap: courtyard.bumpMap,
      bumpScale: 0.04,
      roughness: 0.86,
      metalness: 0.03,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      map: createAsphaltTexture(),
      roughness: 0.88,
      metalness: 0.05,
    }),
    sidewalk: new THREE.MeshStandardMaterial({
      color: 0xc2beb5,
      roughness: 0.9,
      metalness: 0.02,
    }),
    grass: new THREE.MeshStandardMaterial({
      color: 0x3b6f37,
      roughness: 0.94,
      metalness: 0.0,
    }),
    terrazzo: new THREE.MeshStandardMaterial({
      map: createTerrazzoTexture(),
      roughness: 0.42,
      metalness: 0.08,
    }),
    interiorWall: new THREE.MeshStandardMaterial({
      color: 0xe6e4dc,
      roughness: 0.85,
      metalness: 0.02,
    }),
    interiorCeiling: new THREE.MeshStandardMaterial({
      color: 0xf2f3f0,
      roughness: 0.9,
    }),
    newTowerFacade: new THREE.MeshStandardMaterial({
      map: newTower.map,
      bumpMap: newTower.bumpMap,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.08,
    }),
    newTowerRed: new THREE.MeshStandardMaterial({
      color: 0xa13026,
      roughness: 0.68,
      metalness: 0.06,
    }),
    newTowerGrey: new THREE.MeshStandardMaterial({
      color: 0xcfd6dd,
      roughness: 0.78,
      metalness: 0.03,
    }),
    maroonOfficeFacade: new THREE.MeshStandardMaterial({
      map: maroon.map,
      bumpMap: maroon.bumpMap,
      bumpScale: 0.05,
      roughness: 0.76,
      metalness: 0.04,
    }),
    maroonTrim: new THREE.MeshStandardMaterial({
      color: 0x7b2c2a,
      roughness: 0.78,
    }),
    blueBuildingFacade: new THREE.MeshStandardMaterial({
      map: blue.map,
      bumpMap: blue.bumpMap,
      bumpScale: 0.06,
      roughness: 0.65,
      metalness: 0.08,
    }),
    blueSolid: new THREE.MeshStandardMaterial({
      color: 0x4579ae,
      roughness: 0.7,
      metalness: 0.05,
    }),
    blueBanner: new THREE.MeshStandardMaterial({
      map: createBlueBuildingBannerTexture(),
      roughness: 0.5,
      metalness: 0.05,
    }),
    brickHeritage: new THREE.MeshStandardMaterial({
      map: brickIvy.map,
      bumpMap: brickIvy.bumpMap,
      bumpScale: 0.09,
      roughness: 0.88,
      metalness: 0.02,
    }),
    brickPlain: new THREE.MeshStandardMaterial({
      map: brickClean.map,
      bumpMap: brickClean.bumpMap,
      bumpScale: 0.09,
      roughness: 0.88,
      metalness: 0.02,
    }),
    gateStone: new THREE.MeshStandardMaterial({
      map: stone.map,
      bumpMap: stone.bumpMap,
      bumpScale: 0.11,
      roughness: 0.86,
      metalness: 0.04,
    }),
    gateCanopy: new THREE.MeshStandardMaterial({
      color: 0xc68b59,
      roughness: 0.66,
      metalness: 0.08,
    }),
    gateSign: new THREE.MeshStandardMaterial({
      map: createMainGateSignTexture(),
      roughness: 0.36,
      metalness: 0.08,
    }),
    gateSliding: new THREE.MeshStandardMaterial({
      map: createSlidingGateTexture(),
      roughness: 0.45,
      metalness: 0.55,
    }),
    gateWingCream: new THREE.MeshStandardMaterial({
      color: 0xe3d6ad,
      roughness: 0.76,
    }),
    coachingBanner: new THREE.MeshStandardMaterial({
      map: createCoachingBannerTexture(),
      roughness: 0.55,
    }),
    canteenSign: new THREE.MeshStandardMaterial({
      map: createCanteenSignTexture(),
      roughness: 0.45,
    }),
    noticeBoard: new THREE.MeshStandardMaterial({
      map: createNoticeBoardTexture(),
      roughness: 0.72,
    }),
    woodDesk: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#966133', '#6c3f1c'),
      roughness: 0.62,
      metalness: 0.04,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#5c381c', '#3d220e'),
      roughness: 0.68,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x262c33,
      roughness: 0.44,
      metalness: 0.72,
    }),
    galvanizedSteel: new THREE.MeshStandardMaterial({
      color: 0x9aa3ad,
      roughness: 0.42,
      metalness: 0.68,
    }),
    corrugatedRoof: new THREE.MeshStandardMaterial({
      color: 0x7b858f,
      roughness: 0.55,
      metalness: 0.52,
    }),
    whiteMarble: new THREE.MeshStandardMaterial({
      color: 0xf1f2ee,
      roughness: 0.38,
      metalness: 0.04,
    }),
    crimsonSun: new THREE.MeshStandardMaterial({
      color: 0xc92228,
      roughness: 0.45,
      metalness: 0.04,
    }),
    glassWindow: new THREE.MeshPhysicalMaterial({
      color: 0x7da4c4,
      roughness: 0.14,
      metalness: 0.1,
      transmission: 0.38,
      transparent: true,
      opacity: 0.62,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x2e88b8,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: 0x2a5c28,
      roughness: 0.86,
    }),
    foliageBright: new THREE.MeshStandardMaterial({
      color: 0x438234,
      roughness: 0.82,
    }),
    treeBark: new THREE.MeshStandardMaterial({
      color: 0x4e3928,
      roughness: 0.94,
    }),
    warmLight: new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  };
}
