import * as THREE from 'three';
import { CollisionWorld } from '../engine/collision';
import { AnimatedFan } from './classrooms';
import { TrafficVehicle } from './kakrailContext';

export interface WalkerNPC {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  waypoints: THREE.Vector3[];
  currentIdx: number;
  speed: number;
  phase: number;
  isPlayerOfBall?: boolean;
}

export interface SeatedNPC {
  group: THREE.Group;
  head: THREE.Object3D;
  rightArm: THREE.Object3D;
  phase: number;
}

export interface TeacherNPC {
  group: THREE.Group;
  rightArm: THREE.Object3D;
  leftArm: THREE.Object3D;
  baseX: number;
  phase: number;
}

export interface LivingWorldController {
  update: (dt: number, elapsed: number, playerPos: THREE.Vector3, isMonsoon: boolean) => void;
  kickBall: (fromPos: THREE.Vector3, dir: THREE.Vector3) => void;
}

type CharacterRole = 'student_boy' | 'student_girl' | 'teacher' | 'guardian' | 'guard';

const SKIN_TONES = [0x9c6b49, 0x8a5b3b, 0xb07c58, 0x7a4e32, 0xa87450];
const BACKPACK_COLORS = [0x1c2530, 0x992626, 0x204d82, 0x266341, 0x5c367a];
const GUARDIAN_COLORS = [0xd6c7b2, 0x4b779e, 0x7c3448, 0x2e5b4e, 0x8f5b3c, 0x20242c];

/**
 * Creates a clean, proportioned, expressive 1:1 human figure
 * dressed in authentic Willes Little Flower uniform (white shirt + navy pants/skirt + navy tie + school bag!),
 * teacher formal attire, or Dhaka guardian/security guard attire.
 */
