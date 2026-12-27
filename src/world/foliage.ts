import * as THREE from 'three';

/**
 * Generates high-detail 512x512 alpha-cutout botanical leaf cluster textures:
 * - Lush dark/bright tropical mango/banyan foliage sprigs (zero cartoon green balls!)
 * - Vibrant crimson-orange Krishnachura flame-of-the-forest flowering branches
 * - Cascading ivy vine curtains for the exposed-brick heritage walls!
 */
function createLeafBranchTexture(kind: 'tropical' | 'krishnachura' | 'ivy' | 'hibiscus'): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  if (kind === 'ivy') {
    // Hanging vertical trailing ivy tendrils with serrated natural leaves
    for (let s = 0; s < 14; s++) {
      let x = 24 + (s / 13) * 464 + (Math.random() - 0.5) * 18;
      const maxLen = 280 + Math.random() * 225;
      ctx.strokeStyle = '#334d26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y < maxLen; y += 16) {
        x += (Math.random() - 0.5) * 12;
        ctx.lineTo(x, y);
        // Draw 2-3 crisp individual pointed ivy leaves along the vine
        for (let side of [-1, 1]) {
          if (Math.random() < 0.22) continue;
          const lw = 11 + Math.random() * 11;
          const lh = 14 + Math.random() * 13;
          const ang = side * (0.45 + Math.random() * 0.65);
          ctx.save();
          ctx.translate(x + side * 6, y);
          ctx.rotate(ang);
          const g = Math.floor(78 + Math.random() * 58);
          const r = Math.floor(34 + Math.random() * 34);
          const b = Math.floor(24 + Math.random() * 20);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.moveTo(0, -lh * 0.5);
          ctx.bezierCurveTo(lw, -lh * 0.25, lw * 0.85, lh * 0.35, 0, lh * 0.6);
          ctx.bezierCurveTo(-lw * 0.85, lh * 0.35, -lw, -lh * 0.25, 0, -lh * 0.5);
          ctx.fill();
          // Leaf midrib highlight
          ctx.strokeStyle = 'rgba(150, 195, 95, 0.4)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -lh * 0.4);
          ctx.lineTo(0, lh * 0.45);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.stroke();
    }
  } else {
    // Organic woody twig skeleton radiating from center-bottom
    ctx.strokeStyle = '#473322';
    ctx.lineCap = 'round';
    const twigs = 7;
    for (let t = 0; t < twigs; t++) {
      const ang = -Math.PI / 2 + ((t / (twigs - 1)) - 0.5) * 2.1;
      const len = 140 + Math.random() * 95;
      const ex = 256 + Math.cos(ang) * len;
      const ey = 290 + Math.sin(ang) * len;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(256, 330);
      ctx.quadraticCurveTo(256 + Math.cos(ang) * len * 0.45, 290 + Math.sin(ang) * len * 0.3, ex, ey);
      ctx.stroke();
    }

    // 145 layered pointed tropical leaves with realistic chlorophyll color variation & veins!
    const leafCount = kind === 'hibiscus' ? 95 : 145;
    for (let i = 0; i < leafCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 205;
      const lx = 256 + Math.cos(a) * rad;
      const ly = 248 + Math.sin(a) * rad * 0.9;
      const rot = a + (Math.random() - 0.5) * 0.8;
      const lw = kind === 'krishnachura' ? 9 + Math.random() * 8 : 13 + Math.random() * 14;
      const lh = kind === 'krishnachura' ? 22 + Math.random() * 16 : 28 + Math.random() * 24;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);

      // Sunlit outer leaves brighter yellow-green, inner canopy leaves deep forest green!
      const sunFactor = Math.max(0, 1 - rad / 240) * 0.4 + Math.random() * 0.6;
      let fill = '';
      if (kind === 'krishnachura' && i > leafCount * 0.62) {
        // Fiery Dhaka Krishnachura scarlet-orange flower clusters!
        const fr = Math.floor(205 + Math.random() * 48);
        const fg = Math.floor(45 + Math.random() * 55);
        const fb = Math.floor(20 + Math.random() * 22);
        fill = `rgb(${fr},${fg},${fb})`;
      } else {
        const r = Math.floor(26 + sunFactor * 52);
        const g = Math.floor(66 + sunFactor * 74);
        const b = Math.floor(22 + sunFactor * 24);
        fill = `rgb(${r},${g},${b})`;
      }

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, -lh * 0.55);
      ctx.quadraticCurveTo(lw, 0, 0, lh * 0.55);
      ctx.quadraticCurveTo(-lw, 0, 0, -lh * 0.55);
      ctx.fill();

      // Subtle central leaf vein
      ctx.strokeStyle = 'rgba(185, 220, 120, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -lh * 0.45);
      ctx.lineTo(0, lh * 0.45);
      ctx.stroke();
      ctx.restore();
    }

    // Add hibiscus / marigold floral blossoms on garden shrubs!
    if (kind === 'hibiscus') {
      const bloomPalette = ['#d92638', '#f59e0b', '#e64980', '#facc15'];
      for (let f = 0; f < 14; f++) {
        const bx = 110 + Math.random() * 290;
        const by = 100 + Math.random() * 260;
        const col = bloomPalette[f % bloomPalette.length];
        ctx.fillStyle = col;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(bx + Math.cos(pa) * 9, by + Math.sin(pa) * 9, 8.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Photorealistic Rough Bark Texture with Normal Map for Dhaka Banyan/Mango/Krishnachura Trunks.
 */
function createBarkMaterial(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a3829';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 2 + Math.random() * 6;
    const h = 24 + Math.random() * 65;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(30,22,16,0.45)' : 'rgba(96,78,60,0.35)';
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.0,
  });
}

export class BotanicalFoliageFactory {
  public readonly barkMat: THREE.MeshStandardMaterial;
  public readonly tropicalLeafMat: THREE.MeshStandardMaterial;
  public readonly krishnachuraLeafMat: THREE.MeshStandardMaterial;
  public readonly ivyCurtainMat: THREE.MeshStandardMaterial;
  public readonly shrubMat: THREE.MeshStandardMaterial;

  constructor() {
    this.barkMat = createBarkMaterial();

    const makeLeafMat = (kind: 'tropical' | 'krishnachura' | 'ivy' | 'hibiscus') =>
      new THREE.MeshStandardMaterial({
        map: createLeafBranchTexture(kind),
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.02,
      });

    this.tropicalLeafMat = makeLeafMat('tropical');
    this.krishnachuraLeafMat = makeLeafMat('krishnachura');
    this.ivyCurtainMat = makeLeafMat('ivy');
    this.shrubMat = makeLeafMat('hibiscus');
  }

  /**
   * Creates a realistic multi-branched Dhaka shade tree with alpha-cutout leafy branch canopies
   * that let natural dappled sunlight shine right through the leaves!
   */
  public createTree(height = 9.0, canopyRadius = 4.2, isKrishnachura = false, seed = 1): THREE.Group {
    const tree = new THREE.Group();
    const rng = (i: number) => {
      const s = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    // Organic flared root base + gently curved trunk
    const trunkH = height * 0.46;
    const baseR = canopyRadius * 0.11;
    const topR = canopyRadius * 0.06;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(topR, baseR * 1.35, trunkH, 10, 4),
      this.barkMat
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // 5 Primary Forking Limbs reaching outward into the crown
    const branchTips: THREE.Vector3[] = [new THREE.Vector3(0, trunkH + canopyRadius * 0.65, 0)];
    const limbCount = 5;
    for (let i = 0; i < limbCount; i++) {
      const ang = (i / limbCount) * Math.PI * 2 + rng(i) * 0.55;
      const limbLen = canopyRadius * (0.62 + rng(i + 10) * 0.3);
      const tilt = 0.52 + rng(i + 20) * 0.32;

      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(topR * 0.35, topR * 0.78, limbLen, 7),
        this.barkMat
      );
      limb.position.set(
        Math.cos(ang) * Math.sin(tilt) * limbLen * 0.48,
        trunkH * 0.84 + Math.cos(tilt) * limbLen * 0.48,
        Math.sin(ang) * Math.sin(tilt) * limbLen * 0.48
      );
      limb.rotation.order = 'YXZ';
      limb.rotation.y = -ang + Math.PI / 2;
      limb.rotation.x = tilt;
      limb.castShadow = true;
      tree.add(limb);

      branchTips.push(
        new THREE.Vector3(
          Math.cos(ang) * Math.sin(tilt) * limbLen * 0.92,
          trunkH * 0.85 + Math.cos(tilt) * limbLen * 0.95,
          Math.sin(ang) * Math.sin(tilt) * limbLen * 0.92
        )
      );
    }

    // Crossed Alpha-Cutout Leaf Sprig Cards clustered organically around every branch tip!
    const leafMat = isKrishnachura ? this.krishnachuraLeafMat : this.tropicalLeafMat;
    const cardGeo = new THREE.PlaneGeometry(1, 1);

    branchTips.forEach((tip, ti) => {
      const cardsPerTip = ti === 0 ? 10 : 7;
      for (let c = 0; c < cardsPerTip; c++) {
        const k = ti * 31 + c * 7;
        const cardScale = canopyRadius * (0.58 + rng(k) * 0.42);
        const card = new THREE.Mesh(cardGeo, leafMat);
        card.position.set(
          tip.x + (rng(k + 1) - 0.5) * canopyRadius * 0.52,
          tip.y + (rng(k + 2) - 0.38) * canopyRadius * 0.42,
          tip.z + (rng(k + 3) - 0.5) * canopyRadius * 0.52
        );
        card.rotation.set(
          (rng(k + 4) - 0.5) * 1.1,
          rng(k + 5) * Math.PI * 2,
          (rng(k + 6) - 0.5) * 0.9
        );
        card.scale.set(cardScale, cardScale, 1);
        card.castShadow = true;
        card.receiveShadow = true;
        tree.add(card);
      }
    });

    return tree;
  }

  /**
   * Realistic crossed-plane leafy flowering garden shrub (replaces cartoon low-poly blobs!).
   */
  public createFloweringShrub(radius = 0.85, seed = 1): THREE.Group {
    const g = new THREE.Group();
    const cardGeo = new THREE.PlaneGeometry(radius * 1.75, radius * 1.35);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(cardGeo, this.shrubMat);
      m.position.y = radius * 0.55;
      m.rotation.y = (i / 4) * Math.PI + (seed % 5) * 0.14;
      m.rotation.x = (i % 2 === 0 ? 1 : -1) * 0.14;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }

  /**
   * Hanging botanical ivy curtain sheet (draped down the exposed-brick Willes heritage facades & overbridge planters!).
   */
  public createIvyCurtain(width: number, height: number): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), this.ivyCurtainMat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    return mesh;
  }
}
