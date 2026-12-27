import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/**
 * Converts a grayscale height canvas into a true tangent-space RGB Normal Map
 * using a Sobel gradient kernel so raking Dhaka sunlight brings bricks, stone,
 * plaster, wood, and concrete joints to tactile 3D life!
 */
export function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength = 2.2,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function wrapTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Photorealistic Weathered Dhaka Concrete Courtyard PBR (Albedo + Normal + Roughness)
 * with expansion joints, subtle monsoon grime, aggregate pits, and sheen variation.
 */
export function createCourtyardPBR(repeatX = 14, repeatY = 18): PBRMapSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [hc, hctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  actx.fillStyle = '#c4bcb0';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, size, size);

  // Soft cloudy Dhaka weathering patches (rain/foot-traffic stains)
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 28 + Math.random() * 80;
    const dark = Math.random() > 0.45;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, dark ? 'rgba(92, 86, 78, 0.14)' : 'rgba(222, 217, 206, 0.15)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = g;
    actx.fillRect(0, 0, size, size);

    // Worn areas slightly smoother in roughness map
    const rg = rctx.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, dark ? 'rgba(155,155,155,0.25)' : 'rgba(240,240,240,0.2)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(0, 0, size, size);
  }

  // Fine mineral aggregate speckle
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 138 + Math.floor(Math.random() * 68);
    actx.fillStyle = `rgba(${v},${v - 3},${v - 9},0.22)`;
    actx.fillRect(x, y, 2, 2);
    const hv = 105 + Math.floor(Math.random() * 55);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Subtle weathered concrete expansion seams (matches smooth poured Willes courtyard in ref_3 & ref_7!)
  actx.strokeStyle = 'rgba(72, 66, 58, 0.16)';
  actx.lineWidth = 2;
  hctx.strokeStyle = '#525252';
  hctx.lineWidth = 2;
  rctx.strokeStyle = '#e8e8e8';
  rctx.lineWidth = 2;
  for (let g = 0; g <= size; g += 256) {
    for (const ctx of [actx, hctx, rctx]) {
      ctx.beginPath();
      ctx.moveTo(g, 0); ctx.lineTo(g, size);
      ctx.moveTo(0, g); ctx.lineTo(size, g);
      ctx.stroke();
    }
  }

  return {
    map: wrapTex(ac, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(hc, 2.4, repeatX, repeatY),
    roughnessMap: wrapTex(rc, repeatX, repeatY, false),
  };
}

/**
 * Photorealistic Dhaka Exposed Red-Brown Brick PBR (Albedo + Deep Mortar Normal + Roughness)
 * with realistic monsoon vertical dampness streaks.
 */
export function createExposedBrickPBR(repeatX = 4, repeatY = 4): PBRMapSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [hc, hctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  // Recessed lime/cement mortar bed
  actx.fillStyle = '#5e534a';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#1e1e1e';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#f2f2f2';
  rctx.fillRect(0, 0, size, size);

  const bh = 16;
  const bw = 42.666;
  for (let row = 0; row < size / bh; row++) {
    const off = (row % 2) * (bw * 0.5);
    for (let col = -1; col < size / bw + 1; col++) {
      const x = col * bw + off;
      const y = row * bh;
      const t = Math.random();
      const burnt = Math.random() < 0.14;
      const r = burnt ? Math.floor(78 + t * 24) : Math.floor(116 + t * 52);
      const g = burnt ? Math.floor(54 + t * 18) : Math.floor(68 + t * 32);
      const b = burnt ? Math.floor(44 + t * 14) : Math.floor(48 + t * 24);

      actx.fillStyle = `rgb(${r},${g},${b})`;
      actx.fillRect(x + 2, y + 2, bw - 3.5, bh - 3.2);

      // Subtle brick surface grain
      actx.fillStyle = 'rgba(0,0,0,0.08)';
      actx.fillRect(x + 2, y + bh - 4, bw - 3.5, 2.5);

      const hv = Math.floor(170 + t * 65);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x + 2, y + 2, bw - 3.5, bh - 3.2);

      const rv = Math.floor(185 + (1 - t) * 48);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, bw - 3.5, bh - 3.2);
    }
  }

  // Authentic Dhaka monsoon vertical weathering & algae streaks
  for (let s = 0; s < 24; s++) {
    const sx = Math.random() * size;
    const sw = 10 + Math.random() * 26;
    const gr = actx.createLinearGradient(0, 0, 0, size);
    gr.addColorStop(0, 'rgba(32, 36, 26, 0.28)');
    gr.addColorStop(0.6, 'rgba(32, 36, 26, 0.08)');
    gr.addColorStop(1, 'rgba(32, 36, 26, 0)');
    actx.fillStyle = gr;
    actx.fillRect(sx, 0, sw, size);
  }

  return {
    map: wrapTex(ac, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(hc, 3.2, repeatX, repeatY),
    roughnessMap: wrapTex(rc, repeatX, repeatY, false),
  };
}

