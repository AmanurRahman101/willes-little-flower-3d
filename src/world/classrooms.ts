import * as THREE from 'three';
import { CollisionWorld } from '../engine/collision';
import { createClassroomBoardTexture, createSignTexture } from '../engine/textures';
import { CampusMaterials } from './materials';

export interface AnimatedFan {
  mesh: THREE.Group;
  speed: number;
}

export interface SeatSpot {
  id: string;
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  label: string;
}

export interface ClassroomSpec {
  roomNo: string;
  title: string;
  /** Center of room in world X, Z */
  cx: number;
  cz: number;
  /** Floor elevation Y */
  floorY: number;
  width: number;  // X extent
  depth: number;  // Z extent
  height: number; // ~3.4m
  /** Which side has the open doorway into the corridor */
  doorSide: 'east' | 'west' | 'south' | 'north';
  boardVariant: number;
  isLab?: boolean;
  /** Spawn seated students + lecturing teacher inside? */
  occupied?: boolean;
}

export interface ClassroomBuildResult {
  fans: AnimatedFan[];
  seats: SeatSpot[];
  teacherSpots: { pos: THREE.Vector3; rotY: number; roomNo: string }[];
  studentSeatTransforms: { pos: THREE.Vector3; rotY: number }[];
}

/**
 * Builds a realistic, fully walkable Bangladeshi school classroom or science lab:
 * terrazzo floor, pale cream + blue-dado walls, wooden benches with books,
 * chalk/whiteboard with real lessons, spinning 3-blade ceiling fans, fluorescent tube lights,
 * teacher dais, room plaque, and interactive seat spots.
 */
