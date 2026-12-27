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
  cx: number;
  cz: number;
  floorY: number;
  width: number;
  depth: number;
  height: number;
  doorSide: 'east' | 'west' | 'south' | 'north';
  boardVariant: number;
  isLab?: boolean;
}

export interface ClassroomBuildResult {
  fans: AnimatedFan[];
  seats: SeatSpot[];
}

/**
 * Builds a realistic, richly detailed walkable Bangladeshi school classroom or science lab:
 * polished terrazzo mosaic floor, pale cream + sky-blue dado walls, recessed grilled windows,
 * tubular steel + varnished wood dual-seater school benches, textbooks & open khata notebooks,
 * blackboard/whiteboard with chalk tray & duster, wall clock, switchboard,
 * spinning 3-blade ceiling fans, fluorescent tube reflectors, and interactive seat spot.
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

  const hw = width / 2;
  const hd = depth / 2;
  const wallT = 0.22;

  // Polished Terrazzo Mosaic Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), mats.terrazzo);
  floor.position.set(0, -0.07, 0);
  floor.receiveShadow = true;
  g.add(floor);
  collision.addFloor(cx - hw, cx + hw, cz - hd, cz + hd, floorY, `Room ${roomNo}`);

  // Ceiling slab
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), mats.interiorCeiling);
  ceil.position.set(0, height - 0.07, 0);
  g.add(ceil);

  // Wall builder with open doorway or window bay
  const addWall = (side: 'north' | 'south' | 'east' | 'west', hasDoor: boolean) => {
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
        if (collide) collision.addWallBox(cx + offsetAlong, floorY + yBot + segH / 2, cz + zPos, segLen, segH, wallT);
      } else {
        mesh.position.set(xPos, yBot + segH / 2, offsetAlong);
        if (collide) collision.addWallBox(cx + xPos, floorY + yBot + segH / 2, cz + offsetAlong, wallT, segH, segLen);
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
      const doorCenter = -len * 0.24;
      const leftLen = len / 2 + doorCenter - doorW / 2;
      const rightLen = len / 2 - (doorCenter + doorW / 2);
      if (leftLen > 0.1) addSeg(-len / 2 + leftLen / 2, leftLen, 0, height, true);
      if (rightLen > 0.1) addSeg(len / 2 - rightLen / 2, rightLen, 0, height, true);
      addSeg(doorCenter, doorW, doorH, height - doorH, false);

      // Detailed paneled wooden door opened cleanly inward against wall
      const openDoor = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorH - 0.04, doorW * 0.56), mats.woodDesk);
      if (isZWall) {
        openDoor.position.set(doorCenter - doorW / 2 + 0.05, doorH / 2, zPos + (side === 'north' ? 0.45 : -0.45));
      } else {
        openDoor.rotation.y = Math.PI / 2;
        openDoor.position.set(xPos + (side === 'west' ? 0.45 : -0.45), doorH / 2, doorCenter - doorW / 2 + 0.05);
      }
      openDoor.castShadow = true;
      g.add(openDoor);

      // Room number plaque outside door
      const plaqueTex = createSignTexture(`ROOM ${roomNo}`, title, '#193b6b', '#ffffff', '#f3c15b');
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(isZWall ? 0.88 : 0.04, 0.28, isZWall ? 0.04 : 0.88),
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
      );
      if (isZWall) {
        plaque.position.set(doorCenter, doorH + 0.34, zPos + (side === 'south' ? 0.15 : -0.15));
      } else {
        plaque.position.set(xPos + (side === 'east' ? 0.15 : -0.15), doorH + 0.34, doorCenter);
      }
      g.add(plaque);

      // Classic white electrical switchboard right inside the doorway
      const swBoard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.18), mats.whiteTrim);
      if (!isZWall) {
        swBoard.position.set(xPos + (side === 'east' ? -0.13 : 0.13), 1.38, doorCenter + doorW / 2 + 0.32);
        g.add(swBoard);
      }
    }
  };

  addWall('north', doorSide === 'north');
  addWall('south', doorSide === 'south');
  addWall('east', doorSide === 'east');
  addWall('west', doorSide === 'west');

  // Pale sky-blue lower dado paint stripe + dark skirting baseboard around ALL 4 walls!
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0xb9cede, roughness: 0.8 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.7 });
  for (const [bx, bz, bw, bd] of [
    [0, -hd + wallT + 0.02, width - 0.48, 0.03],
    [0, hd - wallT - 0.02, width - 0.48, 0.03],
    [-hw + wallT + 0.02, 0, 0.03, depth - 0.48],
  ]) {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.12, bd), dadoMat);
    dado.position.set(bx, 0.58, bz);
    g.add(dado);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.01, 0.12, bd + 0.01), skirtMat);
    skirt.position.set(bx, 0.06, bz);
    g.add(skirt);
  }

  // Interior Window Framing & Grilled Glass along the outer wall opposite the doorway!
  const outerSide = doorSide === 'east' ? -1 : 1;
  const wx = outerSide * (hw - wallT - 0.04);
  for (const wz of [-2.2, 1.6]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.55, 2.35), mats.whiteTrim);
    winFrame.position.set(wx, 1.85, wz);
    g.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.38, 2.18), mats.reflectiveGlass);
    winGlass.position.set(wx, 1.85, wz);
    g.add(winGlass);
    const meshGrill = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 1.38), mats.newTowerMesh);
    meshGrill.rotation.y = outerSide === -1 ? Math.PI / 2 : -Math.PI / 2;
    meshGrill.position.set(wx - outerSide * 0.06, 1.85, wz);
    g.add(meshGrill);
  }

  // Blackboard / Whiteboard on North wall (-Z) + Chalk Tray + Duster + Wall Clock!
  const boardTex = createClassroomBoardTexture(boardVariant);
  const boardW = Math.min(4.4, width - 1.5);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(boardW, 1.58, 0.07),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.42 })
  );
  board.position.set(0, 1.82, -hd + wallT + 0.06);
  board.castShadow = true;
  g.add(board);

  const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(boardW - 0.1, 0.06, 0.14), mats.woodDark);
  chalkTray.position.set(0, 1.02, -hd + wallT + 0.12);
  g.add(chalkTray);
  const duster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.06), mats.woodDesk);
  duster.position.set(0.65, 1.07, -hd + wallT + 0.13);
  g.add(duster);

  // Round Analog Classroom Wall Clock above blackboard
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20),
    mats.whiteMarble
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(boardW / 2 + 0.42, 2.55, -hd + wallT + 0.04);
  g.add(clockFace);

  // Teacher's Raised Wooden Dais + Teacher's Desk & Chair
  const dais = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 0.14, 1.45), mats.woodDark);
  dais.position.set(0, 0.07, -hd + 1.0);
  dais.receiveShadow = true;
  g.add(dais);

  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.78, 0.66), mats.woodDesk);
  tDesk.position.set(0.85, 0.53, -hd + 1.18);
  tDesk.castShadow = true;
  g.add(tDesk);

  // Teacher chair behind desk
  const tChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), mats.woodDark);
  tChairSeat.position.set(0.85, 0.58, -hd + 0.72);
  const tChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.05), mats.woodDark);
  tChairBack.position.set(0.85, 0.84, -hd + 0.52);
  g.add(tChairSeat, tChairBack);

  const khata = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.9 })
  );
  khata.position.set(0.72, 0.96, -hd + 1.18);
  g.add(khata);

  // Rows of Authentic Tubular-Steel + Varnished-Wood Bangladeshi School Benches (or Granite Science Lab Tables)
  const colXs = width >= 6.8 ? [-1.58, 1.58] : [-1.22, 1.22];
  const rowCount = depth >= 7.2 ? 4 : 3;
  const startZ = -hd + 2.65;
  const rowSpacing = 1.28;
  const bookColors = [0x265c99, 0xa82e2b, 0x2f7d47, 0xd49b28, 0x5d3d85];

  for (let r = 0; r < rowCount; r++) {
    const rz = startZ + r * rowSpacing;
    if (rz > hd - 0.95) break;

    for (let c = 0; c < colXs.length; c++) {
      const bx = colXs[c];

      if (isLab) {
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.84, 0.74), mats.woodDark);
        tbl.position.set(bx, 0.42, rz);
        tbl.castShadow = true;
        g.add(tbl);
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(2.16, 0.06, 0.8),
          new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.2, metalness: 0.15 })
        );
        top.position.set(bx, 0.87, rz);
        g.add(top);

        const flaskCols = [0x38bdf8, 0x4ade80, 0xf43f5e, 0xfacc15];
        for (let f = 0; f < 3; f++) {
          const flask = new THREE.Mesh(
            new THREE.ConeGeometry(0.06, 0.19, 12),
            new THREE.MeshPhysicalMaterial({
              color: flaskCols[(r + c + f) % flaskCols.length],
              roughness: 0.12,
              transparent: true,
              opacity: 0.78,
            })
          );
          flask.position.set(bx - 0.55 + f * 0.52, 0.99, rz);
          g.add(flask);
        }
      } else {
        const benchW = 1.88;
        // Varnished hardwood desk top + under-desk book shelf
        const deskTop = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.045, 0.44), mats.woodDesk);
        deskTop.position.set(bx, 0.76, rz - 0.18);
        deskTop.castShadow = true;
        deskTop.receiveShadow = true;
        g.add(deskTop);

        const deskShelf = new THREE.Mesh(new THREE.BoxGeometry(benchW - 0.12, 0.03, 0.34), mats.woodDark);
        deskShelf.position.set(bx, 0.58, rz - 0.18);
        g.add(deskShelf);

        // Dark tubular steel frame legs + footrest crossbars!
        for (const side of [-1, 1]) {
          const lx = bx + side * (benchW / 2 - 0.1);
          const dLeg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.74, 0.04), mats.darkSteel);
          dLeg.position.set(lx, 0.37, rz - 0.32);
          const dLeg2 = dLeg.clone();
          dLeg2.position.z = rz - 0.04;
          const sLeg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), mats.darkSteel);
          sLeg.position.set(lx, 0.22, rz + 0.28);
          const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.64), mats.darkSteel);
          tieBar.position.set(lx, 0.14, rz - 0.02);
          g.add(dLeg, dLeg2, sLeg, tieBar);
        }

        // Low varnished wooden bench seat + backrest rail!
        const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.04, 0.28), mats.woodDesk);
        seatPlank.position.set(bx, 0.45, rz + 0.28);
        seatPlank.castShadow = true;
        g.add(seatPlank);

        const backRest = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.14, 0.03), mats.woodDesk);
        backRest.position.set(bx, 0.72, rz + 0.42);
        g.add(backRest);

        // Textbooks & open khata notebooks neatly placed on desks
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.026, 0.21),
          new THREE.MeshStandardMaterial({
            color: bookColors[(r * 3 + c) % bookColors.length],
            roughness: 0.72,
          })
        );
        book.position.set(bx - 0.44, 0.795, rz - 0.18);
        book.rotation.y = (r % 2 === 0 ? 1 : -1) * 0.09;
        g.add(book);

        const page = new THREE.Mesh(
          new THREE.BoxGeometry(0.27, 0.018, 0.19),
          new THREE.MeshStandardMaterial({ color: 0xf6f5ee, roughness: 0.88 })
        );
        page.position.set(bx + 0.36, 0.79, rz - 0.16);
        g.add(page);

        if (r === rowCount - 1 && c === colXs.length - 1) {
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
            radius: 2.4,
            prompt: `Sit at bench in Room ${roomNo} (${title})`,
            onInteract: () => onSitSeat(seat),
          });
        }
      }
    }
  }

  // Spinning 3-Blade White Ceiling Fans with Realistic Canopy Cones & Hubs
  const fanPositions: [number, number][] = [
    [-width * 0.22, -depth * 0.14],
    [width * 0.22, -depth * 0.14],
    [-width * 0.22, depth * 0.22],
    [width * 0.22, depth * 0.22],
  ];
  const fanWhite = new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.34, metalness: 0.3 });

  for (const [fx, fz] of fanPositions) {
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.09, 12), fanWhite);
    canopy.position.set(fx, height - 0.16, fz);
    g.add(canopy);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8), fanWhite);
    rod.position.set(fx, height - 0.38, fz);
    g.add(rod);

    const spinner = new THREE.Group();
    spinner.position.set(fx, height - 0.62, fz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.065, 16), fanWhite);
    spinner.add(hub);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.012, 0.11), fanWhite);
      const a = (b / 3) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
      blade.rotation.y = -a;
      blade.rotation.x = 0.09; // subtle aerodynamic blade pitch
      spinner.add(blade);
    }
    g.add(spinner);
    fans.push({ mesh: spinner, speed: 6.8 + Math.random() * 2.0 });
  }

  // Fluorescent Tube Light Fixtures with Reflector Hoods
  for (const lz of [-depth * 0.25, depth * 0.18]) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.12), mats.whiteTrim);
    hood.position.set(0, height - 0.15, lz);
    g.add(hood);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.24, 8), mats.warmLight);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, height - 0.18, lz);
    g.add(tube);
  }

  if (floorY < 4.0) {
    const roomLight = new THREE.PointLight(0xfff5e0, 2.2, 12, 1.45);
    roomLight.position.set(0, height - 0.45, 0);
    g.add(roomLight);
  }

  return { fans, seats };
}