/**
 * Photorealistic Rustic Stacked Sandstone Pillar Cladding PBR (Main Gate Pillars, ref_1 & ref_6).
 */
export function createStackedStonePBR(repeatX = 1, repeatY = 2): PBRMapSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [hc, hctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  actx.fillStyle = '#4e4237';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#141414';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#f0f0f0';
  rctx.fillRect(0, 0, size, size);

  const rowH = 21.333;
  for (let row = 0; row < 24; row++) {
    const y = row * rowH;
    let x = -(row * 37) % 70;
    while (x < size) {
      const w = 52 + ((row * 31 + Math.floor(x) * 17) % 86);
      const t = Math.random();
      const warm = Math.random() > 0.35;
      const r = warm ? Math.floor(162 + t * 54) : Math.floor(126 + t * 44);
      const g = warm ? Math.floor(138 + t * 48) : Math.floor(114 + t * 38);
      const b = warm ? Math.floor(108 + t * 40) : Math.floor(96 + t * 32);

      // Slight horizontal chisel gradient across each stone block
      const sg = actx.createLinearGradient(x, y, x, y + rowH);
      sg.addColorStop(0, `rgb(${Math.min(255, r + 14)},${Math.min(255, g + 12)},${Math.min(255, b + 10)})`);
      sg.addColorStop(1, `rgb(${Math.max(0, r - 18)},${Math.max(0, g - 16)},${Math.max(0, b - 14)})`);
      actx.fillStyle = sg;
      actx.fillRect(x + 2, y + 2, w - 3, rowH - 3);

      const hv = Math.floor(130 + t * 120);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);

      const rv = Math.floor(175 + (1 - t) * 55);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);
      x += w;
    }
  }

  return {
    map: wrapTex(ac, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(hc, 3.6, repeatX, repeatY),
    roughnessMap: wrapTex(rc, repeatX, repeatY, false),
  };
}

/**
 * Weathered Painted Stucco / Plaster PBR (for Crimson Tower, Sky-Blue Building, Maroon Office, Gate).
 */
export function createPlasterPBR(baseHex: string, repeatX = 2, repeatY = 2): PBRMapSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [hc, hctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);

  // Subtle stucco mottling & humid Dhaka rain streaks
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 24 + Math.random() * 70;
    const g = actx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(0,0,0,0.065)' : 'rgba(255,255,255,0.055)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = g;
    actx.fillRect(0, 0, size, size);
  }
  for (let i = 0; i < 10000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const hv = 112 + Math.floor(Math.random() * 34);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }
  // Rain drip stains from top ledge
  for (let i = 0; i < 16; i++) {
    const sx = Math.random() * size;
    const len = 60 + Math.random() * 190;
    const g = actx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, 'rgba(28, 30, 32, 0.14)');
    g.addColorStop(1, 'rgba(28, 30, 32, 0)');
    actx.fillStyle = g;
    actx.fillRect(sx, 0, 6 + Math.random() * 12, len);
  }

  return {
    map: wrapTex(ac, repeatX, repeatY, true),
    normalMap: heightCanvasToNormalTexture(hc, 1.2, repeatX, repeatY),
    roughnessMap: wrapTex(rc, repeatX, repeatY, false),
  };
}

/**
 * Alpha-Cutout Golden Diamond Wire Safety Mesh texture for the 12-story Tower's arched windows!
 * Physically sits in front of real 3D recessed reflective glass panes!
 */
