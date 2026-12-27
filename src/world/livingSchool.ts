import * as THREE from 'three';
import { CollisionWorld } from '../engine/collision';
import { AnimatedFan } from './classrooms';
import { TrafficVehicle } from './kakrailContext';

export interface LivingWorldController {
  update: (dt: number, elapsed: number, playerPos: THREE.Vector3, isMonsoon: boolean) => void;
}

/**
 * Environmental life & physics controller (zero toy characters — pure architectural realism!):
 * - Spinning classroom ceiling fans
 * - Wind-rippling Bangladesh national flag
 * - Sparkling Willes Little Flower Fountain water arcs
 * - Interactive kickable football resting in the central courtyard
 * - Smooth Kakrail Road vehicles
 * - Optional Dhaka Monsoon rain streaks & glossy wet courtyard concrete reflections!
 */
export function buildLivingSchoolSimulation(
  scene: THREE.Scene,
  collision: CollisionWorld,
  fans: AnimatedFan[],
  flagMesh: THREE.Mesh,
  fountainOrigin: THREE.Vector3,
  traffic: TrafficVehicle[],
  courtyardMat: THREE.MeshStandardMaterial
): LivingWorldController {
  const simGroup = new THREE.Group();
  simGroup.name = 'CampusEnvironmentDynamics';
  scene.add(simGroup);

  // 1. Kickable Football on the Central Courtyard Center Circle
  const ballPos = new THREE.Vector3(-7.0, 0.24, 10.0);
  const ballVel = new THREE.Vector3(0, 0, 0);
  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 128;
  ballCanvas.height = 64;
  const bctx = ballCanvas.getContext('2d')!;
  bctx.fillStyle = '#f2f2ee';
  bctx.fillRect(0, 0, 128, 64);
  bctx.fillStyle = '#1b1d22';
  for (let i = 0; i < 12; i++) {
    bctx.beginPath();
    bctx.arc((i * 23) % 128, ((i * 19) % 48) + 8, 6.5, 0, Math.PI * 2);
    bctx.fill();
  }
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  const football = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 20, 20),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.48 })
  );
  football.position.copy(ballPos);
  football.castShadow = true;
  simGroup.add(football);

  collision.addInteractable({
    id: 'courtyard-ball',
    position: ballPos,
    radius: 2.4,
    prompt: 'Kick Football across Courtyard',
    onInteract: () => {
      const a = Math.random() * Math.PI * 2;
      ballVel.set(Math.cos(a) * 9.0, 0, Math.sin(a) * 9.0);
    },
  });

  // 2. Sparkling Willes Fountain Water Arcs
  const dropCount = 130;
  const dropGeo = new THREE.BufferGeometry();
  const dropPositions = new Float32Array(dropCount * 3);
  const dropAngles = new Float32Array(dropCount);
  const dropPhases = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropAngles[i] = (i / dropCount) * Math.PI * 2 + (i % 7) * 0.22;
    dropPhases[i] = Math.random();
  }
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));
  const fountainDrops = new THREE.Points(
    dropGeo,
    new THREE.PointsMaterial({
      color: 0xdcf4ff,
      size: 0.11,
      transparent: true,
      opacity: 0.82,
    })
  );
  simGroup.add(fountainDrops);

  // 3. Dhaka Monsoon Rain Particles (3,600 crisp falling rain streaks)
  const rainCount = 3600;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 95;
    rainPositions[i * 3 + 1] = Math.random() * 40;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 95;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0xd0e2f5,
      size: 0.14,
      transparent: true,
      opacity: 0.52,
    })
  );
  rainPoints.visible = false;
  simGroup.add(rainPoints);

  const flagPosAttr = flagMesh.geometry.attributes.position as THREE.BufferAttribute;

  return {
    update(dt: number, elapsed: number, playerPos: THREE.Vector3, isMonsoon: boolean) {
      const clampedDt = Math.min(dt, 0.05);

      // Spin Classroom Ceiling Fans
      for (let i = 0; i < fans.length; i++) {
        fans[i].mesh.rotation.y += fans[i].speed * clampedDt;
      }

      // Wind-rippling Bangladesh National Flag
      for (let i = 0; i < flagPosAttr.count; i++) {
        const fx = flagPosAttr.getX(i);
        const wave = Math.sin(fx * 3.4 - elapsed * 5.0) * 0.12 * (fx / 2.1);
        flagPosAttr.setZ(i, wave);
      }
      flagPosAttr.needsUpdate = true;

      // Fountain Water Arcs
      for (let i = 0; i < dropCount; i++) {
        const t = (dropPhases[i] + elapsed * 0.95) % 1.0;
        const a = dropAngles[i];
        const rad = 0.1 + t * 1.65;
        const y = 2.25 + (t * 2.1 - t * t * 3.85);
        dropPositions[i * 3] = fountainOrigin.x + Math.cos(a) * rad;
        dropPositions[i * 3 + 1] = Math.max(0.55, y);
        dropPositions[i * 3 + 2] = fountainOrigin.z + Math.sin(a) * rad;
      }
      dropGeo.attributes.position.needsUpdate = true;

      // Kickable Football Physics
      ballPos.x += ballVel.x * clampedDt;
      ballPos.z += ballVel.z * clampedDt;
      ballVel.multiplyScalar(Math.pow(0.28, clampedDt));

      if (ballPos.x < -18.5) { ballPos.x = -18.5; ballVel.x = Math.abs(ballVel.x) * 0.7; }
      if (ballPos.x > 3.5) { ballPos.x = 3.5; ballVel.x = -Math.abs(ballVel.x) * 0.7; }
      if (ballPos.z < -3.0) { ballPos.z = -3.0; ballVel.z = Math.abs(ballVel.z) * 0.7; }
      if (ballPos.z > 24.5) { ballPos.z = 24.5; ballVel.z = -Math.abs(ballVel.z) * 0.7; }

      const pdx = ballPos.x - playerPos.x;
      const pdz = ballPos.z - playerPos.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 0.82 && playerPos.y < 1.2) {
        const inv = 1 / Math.max(0.05, pDist);
        ballVel.x = pdx * inv * 7.5;
        ballVel.z = pdz * inv * 7.5;
      }
      football.position.copy(ballPos);
      football.rotation.x += ballVel.z * clampedDt * 2.6;
      football.rotation.z -= ballVel.x * clampedDt * 2.6;

      // Kakrail Road Traffic
      for (const v of traffic) {
        v.group.position.x += v.dir * v.speed * clampedDt;
        if (v.dir === 1 && v.group.position.x > v.maxX) v.group.position.x = v.minX;
        if (v.dir === -1 && v.group.position.x < v.minX) v.group.position.x = v.maxX;
      }

      // Monsoon Rain & Wet Reflective Courtyard Concrete
      rainPoints.visible = isMonsoon;
      if (isMonsoon) {
        courtyardMat.roughness = 0.22;
        courtyardMat.metalness = 0.16;
        const pos = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let ry = pos.getY(i) - 25 * clampedDt;
          if (ry < 0) ry = 38 + Math.random() * 4;
          pos.setY(i, ry);
        }
        pos.needsUpdate = true;
        rainPoints.position.set(playerPos.x, 0, playerPos.z);
      } else {
        courtyardMat.roughness = 0.9;
        courtyardMat.metalness = 0.02;
      }
    },
  };
}