function createCharacter(
  role: CharacterRole,
  seed: number,
  seated = false
): {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Mesh;
} {
  const g = new THREE.Group();
  const scale = role.startsWith('student') ? 0.84 + (seed % 5) * 0.035 : 0.98 + (seed % 3) * 0.03;

  const skinMat = new THREE.MeshStandardMaterial({
    color: SKIN_TONES[seed % SKIN_TONES.length],
    roughness: 0.78,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.9 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.7 });

  let shirtColor = 0xf4f6f8; // Crisp Willes White Shirt!
  let pantColor = 0x1b2e4d;  // Authentic Willes Navy Blue Pants/Skirt!
  let hasTie = false;
  let hasBackpack = false;

  if (role === 'student_boy' || role === 'student_girl') {
    hasTie = true;
    hasBackpack = !seated && seed % 3 !== 0;
  } else if (role === 'teacher') {
    shirtColor = seed % 2 === 0 ? 0xd9e4f0 : 0x8c2d42;
    pantColor = seed % 2 === 0 ? 0x242933 : 0x6b2032;
  } else if (role === 'guard') {
    shirtColor = 0x5c7596;
    pantColor = 0x1d2636;
  } else {
    shirtColor = GUARDIAN_COLORS[seed % GUARDIAN_COLORS.length];
    pantColor = GUARDIAN_COLORS[(seed + 2) % GUARDIAN_COLORS.length];
  }

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82 });
  const pantMat = new THREE.MeshStandardMaterial({ color: pantColor, roughness: 0.85 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x17315c, roughness: 0.65 });

  // Hip-pivoted Legs (zero joint detachment during walk swing!)
  const legGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.72, 8);
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-0.095, seated ? 0.34 : 0.76, 0);
  rightLeg.position.set(0.095, seated ? 0.34 : 0.76, 0);

  const lLegMesh = new THREE.Mesh(legGeo, pantMat);
  lLegMesh.position.y = -0.36;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  const rLegMesh = new THREE.Mesh(legGeo, pantMat);
  rLegMesh.position.y = -0.36;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  if (seated) {
    leftLeg.rotation.x = -Math.PI / 2.2;
    rightLeg.rotation.x = -Math.PI / 2.2;
  } else {
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.22), shoeMat);
    lShoe.position.set(0, -0.73, 0.04);
    leftLeg.add(lShoe);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.22), shoeMat);
    rShoe.position.set(0, -0.73, 0.04);
    rightLeg.add(rShoe);
  }
  g.add(leftLeg, rightLeg);

  // Torso (White Willes Shirt / Uniform)
  const torsoY = seated ? 0.56 : 1.04;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.56, 0.21), shirtMat);
  torso.position.set(0, torsoY, 0);
  torso.castShadow = true;
  g.add(torso);

  // Navy skirt/frock flare for girls' Willes uniform
  if (role === 'student_girl' && !seated) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 12), pantMat);
    skirt.position.set(0, 0.68, 0);
    g.add(skirt);
  }

  // Navy School Tie + Embroidered Crest dot on chest pocket!
  if (hasTie) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.025), tieMat);
    tie.position.set(0, torsoY + 0.03, 0.115);
    g.add(tie);
    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(0.032, 8),
      new THREE.MeshStandardMaterial({ color: 0xc42126 })
    );
    badge.position.set(0.1, torsoY + 0.12, 0.112);
    g.add(badge);
  }

  // School Backpack
  if (hasBackpack) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.37, 0.13),
      new THREE.MeshStandardMaterial({ color: BACKPACK_COLORS[seed % BACKPACK_COLORS.length], roughness: 0.85 })
    );
    bag.position.set(0, torsoY, -0.165);
    bag.castShadow = true;
    g.add(bag);
  }

  // Shoulder-pivoted Arms (clean natural swing!)
  const armGeo = new THREE.CylinderGeometry(0.052, 0.044, 0.5, 8);
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  leftArm.position.set(-0.225, torsoY + 0.23, 0);
  rightArm.position.set(0.225, torsoY + 0.23, 0);

  const lArmMesh = new THREE.Mesh(armGeo, shirtMat);
  lArmMesh.position.y = -0.23;
  leftArm.add(lArmMesh);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 6, 6), skinMat);
  lHand.position.y = -0.49;
  leftArm.add(lHand);

  const rArmMesh = new THREE.Mesh(armGeo, shirtMat);
  rArmMesh.position.y = -0.23;
  rightArm.add(rArmMesh);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 6, 6), skinMat);
  rHand.position.y = -0.49;
  rightArm.add(rHand);

  if (seated) {
    leftArm.rotation.x = -0.82;
    rightArm.rotation.x = -0.9;
  }
  g.add(leftArm, rightArm);

  // Neck + Head + Hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.1, 8), skinMat);
  neck.position.set(0, torsoY + 0.31, 0);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), skinMat);
  head.position.set(0, torsoY + 0.43, 0);
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.142, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.02, -0.01);
  head.add(hair);

  g.scale.setScalar(scale);
  return { group: g, leftLeg, rightLeg, leftArm, rightArm, head };
}

/**
 * Spawns and animates the entire living Willes Little Flower School & College simulation:
 * - Seated students taking classes & teachers lecturing inside rooms
 * - Kids playing a live kickable football game on the central courtyard field
 * - Students strolling corridors, hanging out by the canteen & fountain garden
 * - Guardians & security guards at the Kakrail Main Gate
 * - Animated fountain droplets, waving Bangladesh flag, spinning ceiling fans, Kakrail traffic & optional Monsoon rain!
 */