export function createGoldenWireMeshTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Outer & middle heavier frame bars
  ctx.strokeStyle = '#c8ab5e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();

  // Crisp golden diamond lattice
  ctx.strokeStyle = '#d4b768';
  ctx.lineWidth = 3.2;
  const step = 24;
  for (let d = -256; d < 512; d += step) {
    ctx.beginPath();
    ctx.moveTo(d, 0); ctx.lineTo(d + 256, 256);
    ctx.moveTo(d, 256); ctx.lineTo(d + 256, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Photorealistic Kakrail Road Asphalt PBR (gritty tarmac normal + glossy worn tire tracks + lane paint).
 */
export function createAsphaltPBR(): PBRMapSet {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [hc, hctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);

  actx.fillStyle = '#2d3035';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#7c7c7c';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, size, size);

  // Subtle darker worn tire tracks with lower roughness (sheen under sun!)
  for (const tx of [125, 195, 315, 385]) {
    actx.fillStyle = 'rgba(20, 22, 26, 0.24)';
    actx.fillRect(tx - 18, 0, 36, size);
    rctx.fillStyle = 'rgba(135, 135, 135, 0.55)';
    rctx.fillRect(tx - 18, 0, 36, size);
  }

  // Coarse bitumen & gravel grit
  for (let i = 0; i < 20000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 30 + Math.floor(Math.random() * 48);
    actx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.42)`;
    actx.fillRect(x, y, 2, 2);
    const hv = 75 + Math.floor(Math.random() * 105);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, 2, 2);
  }

  // Faded painted road lane dashes & roadside edge line
  actx.fillStyle = 'rgba(232, 228, 214, 0.78)';
  for (let y = 18; y < size; y += 128) {
    actx.fillRect(250, y, 12, 66);
  }
  actx.fillStyle = 'rgba(220, 216, 200, 0.5)';
  actx.fillRect(16, 0, 8, size);
  actx.fillRect(488, 0, 8, size);

  return {
    map: wrapTex(ac, 1, 20, true),
    normalMap: heightCanvasToNormalTexture(hc, 2.2, 1, 20),
    roughnessMap: wrapTex(rc, 1, 20, false),
  };
}

/**
 * Surrounding Dhaka High-Rise Facade PBR with Roughness/Metalness separation so
 * glass panes reflect the real physical sky while concrete mullions stay matte!
 */
export function createReflectiveDhakaFacadePBR(
  wallHex: string,
  accentHex: string,
  glassHex: string,
  cols = 4,
  rows = 4
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; metalnessMap: THREE.CanvasTexture } {
  const size = 512;
  const [ac, actx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const [mc, mctx] = makeCanvas(size, size);

  actx.fillStyle = wallHex;
  actx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e6e6e6'; // Matte concrete wall
  rctx.fillRect(0, 0, size, size);
  mctx.fillStyle = '#080808'; // Non-metallic wall
  mctx.fillRect(0, 0, size, size);

  // Subtle concrete weathering
  for (let i = 0; i < 3200; i++) {
    actx.fillStyle = 'rgba(0,0,0,0.035)';
    actx.fillRect(Math.random() * size, Math.random() * size, 3, 6);
  }

  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    // Architectural spandrel band + balcony drop shadow
    actx.fillStyle = accentHex;
    actx.fillRect(0, r * ch, size, 12);
    actx.fillStyle = 'rgba(0,0,0,0.22)';
    actx.fillRect(0, r * ch + 12, size, 8);

    for (let c = 0; c < cols; c++) {
      const wx = c * cw + cw * 0.14;
      const wy = r * ch + ch * 0.22;
      const ww = cw * 0.72;
      const wh = ch * 0.58;

      // Recessed dark window shadow + glass pane
      actx.fillStyle = '#111820';
      actx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      actx.fillStyle = glassHex;
      actx.fillRect(wx, wy, ww, wh);

      // Subtle interior curtains / warm lit room depth
      if ((r * 7 + c * 11) % 4 === 0) {
        actx.fillStyle = 'rgba(248, 226, 180, 0.22)';
        actx.fillRect(wx + 4, wy + wh * 0.35, ww - 8, wh * 0.6);
      } else {
        const gg = actx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        gg.addColorStop(0, 'rgba(180, 215, 245, 0.24)');
        gg.addColorStop(1, 'rgba(15, 25, 38, 0.32)');
        actx.fillStyle = gg;
        actx.fillRect(wx, wy, ww, wh);
      }

      // Glossy metallic glass in roughness/metalness maps!
      rctx.fillStyle = '#1e1e1e';
      rctx.fillRect(wx, wy, ww, wh);
      mctx.fillStyle = '#999999';
      mctx.fillRect(wx, wy, ww, wh);

      // Aluminum mullion bars
      actx.fillStyle = '#758290';
      actx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
      actx.fillRect(wx, wy + wh * 0.35, ww, 3);
      rctx.fillStyle = '#c0c0c0';
      rctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
    }
  }

  return {
    map: wrapTex(ac, 1, 1, true),
    roughnessMap: wrapTex(rc, 1, 1, false),
    metalnessMap: wrapTex(mc, 1, 1, false),
  };
}