export function buildWalkableClassroom(
  parent: THREE.Group,
  mats: CampusMaterials,
  collision: CollisionWorld,
  spec: ClassroomSpec,
  onSitSeat: (seat: SeatSpot) => void
): ClassroomBuildResult {
  const { cx, cz, floorY, width, depth, height, doorSide, roomNo, title, boardVariant, isLab } = spec;
  const g = new THREE.Group();
  g.position.set(cx, floorY, cz);
  parent.add(g);

  const fans: AnimatedFan[] = [];
  const seats: SeatSpot[] = [];
  const teacherSpots: { pos: THREE.Vector3; rotY: number; roomNo: string }[] = [];
  const studentSeatTransforms: { pos: THREE.Vector3; rotY: number }[] = [];

  const hw = width / 2;
  const hd = depth / 2;
  const wallT = 0.22;

  // Floor (terrazzo mosaic)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), mats.terrazzo);
  floor.position.set(0, -0.07, 0);
  floor.receiveShadow = true;
  g.add(floor);
  collision.addFloor(cx - hw, cx + hw, cz - hd, cz + hd, floorY, `Room ${roomNo}`);

  // Ceiling
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), mats.interiorCeiling);
  ceil.position.set(0, height - 0.07, 0);
  g.add(ceil);

  // Helper to build a wall with optional open doorway (1.55m wide, 2.25m tall)
  const addWall = (
    side: 'north' | 'south' | 'east' | 'west',
    hasDoor: boolean
  ) => {
    const isZWall = side === 'north' || side === 'south';
    const len = isZWall ? width : depth;
    const zPos = side === 'north' ? -hd + wallT / 2 : side === 'south' ? hd - wallT / 2 : 0;
    const xPos = side === 'west' ? -hw + wallT / 2 : side === 'east' ? hw - wallT / 2 : 0;

    const addSeg = (offsetAlong: number, segLen: number, yBot: number, segH: number, collide = true) => {
      const geo = isZWall
        ? new THREE.BoxGeometry(segLen, segH, wallT)
        : new THREE.BoxGeometry(wallT, segH, segLen);
      const mesh = new THREE.Mesh(geo, mats.interiorWall);
      if (isZWall) {
        mesh.position.set(offsetAlong, yBot + segH / 2, zPos);
        if (collide) {
          collision.addWallBox(cx + offsetAlong, floorY + yBot + segH / 2, cz + zPos, segLen, segH, wallT);
        }
      } else {
        mesh.position.set(xPos, yBot + segH / 2, offsetAlong);
        if (collide) {
          collision.addWallBox(cx + xPos, floorY + yBot + segH / 2, cz + offsetAlong, wallT, segH, segLen);
        }
      }
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      g.add(mesh);
    };

    if (!hasDoor) {
      addSeg(0, len, 0, height, true);
    } else {
      const doorW = 1.65;
      const doorH = 2.3;
      const doorCenter = -len * 0.24; // offset toward front/board
      const leftLen = len / 2 + doorCenter - doorW / 2;
      const rightLen = len / 2 - (doorCenter + doorW / 2);
      if (leftLen > 0.1) addSeg(-len / 2 + leftLen / 2, leftLen, 0, height, true);
      if (rightLen > 0.1) addSeg(len / 2 - rightLen / 2, rightLen, 0, height, true);
      // Lintel above door
      addSeg(doorCenter, doorW, doorH, height - doorH, false);

      // Wooden door frame & open wooden door leaf
      const frameMat = mats.woodDark;
      const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH - 0.05, doorW * 0.62), mats.woodDesk);
      if (isZWall) {
        openDoor.position.set(doorCenter - doorW / 2 + 0.05, doorH / 2, zPos + (side === 'north' ? 0.48 : -0.48));
      } else {
        openDoor.rotation.y = Math.PI / 2;
        openDoor.position.set(xPos + (side === 'west' ? 0.48 : -0.48), doorH / 2, doorCenter - doorW / 2 + 0.05);
      }
      g.add(openDoor);

      // Room number plaque outside door
      const plaqueTex = createSignTexture(`ROOM ${roomNo}`, title, '#193b6b', '#ffffff', '#f3c15b');
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(isZWall ? 0.85 : 0.04, 0.28, isZWall ? 0.04 : 0.85),
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
      );
      if (isZWall) {
        plaque.position.set(doorCenter, doorH + 0.34, zPos + (side === 'south' ? 0.15 : -0.15));
      } else {
        plaque.position.set(xPos + (side === 'east' ? 0.15 : -0.15), doorH + 0.34, doorCenter);
      }
      g.add(plaque);
      void frameMat;
    }
  };

  addWall('north', doorSide === 'north');
  addWall('south', doorSide === 'south');
  addWall('east', doorSide === 'east');
  addWall('west', doorSide === 'west');

  // Pale sky-blue lower dado paint stripe around walls (signature Dhaka school interior!)
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0xb7cde0, roughness: 0.82 });
  const dadoN = new THREE.Mesh(new THREE.BoxGeometry(width - 0.48, 1.12, 0.03), dadoMat);
  dadoN.position.set(0, 0.56, -hd + wallT + 0.02);
  g.add(dadoN);
  const dadoS = new THREE.Mesh(new THREE.BoxGeometry(width - 0.48, 1.12, 0.03), dadoMat);
  dadoS.position.set(0, 0.56, hd - wallT - 0.02);
  g.add(dadoS);

  // Blackboard / Whiteboard on the North wall (-Z)
  const boardTex = createClassroomBoardTexture(boardVariant);
  const boardW = Math.min(4.2, width - 1.6);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(boardW, 1.55, 0.07),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 })
  );
  board.position.set(0, 1.82, -hd + wallT + 0.06);
  g.add(board);

  // Teacher's wooden dais + desk near the North board
  const dais = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 0.14, 1.45), mats.woodDark);
  dais.position.set(0, 0.07, -hd + 1.0);
  dais.receiveShadow = true;
  g.add(dais);

  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.78, 0.65), mats.woodDesk);
  tDesk.position.set(0.85, 0.53, -hd + 1.18);
  tDesk.castShadow = true;
  g.add(tDesk);

  // Stack of red-checked exam khata papers on teacher's desk
  const khata = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.09, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.9 })
  );
  khata.position.set(0.72, 0.96, -hd + 1.18);
  g.add(khata);

  teacherSpots.push({
    pos: new THREE.Vector3(cx - 0.35, floorY + 0.14, cz - hd + 1.05),
    rotY: 0, // facing +Z toward students
    roomNo,
  });

  // Rows of classic Bangladeshi Wooden School Benches (or Science Lab Tables)
  const colXs = width >= 6.8 ? [-1.55, 1.55] : [-1.2, 1.2];
  const rowCount = depth >= 7.2 ? 4 : 3;
  const startZ = -hd + 2.65;
  const rowSpacing = 1.25;

  const bookColors = [0x265c99, 0xa82e2b, 0x2f7d47, 0xd49b28, 0x5d3d85];

  for (let r = 0; r < rowCount; r++) {
    const rz = startZ + r * rowSpacing;
    if (rz > hd - 0.95) break;

    for (let c = 0; c < colXs.length; c++) {
      const bx = colXs[c];

      if (isLab) {
        // Science lab table with dark granite top & glassware
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.84, 0.72), mats.woodDark);
        tbl.position.set(bx, 0.42, rz);
        tbl.castShadow = true;
        g.add(tbl);
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(2.16, 0.06, 0.78),
          new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.28 })
        );
        top.position.set(bx, 0.87, rz);
        g.add(top);

        // Conical flasks with colorful solutions
        const flaskCols = [0x38bdf8, 0x4ade80, 0xf43f5e, 0xfacc15];
        for (let f = 0; f < 3; f++) {
          const flask = new THREE.Mesh(
            new THREE.ConeGeometry(0.06, 0.18, 10),
            new THREE.MeshStandardMaterial({
              color: flaskCols[(r + c + f) % flaskCols.length],
              roughness: 0.15,
              transparent: true,
              opacity: 0.8,
            })
          );
          flask.position.set(bx - 0.55 + f * 0.52, 0.99, rz);
          g.add(flask);
        }
      } else {
        // Classic Bangladeshi wooden high-bench (desk) + low-bench (seat)
        const benchW = 1.85;
        // High desk top + legs + modesty panel
        const deskTop = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.05, 0.44), mats.woodDesk);
        deskTop.position.set(bx, 0.76, rz - 0.18);
        deskTop.castShadow = true;
        deskTop.receiveShadow = true;
        g.add(deskTop);

        const deskShelf = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.12, 0.03, 0.34), mats.woodDark);
        deskShelf.position.set(bx, 0.56, rz - 0.18);
        g.add(deskShelf);

        for (const side of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.4), mats.woodDark);
          leg.position.set(bx + side * (benchW / 2 - 0.08), 0.38, rz - 0.18);
          g.add(leg);
          const seatLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.28), mats.woodDark);
          seatLeg.position.set(bx + side * (benchW / 2 - 0.08), 0.22, rz + 0.28);
          g.add(seatLeg);
        }

        // Low wooden seat plank
        const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.045, 0.28), mats.woodDesk);
        seatPlank.position.set(bx, 0.45, rz + 0.28);
        seatPlank.castShadow = true;
        g.add(seatPlank);

        // Open textbook + notebook on desk
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.025, 0.22),
          new THREE.MeshStandardMaterial({
            color: bookColors[(r * 3 + c) % bookColors.length],
            roughness: 0.75,
          })
        );
        book.position.set(bx - 0.42, 0.8, rz - 0.18);
        book.rotation.y = (r % 2 === 0 ? 1 : -1) * 0.08;
        g.add(book);

        const page = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.02, 0.2),
          new THREE.MeshStandardMaterial({ color: 0xf6f5ee, roughness: 0.9 })
        );
        page.position.set(bx + 0.36, 0.795, rz - 0.16);
        g.add(page);

        // Record seated student spots (leave last-row right desk open for the player to sit!)
        const isPlayerDesk = r === rowCount - 1 && c === colXs.length - 1;
        if (spec.occupied && !isPlayerDesk) {
          studentSeatTransforms.push({
            pos: new THREE.Vector3(cx + bx - 0.42, floorY + 0.46, cz + rz + 0.26),
            rotY: Math.PI, // facing -Z toward blackboard
          });
          if ((r + c) % 2 === 0) {
            studentSeatTransforms.push({
              pos: new THREE.Vector3(cx + bx + 0.42, floorY + 0.46, cz + rz + 0.26),
              rotY: Math.PI,
            });
          }
        }

        if (isPlayerDesk) {
          const seat: SeatSpot = {
            id: `seat-${roomNo}`,
            position: new THREE.Vector3(cx + bx, floorY + 1.18, cz + rz + 0.25),
            lookAt: new THREE.Vector3(cx, floorY + 1.75, cz - hd + 0.5),
            label: `Room ${roomNo} (${title})`,
          };
          seats.push(seat);
          collision.addInteractable({
            id: seat.id,
            position: new THREE.Vector3(cx + bx, floorY + 0.85, cz + rz),
            radius: 2.3,
            prompt: `Sit at bench in Room ${roomNo} (${title})`,
            onInteract: () => onSitSeat(seat),
          });
        }
      }
    }
  }

  // Spinning 3-Blade White Ceiling Fans (authentic Bangladeshi classroom staple!)
  const fanPositions: [number, number][] = [
    [-width * 0.22, -depth * 0.14],
    [width * 0.22, -depth * 0.14],
    [-width * 0.22, depth * 0.22],
    [width * 0.22, depth * 0.22],
  ];
  const fanWhite = new THREE.MeshStandardMaterial({ color: 0xeff2f5, roughness: 0.4, metalness: 0.25 });

  for (const [fx, fz] of fanPositions) {
    // Downrod
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), fanWhite);
    rod.position.set(fx, height - 0.36, fz);
    g.add(rod);

    const spinner = new THREE.Group();
    spinner.position.set(fx, height - 0.62, fz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), fanWhite);
    spinner.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.014, 0.11), fanWhite);
      const a = (b / 3) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      blade.rotation.y = -a;
      spinner.add(blade);
    }
    g.add(spinner);
    fans.push({ mesh: spinner, speed: 6.5 + Math.random() * 2.2 });
  }

  // Glowing Ceiling Fluorescent Tube Lights
  for (const lz of [-depth * 0.25, depth * 0.18]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.045, 0.06), mats.warmLight);
    tube.position.set(0, height - 0.16, lz);
    g.add(tube);
  }

  // Subtle warm interior fill light for ground/second-floor featured rooms
  if (floorY < 4.0) {
    const roomLight = new THREE.PointLight(0xfff4de, 1.4, 11, 1.6);
    roomLight.position.set(0, height - 0.45, 0);
    g.add(roomLight);
  }

  return { fans, seats, teacherSpots, studentSeatTransforms };
}