export function buildLivingSchoolSimulation(
  scene: THREE.Scene,
  collision: CollisionWorld,
  fans: AnimatedFan[],
  teacherSpots: { pos: THREE.Vector3; rotY: number; roomNo: string }[],
  studentSeatTransforms: { pos: THREE.Vector3; rotY: number }[],
  flagMesh: THREE.Mesh,
  fountainOrigin: THREE.Vector3,
  traffic: TrafficVehicle[],
  courtyardMat: THREE.MeshStandardMaterial
): LivingWorldController {
  const simGroup = new THREE.Group();
  simGroup.name = 'LivingSchoolSimulation';
  scene.add(simGroup);

  const walkers: WalkerNPC[] = [];
  const seatedNpcs: SeatedNPC[] = [];
  const teachers: TeacherNPC[] = [];

  // 1. Lecturing Teachers in Active Classrooms
  teacherSpots.forEach((ts, idx) => {
    const ch = createCharacter('teacher', idx + 3, false);
    ch.group.position.copy(ts.pos);
    ch.group.rotation.y = ts.rotY;
    simGroup.add(ch.group);
    teachers.push({
      group: ch.group,
      rightArm: ch.rightArm,
      leftArm: ch.leftArm,
      baseX: ts.pos.x,
      phase: idx * 1.7,
    });
  });

  // 2. Seated Willes Students inside Classrooms
  studentSeatTransforms.forEach((st, idx) => {
    const ch = createCharacter(idx % 2 === 0 ? 'student_boy' : 'student_girl', idx + 11, true);
    ch.group.position.copy(st.pos);
    ch.group.rotation.y = st.rotY;
    simGroup.add(ch.group);
    seatedNpcs.push({
      group: ch.group,
      head: ch.head,
      rightArm: ch.rightArm,
      phase: idx * 0.9,
    });
  });

  // 3. Interactive Courtyard Football (kids play with it AND player can run up & kick it!)
  const ballPos = new THREE.Vector3(-7.0, 0.24, 11.0);
  const ballVel = new THREE.Vector3(2.2, 0, -1.5);
  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 128;
  ballCanvas.height = 64;
  const bctx = ballCanvas.getContext('2d')!;
  bctx.fillStyle = '#f5f5f5';
  bctx.fillRect(0, 0, 128, 64);
  bctx.fillStyle = '#1b1d22';
  for (let i = 0; i < 12; i++) {
    bctx.beginPath();
    bctx.arc((i * 23) % 128, ((i * 19) % 48) + 8, 7, 0, Math.PI * 2);
    bctx.fill();
  }
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  const football = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.55 })
  );
  football.position.copy(ballPos);
  football.castShadow = true;
  simGroup.add(football);

  // 6 Kids playing Football on the central Willes field!
  for (let p = 0; p < 6; p++) {
    const ch = createCharacter('student_boy', p + 40, false);
    const angle = (p / 6) * Math.PI * 2;
    ch.group.position.set(-7 + Math.cos(angle) * 6.5, 0, 10 + Math.sin(angle) * 7.5);
    simGroup.add(ch.group);
    walkers.push({
      group: ch.group,
      leftLeg: ch.leftLeg,
      rightLeg: ch.rightLeg,
      leftArm: ch.leftArm,
      rightArm: ch.rightArm,
      waypoints: [
        new THREE.Vector3(-7 + Math.cos(angle) * 6, 0, 10 + Math.sin(angle) * 7),
        new THREE.Vector3(-7 + Math.cos(angle + 1.4) * 5, 0, 10 + Math.sin(angle + 1.4) * 6),
      ],
      currentIdx: 0,
      speed: 2.3 + (p % 3) * 0.45,
      phase: p * 1.1,
      isPlayerOfBall: true,
    });
  }

  // 4. Strolling Campus Students, Guardians & Gate Security (exact lively vibe from ref_1, ref_3, ref_5!)
  const patrolRoutes: { role: CharacterRole; pts: [number, number, number][]; speed: number }[] = [
    // Students entering & walking courtyard
    { role: 'student_boy', pts: [[-13.5, 0, 46], [-13.0, 0, 34], [-18.0, 0, 20], [-14.0, 0, 2], [-18.5, 0, 28]], speed: 1.55 },
    { role: 'student_girl', pts: [[-12.0, 0, 45], [-10.0, 0, 32], [-1.0, 0, 18], [6.5, 0, 15], [-4.0, 0, 28]], speed: 1.42 },
    { role: 'student_boy', pts: [[6.8, 0, 19], [6.8, 0, 8], [2.5, 0, -4], [-4.0, 0, -6], [4.0, 0, 12]], speed: 1.6 },
    { role: 'student_girl', pts: [[-19.5, 0, 4], [-16.0, 0, -6], [-4.5, 0, -10], [4.0, 0, -9], [-12.0, 0, -2]], speed: 1.38 },
    // Students strolling the inner Fountain Garden
    { role: 'student_girl', pts: [[4.5, 0, -21], [10.5, 0, -26], [10.5, 0, -35], [-1.5, 0, -35], [-1.5, 0, -25]], speed: 1.3 },
    { role: 'student_boy', pts: [[-1.5, 0, -24], [4.5, 0, -22], [11.0, 0, -30], [4.5, 0, -38], [-2.0, 0, -32]], speed: 1.45 },
    // Students along the 12-story tower ground & 2nd floor corridors!
    { role: 'student_boy', pts: [[-23.2, 0, 14], [-23.2, 0, 32]], speed: 1.48 },
    { role: 'student_girl', pts: [[-23.2, 3.4, 15], [-23.2, 3.4, 34]], speed: 1.36 },
    // Students along Blue Building ground corridor
    { role: 'student_boy', pts: [[15.2, 0, -8], [15.2, 0, -28]], speed: 1.44 },
    // Guardians & parents chatting outside Main Gate & walking across courtyard (just like ref_1 & ref_3!)
    { role: 'guardian', pts: [[-17.0, 0, 44.5], [-10.5, 0, 44.8], [-7.5, 0, 44.4], [-15.0, 0, 44.6]], speed: 0.95 },
    { role: 'guardian', pts: [[-11.5, 0, 35], [-14.0, 0, 26], [-8.5, 0, 24], [-11.5, 0, 35]], speed: 1.05 },
    { role: 'guardian', pts: [[-2.0, 0, -14.5], [-14.0, 0, -14.5]], speed: 0.9 },
    { role: 'guardian', pts: [[-24.0, 0, 45.2], [-18.5, 0, 45.2]], speed: 0.85 },
    // Pedestrians crossing the Kakrail Foot Overbridge!
    { role: 'guardian', pts: [[7.0, 5.4, 45.5], [7.0, 5.4, 71.5]], speed: 1.32 },
    { role: 'student_boy', pts: [[7.0, 5.4, 71.0], [7.0, 5.4, 46.0]], speed: 1.55 },
  ];

  patrolRoutes.forEach((rt, idx) => {
    const ch = createCharacter(rt.role, idx + 70, false);
    const wps = rt.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    ch.group.position.copy(wps[0]);
    simGroup.add(ch.group);
    walkers.push({
      group: ch.group,
      leftLeg: ch.leftLeg,
      rightLeg: ch.rightLeg,
      leftArm: ch.leftArm,
      rightArm: ch.rightArm,
      waypoints: wps,
      currentIdx: 1 % wps.length,
      speed: rt.speed,
      phase: idx * 0.8,
    });
  });

  // Stationary Gate Security Guard & Canteen Mama & Jhalmuri Mama!
  const staticFolks: [CharacterRole, number, number, number, number][] = [
    ['guard', -8.3, 0, 40.6, 0.3],
    ['guard', -17.6, 0, 40.8, -0.4],
    ['guardian', 11.4, 0, 15.5, -Math.PI / 2], // Canteen Uncle behind counter
    ['guardian', -22.2, 0.16, 44.1, 0],        // Jhalmuri Mama outside gate!
    ['student_boy', 9.2, 0, 13.5, Math.PI / 2],
    ['student_girl', 9.4, 0, 17.5, Math.PI / 2],
  ];
  staticFolks.forEach(([role, x, y, z, ry], idx) => {
    const ch = createCharacter(role, idx + 120, false);
    ch.group.position.set(x, y, z);
    ch.group.rotation.y = ry;
    simGroup.add(ch.group);
  });

  // 5. Sparkling Animated Water Droplets for Willes Little Flower Fountain!
  const dropCount = 90;
  const dropGeo = new THREE.BufferGeometry();
  const dropPositions = new Float32Array(dropCount * 3);
  const dropAngles = new Float32Array(dropCount);
  const dropPhases = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropAngles[i] = (i / dropCount) * Math.PI * 2 + (i % 7) * 0.25;
    dropPhases[i] = Math.random();
  }
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));
  const fountainDrops = new THREE.Points(
    dropGeo,
    new THREE.PointsMaterial({
      color: 0xd8f3ff,
      size: 0.14,
      transparent: true,
      opacity: 0.88,
    })
  );
  simGroup.add(fountainDrops);

  // 6. Optional Dhaka Monsoon Rain Particles (3,200 crisp falling rain streaks!)
  const rainCount = 3200;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 90;
    rainPositions[i * 3 + 1] = Math.random() * 38;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcbe0f5,
    size: 0.16,
    transparent: true,
    opacity: 0.58,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  simGroup.add(rainPoints);

  // Save base flag vertex Zs for smooth wind-rippling Bangladesh flag
  const flagPosAttr = flagMesh.geometry.attributes.position as THREE.BufferAttribute;

  // Interactive kick helper
  const kickBall = (fromPos: THREE.Vector3, dir: THREE.Vector3) => {
    const d = ballPos.distanceTo(fromPos);
    if (d < 4.0) {
      ballVel.set(dir.x * 9.5, 0, dir.z * 9.5);
    }
  };

  // Register football as interactable so player can also press E to shoot!
  collision.addInteractable({
    id: 'courtyard-ball',
    position: ballPos,
    radius: 2.5,
    prompt: 'Kick the Football',
    onInteract: () => {
      const a = Math.random() * Math.PI * 2;
      ballVel.set(Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5);
    },
  });

  const tmpDir = new THREE.Vector3();

  return {
    kickBall,
    update(dt: number, elapsed: number, playerPos: THREE.Vector3, isMonsoon: boolean) {
      const clampedDt = Math.min(dt, 0.05);

      // A. Spin Classroom Ceiling Fans
      for (let i = 0; i < fans.length; i++) {
        fans[i].mesh.rotation.y += fans[i].speed * clampedDt;
      }

      // B. Ripple the Bangladesh National Flag in the Dhaka breeze
      for (let i = 0; i < flagPosAttr.count; i++) {
        const fx = flagPosAttr.getX(i);
        const wave = Math.sin(fx * 3.4 - elapsed * 5.2) * 0.12 * (fx / 2.1);
        flagPosAttr.setZ(i, wave);
      }
      flagPosAttr.needsUpdate = true;

      // C. Animate Willes Fountain Water Arcs
      for (let i = 0; i < dropCount; i++) {
        const t = (dropPhases[i] + elapsed * 0.95) % 1.0;
        const a = dropAngles[i];
        const rad = 0.12 + t * 1.65;
        const y = 2.25 + (t * 2.1 - t * t * 3.8);
        dropPositions[i * 3] = fountainOrigin.x + Math.cos(a) * rad;
        dropPositions[i * 3 + 1] = Math.max(0.55, y);
        dropPositions[i * 3 + 2] = fountainOrigin.z + Math.sin(a) * rad;
      }
      dropGeo.attributes.position.needsUpdate = true;

      // D. Animate Courtyard Football Physics + Player dribble touch!
      ballPos.x += ballVel.x * clampedDt;
      ballPos.z += ballVel.z * clampedDt;
      ballVel.multiplyScalar(Math.pow(0.28, clampedDt));

      // Keep football inside the central courtyard field (-18.5..+3.5, z = -3..+24)
      if (ballPos.x < -18.5) { ballPos.x = -18.5; ballVel.x = Math.abs(ballVel.x) * 0.7; }
      if (ballPos.x > 3.5) { ballPos.x = 3.5; ballVel.x = -Math.abs(ballVel.x) * 0.7; }
      if (ballPos.z < -3.0) { ballPos.z = -3.0; ballVel.z = Math.abs(ballVel.z) * 0.7; }
      if (ballPos.z > 24.5) { ballPos.z = 24.5; ballVel.z = -Math.abs(ballVel.z) * 0.7; }

      // Player walking into football kicks it forward smoothly!
      const pdx = ballPos.x - playerPos.x;
      const pdz = ballPos.z - playerPos.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 0.85 && playerPos.y < 1.2) {
        const inv = 1 / Math.max(0.05, pDist);
        ballVel.x = pdx * inv * 7.5;
        ballVel.z = pdz * inv * 7.5;
      }

      football.position.copy(ballPos);
      football.rotation.x += ballVel.z * clampedDt * 2.5;
      football.rotation.z -= ballVel.x * clampedDt * 2.5;

      // E. Animate Walking Students, Guardians & Football Kids
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        let target: THREE.Vector3;

        if (w.isPlayerOfBall) {
          // Kids chase or spread around the live courtyard football!
          const isChaser = i % 3 === Math.floor(elapsed / 3.5) % 3;
          if (isChaser) {
            target = ballPos;
            const dBall = w.group.position.distanceTo(ballPos);
            if (dBall < 0.9) {
              // Pass to another kid across the courtyard!
              const passAngle = (i * 2.1 + elapsed) % (Math.PI * 2);
              ballVel.set(Math.cos(passAngle) * 6.8, 0, Math.sin(passAngle) * 6.8);
            }
          } else {
            target = w.waypoints[w.currentIdx];
            if (w.group.position.distanceTo(target) < 0.8) {
              w.currentIdx = (w.currentIdx + 1) % w.waypoints.length;
            }
          }
        } else {
          target = w.waypoints[w.currentIdx];
          if (w.group.position.distanceTo(target) < 0.45) {
            w.currentIdx = (w.currentIdx + 1) % w.waypoints.length;
            target = w.waypoints[w.currentIdx];
          }
        }

        tmpDir.subVectors(target, w.group.position);
        tmpDir.y = 0;
        const dist = tmpDir.length();
        if (dist > 0.08) {
          tmpDir.divideScalar(dist);
          const step = Math.min(dist, w.speed * clampedDt);
          w.group.position.x += tmpDir.x * step;
          w.group.position.z += tmpDir.z * step;
          w.group.rotation.y = Math.atan2(tmpDir.x, tmpDir.z);

          const swing = Math.sin(elapsed * w.speed * 4.2 + w.phase) * 0.52;
          w.leftLeg.rotation.x = swing;
          w.rightLeg.rotation.x = -swing;
          w.leftArm.rotation.x = -swing * 0.7;
          w.rightArm.rotation.x = swing * 0.7;
        }
      }

      // F. Subtle Classroom Life (Teachers pacing/gesturing, students writing/nodding)
      for (const t of teachers) {
        t.group.position.x = t.baseX + Math.sin(elapsed * 0.7 + t.phase) * 0.75;
        t.rightArm.rotation.x = -0.8 + Math.sin(elapsed * 2.8 + t.phase) * 0.45;
        t.leftArm.rotation.x = -0.2 + Math.cos(elapsed * 1.9 + t.phase) * 0.25;
      }
      for (const s of seatedNpcs) {
        s.head.rotation.x = 0.12 + Math.sin(elapsed * 1.2 + s.phase) * 0.08;
        s.rightArm.rotation.x = -0.85 + Math.sin(elapsed * 4.5 + s.phase) * 0.07;
      }

      // G. Animate Kakrail Road Traffic (Rickshaws, CNGs, Buses, Cars!)
      for (const v of traffic) {
        v.group.position.x += v.dir * v.speed * clampedDt;
        if (v.dir === 1 && v.group.position.x > v.maxX) v.group.position.x = v.minX;
        if (v.dir === -1 && v.group.position.x < v.minX) v.group.position.x = v.maxX;
      }

      // H. Monsoon Rain Particles & Wet Glossy Courtyard Concrete
      rainPoints.visible = isMonsoon;
      if (isMonsoon) {
        courtyardMat.roughness = 0.26;
        courtyardMat.metalness = 0.14;
        const pos = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let ry = pos.getY(i) - 24 * clampedDt;
          if (ry < 0) ry = 36 + Math.random() * 4;
          pos.setY(i, ry);
        }
        pos.needsUpdate = true;
        rainPoints.position.set(playerPos.x, 0, playerPos.z);
      } else {
        courtyardMat.roughness = 0.86;
        courtyardMat.metalness = 0.03;
      }
    },
  };
}
