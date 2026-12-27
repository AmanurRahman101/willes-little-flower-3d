import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draw authentic Willes Little Flower School & College circular crest on a context.
 */
export function drawWillesCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  // Outer white/navy border ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = '#1b3f7a';
  ctx.stroke();

  // Inner blue shield circle
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
  ctx.fillStyle = '#1e4e94';
  ctx.fill();

  // White inner ring
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#f5f8fc';
  ctx.fill();

  // Open book at bottom
  ctx.fillStyle = '#1b3f7a';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.36, cy + r * 0.14);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.05, cx, cy + r * 0.18);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.05, cx + r * 0.36, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.32, cy + r * 0.36);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.28, cx, cy + r * 0.38);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.28, cx - r * 0.32, cy + r * 0.36);
  ctx.closePath();
  ctx.fill();

  // Crimson "Little Flower" petals in center
  ctx.fillStyle = '#c8282b';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * 0.17, cy - r * 0.12 + Math.sin(a) * r * 0.17, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.12, r * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#f5c542';
  ctx.fill();
  ctx.restore();
}

/**
 * 12-story iconic Willes New Building facade bay:
 * Cool light-grey plaster, crimson structural grid lines, shallow arched window
 * with golden-tan diamond safety wire mesh + 2 rectangular bottom ventilation openings.
 * Matches Wikimedia photos ref_0, ref_1, ref_4, ref_6!
 */
export function createNewTowerBayTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  // Light cool grey-white plaster background
  ctx.fillStyle = '#d1d8df';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle Dhaka monsoon weathering & plaster micro-grain
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 195 + Math.floor(Math.random() * 25);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.16)`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle horizontal concrete band tint below window
  ctx.fillStyle = '#bcc5ce';
  ctx.fillRect(28, 345, 456, 136);

  // Shallow arched window opening
  const wx = 54, wy = 56, ww = 404, wh = 278;
  const archDip = 46;

  const traceArch = (context: CanvasRenderingContext2D, inset = 0) => {
    context.beginPath();
    context.moveTo(wx + inset, wy + wh - inset);
    context.lineTo(wx + inset, wy + archDip + inset);
    context.quadraticCurveTo(wx + ww / 2, wy - 28 + inset, wx + ww - inset, wy + archDip + inset);
    context.lineTo(wx + ww - inset, wy + wh - inset);
    context.closePath();
  };

  // Crimson arch trim border
  traceArch(ctx, -10);
  ctx.fillStyle = '#9c2d25';
  ctx.fill();
  traceArch(bctx, -10);
  bctx.fillStyle = '#e0e0e0';
  bctx.fill();

  // Deep shaded window recess
  traceArch(ctx, 0);
  const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
  grad.addColorStop(0, '#1e2226');
  grad.addColorStop(0.6, '#2d3339');
  grad.addColorStop(1, '#3b434b');
  ctx.fillStyle = grad;
  ctx.fill();

  traceArch(bctx, 0);
  bctx.fillStyle = '#242424';
  bctx.fill();

  // Golden-tan diamond wire safety mesh inside the arched window
  ctx.save();
  traceArch(ctx, 4);
  ctx.clip();

  // Vertical + horizontal steel mesh bars
  ctx.strokeStyle = '#c5aa62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx + ww * 0.5, wy);
  ctx.lineTo(wx + ww * 0.5, wy + wh);
  ctx.moveTo(wx, wy + wh * 0.45);
  ctx.lineTo(wx + ww, wy + wh * 0.45);
  ctx.stroke();

  // Fine diamond mesh pattern
  ctx.strokeStyle = 'rgba(205, 179, 108, 0.82)';
  ctx.lineWidth = 2.1;
  const step = 18;
  for (let d = -wh; d < ww + wh; d += step) {
    ctx.beginPath();
    ctx.moveTo(wx + d, wy);
    ctx.lineTo(wx + d + wh, wy + wh);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + d, wy + wh);
    ctx.lineTo(wx + d + wh, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Two lower horizontal ventilation openings beneath the arch
  const vents = [
    [68, 358, 172, 92],
    [272, 358, 172, 92],
  ];
  for (const [vx, vy, vw, vh] of vents) {
    ctx.fillStyle = '#252c34';
    ctx.fillRect(vx, vy, vw, vh);
    bctx.fillStyle = '#303030';
    bctx.fillRect(vx, vy, vw, vh);
    // Horizontal concrete louver bar
    ctx.fillStyle = '#b4bec8';
    ctx.fillRect(vx, vy + vh * 0.46, vw, 11);
    ctx.strokeStyle = '#8b95a0';
    ctx.lineWidth = 3;
    ctx.strokeRect(vx, vy, vw, vh);
  }

  // Bold crimson-red structural frame (columns + floor spandrel bands)
  ctx.fillStyle = '#a43026';
  ctx.fillRect(0, 0, 26, 512);
  ctx.fillRect(486, 0, 26, 512);
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillRect(0, 488, 512, 24);

  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, 26, 512);
  bctx.fillRect(486, 0, 26, 512);
  bctx.fillRect(0, 0, 512, 24);
  bctx.fillRect(0, 488, 512, 24);

  return {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(bc, 1, 1, false),
  };
}

/**
 * 2-story Maroon-Red Heritage Office Building facade (ref_3, ref_5, ref_7).
 */
export function createMaroonOfficeTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  // Rich burgundy/maroon wall
  ctx.fillStyle = '#7b2c2a';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle brick/plaster texture
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = 'rgba(40, 12, 10, 0.14)';
    ctx.fillRect(0, y, 512, 2);
    for (let x = (y / 16) % 2 ? 0 : 20; x < 512; x += 40) {
      ctx.fillStyle = `rgba(${105 + Math.random() * 28}, ${34 + Math.random() * 14}, ${32 + Math.random() * 12}, 0.28)`;
      ctx.fillRect(x + 1, y + 2, 38, 13);
    }
  }

  // Crisp white horizontal molding bands
  ctx.fillStyle = '#eceef0';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 242, 512, 20);
  ctx.fillRect(0, 488, 512, 24);
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, 512, 26);
  bctx.fillRect(0, 242, 512, 20);

  // Two rows of white-framed institutional windows (ground + 2nd floor)
  const drawWin = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#eceef0';
    ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
    ctx.fillStyle = '#1b242e';
    ctx.fillRect(x, y, w, h);
    // Subtle sky reflection on glass
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(130, 175, 220, 0.25)');
    g.addColorStop(1, 'rgba(20, 30, 42, 0.1)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // Window crossbars
    ctx.fillStyle = '#d6dce2';
    ctx.fillRect(x + w * 0.5 - 3, y, 6, h);
    ctx.fillRect(x, y + h * 0.45, w, 5);
    bctx.fillStyle = '#252525';
    bctx.fillRect(x, y, w, h);
  };

  drawWin(64, 62, 140, 140);
  drawWin(308, 62, 140, 140);
  drawWin(64, 300, 140, 145);
  drawWin(308, 300, 140, 145);

  return {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(bc, 1, 1, false),
  };
}

/**
 * 6-story Willes Sky-Blue Academic Building facade (East wing in ref_3, ref_5, ref_7).
 */
export function createBlueBuildingTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  // Cornflower / Willes blue base
  ctx.fillStyle = '#487eb3';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#b0b0b0';
  bctx.fillRect(0, 0, 512, 512);

  // Lighter powder-blue horizontal floor spandrel bands
  ctx.fillStyle = '#6ea0d0';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillRect(0, 390, 512, 122);
  // Subtle darker vertical piers
  ctx.fillStyle = '#3b6c9e';
  ctx.fillRect(0, 0, 44, 512);
  ctx.fillRect(468, 0, 44, 512);

  // Subtle horizontal groove seams
  ctx.fillStyle = 'rgba(20, 45, 78, 0.25)';
  ctx.fillRect(0, 46, 512, 5);
  ctx.fillRect(0, 390, 512, 5);
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, 44, 512);
  bctx.fillRect(468, 0, 44, 512);

  // Recessed twin dark-glass classroom windows
  const wx = 66, wy = 92, ww = 380, wh = 258;
  ctx.fillStyle = '#2c537d';
  ctx.fillRect(wx - 12, wy - 12, ww + 24, wh + 24);
  ctx.fillStyle = '#18222d';
  ctx.fillRect(wx, wy, ww, wh);
  bctx.fillStyle = '#1d1d1d';
  bctx.fillRect(wx, wy, ww, wh);

  // Glass shimmer + aluminum mullions
  const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  g.addColorStop(0, 'rgba(135, 185, 232, 0.28)');
  g.addColorStop(0.55, 'rgba(30, 52, 76, 0.16)');
  g.addColorStop(1, 'rgba(15, 22, 30, 0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(wx, wy, ww, wh);

  ctx.fillStyle = '#8aa8c7';
  ctx.fillRect(wx + ww * 0.33, wy, 7, wh);
  ctx.fillRect(wx + ww * 0.66, wy, 7, wh);
  ctx.fillRect(wx, wy + wh * 0.28, ww, 6);

  // Subtle iron security bars
  ctx.strokeStyle = 'rgba(160, 180, 200, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(wx, wy + (wh / 6) * i);
    ctx.lineTo(wx + ww, wy + (wh / 6) * i);
    ctx.stroke();
  }

  return {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(bc, 1, 1, false),
  };
}

/**
 * Purple/Indigo Bengali Parapet Signboard on the Blue Building (ref_3, ref_5, ref_7).
 */
export function createBlueBuildingBannerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 140);
  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#3a3478');
  g.addColorStop(0.5, '#473e8c');
  g.addColorStop(1, '#342e6c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 140);

  ctx.strokeStyle = '#9bbde6';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 1016, 132);

  drawWillesCrest(ctx, 78, 70, 44);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('উইলস লিটল ফ্লাওয়ার স্কুল এন্ড কলেজ', 142, 72);

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Exposed Red-Brown Brick + Concrete Lintel Heritage Facade (North/NW blocks in ref_3, ref_5, ref_7).
 */
export function createBrickHeritageTexture(withIvy = true): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  // Mortar base
  ctx.fillStyle = '#5a4a3f';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, 512, 512);

  // Individual weathered Dhaka bricks
  const bh = 16;
  const bw = 38;
  for (let row = 0; row < 512 / bh; row++) {
    const offset = (row % 2) * (bw / 2);
    for (let col = -1; col < 512 / bw + 1; col++) {
      const x = col * bw + offset;
      const y = row * bh;
      const shade = Math.random();
      const r = Math.floor(115 + shade * 45);
      const g = Math.floor(72 + shade * 28);
      const b = Math.floor(52 + shade * 22);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
      bctx.fillStyle = `rgb(${155 + Math.floor(shade * 50)},${155 + Math.floor(shade * 50)},${155 + Math.floor(shade * 50)})`;
      bctx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
    }
  }

  // Raw concrete horizontal slab & lintel bands
  ctx.fillStyle = '#979188';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 392, 512, 24);
  ctx.fillStyle = 'rgba(40, 35, 30, 0.3)';
  ctx.fillRect(0, 34, 512, 10);

  // Deep recessed veranda/window opening with grilled panes
  const wx = 56, wy = 88, ww = 400, wh = 266;
  ctx.fillStyle = '#221d1a';
  ctx.fillRect(wx, wy, ww, wh);
  bctx.fillStyle = '#181818';
  bctx.fillRect(wx, wy, ww, wh);

  // Veranda concrete railing + mullions
  ctx.fillStyle = '#8b6149';
  ctx.fillRect(wx, wy + wh - 68, ww, 68);
  ctx.fillStyle = '#3f352e';
  for (let i = 1; i <= 3; i++) {
    ctx.fillRect(wx + (ww / 4) * i - 5, wy, 10, wh);
  }
  ctx.fillStyle = '#a89f94';
  ctx.fillRect(wx, wy + wh - 72, ww, 10);

  // Optional trailing green ivy vines (iconic in ref_3, ref_5, ref_7!)
  if (withIvy) {
    for (let strand = 0; strand < 7; strand++) {
      let ix = 30 + Math.random() * 452;
      const len = 180 + Math.random() * 320;
      for (let iy = 0; iy < len; iy += 10) {
        ix += (Math.random() - 0.5) * 14;
        const lr = 7 + Math.random() * 11;
        ctx.fillStyle = Math.random() > 0.4 ? 'rgba(54, 98, 42, 0.85)' : 'rgba(78, 125, 52, 0.82)';
        ctx.beginPath();
        ctx.ellipse(ix, iy, lr, lr * 0.72, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(bc, 1, 1, false),
  };
}

/**
 * Main Gate White Fascia with Bold Crimson-Red 3D-style lettering & Willes Emblem (ref_1, ref_6).
 */
export function createMainGateSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1600, 220);
  ctx.fillStyle = '#f5f6f7';
  ctx.fillRect(0, 0, 1600, 220);

  // Subtle top/bottom border molding
  ctx.fillStyle = '#d3d9e0';
  ctx.fillRect(0, 0, 1600, 10);
  ctx.fillRect(0, 210, 1600, 10);

  // Left circular Willes crest
  drawWillesCrest(ctx, 102, 110, 66);

  // Bold 3D-shadowed crimson block title (sized cleanly to show full "& COLLEGE" with balanced margins)
  ctx.font = '900 58px "Plus Jakarta Sans", Arial Black, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Drop depth shadow
  ctx.fillStyle = '#5e1314';
  ctx.fillText('WILLES LITTLE FLOWER SCHOOL & COLLEGE', 186, 116, 1360);
  // Bright red face
  ctx.fillStyle = '#c42126';
  ctx.fillText('WILLES LITTLE FLOWER SCHOOL & COLLEGE', 182, 111, 1360);

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Warm Rustic Stacked-Stone Cladding for the Main Gate Pillars (ref_1, ref_6).
 */
export function createStackedStoneTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#706050';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);

  const rowH = 22;
  for (let y = 0; y < 512; y += rowH) {
    let x = -Math.random() * 40;
    while (x < 512) {
      const w = 55 + Math.random() * 90;
      const tone = Math.random();
      const r = Math.floor(155 + tone * 55);
      const g = Math.floor(132 + tone * 48);
      const b = Math.floor(105 + tone * 38);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);

      const bv = Math.floor(130 + tone * 110);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);
      x += w;
    }
  }

  return {
    map: finalizeTexture(c, 1, 2, true),
    bumpMap: finalizeTexture(bc, 1, 2, false),
  };
}

/**
 * Iconic Yellow & White Horizontal Striped Sliding Iron Gate with X-Braces (ref_1, ref_6).
 */
export function createSlidingGateTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#252629';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal alternating bold yellow & white steel slats
  const stripes = 12;
  const sh = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dfb024' : '#f1f2ec';
    ctx.fillRect(14, i * sh + 5, 484, sh - 10);
  }

  // Dark upper decorative X-brace window panels
  ctx.fillStyle = '#222428';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 496, 512, 16);
  ctx.fillRect(0, 0, 18, 512);
  ctx.fillRect(494, 0, 18, 512);
  ctx.fillRect(247, 0, 18, 512);

  // Steel X-crosses in upper third
  ctx.strokeStyle = '#1f2124';
  ctx.lineWidth = 10;
  const panels = [
    [22, 24, 220, 190],
    [270, 24, 220, 190],
  ];
  for (const [px, py, pw, ph] of panels) {
    ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + pw, py + ph);
    ctx.moveTo(px + pw, py);
    ctx.lineTo(px, py + ph);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Weathered Dhaka Concrete Courtyard + Subtle Expansion Joints.
 */
export function createCourtyardConcreteTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#b9b4aa';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Natural aggregate speckle & subtle dust clouds
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 145 + Math.floor(Math.random() * 65);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.22)`;
    ctx.fillRect(x, y, 3, 3);
    const bv = 100 + Math.floor(Math.random() * 60);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Expansion joint grid lines
  ctx.strokeStyle = 'rgba(72, 68, 62, 0.35)';
  ctx.lineWidth = 2;
  for (let g = 0; g <= 512; g += 128) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  return {
    map: finalizeTexture(c, 12, 16, true),
    bumpMap: finalizeTexture(bc, 12, 16, false),
  };
}

/**
 * Classic Bangladeshi School Terrazzo / Mosaic Corridor & Classroom Floor.
 */
export function createTerrazzoTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dad7cf';
  ctx.fillRect(0, 0, 512, 512);

  const chipColors = ['#8c887f', '#b4ae9f', '#63605b', '#edeae2', '#9c8675'];
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = chipColors[Math.floor(Math.random() * chipColors.length)];
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 2 + Math.random() * 5;
    ctx.fillRect(x, y, s, s * (0.6 + Math.random() * 0.7));
  }

  // Brass/glass divider strips
  ctx.strokeStyle = 'rgba(130, 122, 108, 0.5)';
  ctx.lineWidth = 3;
  for (let g = 0; g <= 512; g += 128) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  return finalizeTexture(c, 4, 4, true);
}

/**
 * Kakrail Road Asphalt with Dhaka lane markings.
 */
export function createAsphaltTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#33363b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    const v = 35 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.36)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2.5, 2.5);
  }

  // Faded white dashed lane line down middle
  ctx.fillStyle = 'rgba(235, 232, 218, 0.72)';
  for (let y = 16; y < 512; y += 128) {
    ctx.fillRect(250, y, 12, 68);
  }
  // Subtle road edge lines
  ctx.fillStyle = 'rgba(220, 218, 204, 0.45)';
  ctx.fillRect(18, 0, 8, 512);
  ctx.fillRect(486, 0, 8, 512);

  return finalizeTexture(c, 1, 18, true);
}

/**
 * Classroom Blackboard / Whiteboard with real Dhaka lesson notes!
 */
export function createClassroomBoardTexture(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  const isWhiteboard = variant % 2 === 1;

  ctx.fillStyle = isWhiteboard ? '#eef2f5' : '#1d3c2e';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle chalk/marker smudges
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = isWhiteboard ? 'rgba(180,192,205,0.08)' : 'rgba(235,245,235,0.04)';
    ctx.beginPath();
    ctx.arc(Math.random() * 1024, Math.random() * 512, 20 + Math.random() * 50, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden / aluminum frame border
  ctx.strokeStyle = isWhiteboard ? '#8e9ba8' : '#734828';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 1002, 490);

  const ink = isWhiteboard ? '#17386b' : '#f0f5ee';
  const accent = isWhiteboard ? '#b8252a' : '#f8d878';

  ctx.fillStyle = accent;
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Willes Little Flower School & College   |   Kakrail, Dhaka', 48, 68);

  ctx.fillStyle = ink;
  if (variant % 4 === 0) {
    ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Physics — Ch. 4: Work, Power & Energy', 48, 130);
    ctx.font = '32px "Plus Jakarta Sans", monospace';
    ctx.fillText('1.  W = F · s · cos(θ)        [Unit: Joule]', 62, 198);
    ctx.fillText('2.  Ek = ½ m v²               Ep = m g h', 62, 255);
    ctx.fillText('3.  P = W / t = F · v', 62, 312);
    ctx.fillStyle = accent;
    ctx.font = '28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('H.W: Solve Exercise 4.2 (Q1 – Q8) for tomorrow!', 62, 420);
    // Inclined plane chalk diagram
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(710, 380);
    ctx.lineTo(940, 380);
    ctx.lineTo(940, 230);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeRect(810, 256, 46, 34);
  } else if (variant % 4 === 1) {
    ctx.font = 'bold 38px "Noto Sans Bengali", sans-serif';
    ctx.fillText('বাংলা প্রথম পত্র — অপরিচিতা (রবীন্দ্রনাথ ঠাকুর)', 48, 136);
    ctx.font = '30px "Noto Sans Bengali", sans-serif';
    ctx.fillText('• মূলভাব: যৌতুক প্রথার বিরুদ্ধে প্রতিবাদ ও আত্মমর্যাদা', 60, 210);
    ctx.fillText('• প্রধান চরিত্র: অনুপম, কল্যাণী, শম্ভুনাথ সেন, মামা', 60, 270);
    ctx.fillText('• সৃজনশীল প্রশ্ন অনুশীলন (পৃষ্ঠা ৪২ - ৪৮)', 60, 330);
    ctx.fillStyle = accent;
    ctx.fillText('আগামী ক্লাসে মডেল টেস্ট নেওয়া হবে।', 60, 420);
  } else if (variant % 4 === 2) {
    ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Edexcel O-Level Math — Quadratics & Differentiation', 48, 130);
    ctx.font = '32px monospace';
    ctx.fillText('ax² + bx + c = 0   ⇒   x = (-b ± √(b² - 4ac)) / 2a', 54, 200);
    ctx.fillText('y = 3x³ - 4x² + 7x - 2', 54, 262);
    ctx.fillText('dy/dx = 9x² - 8x + 7', 54, 320);
    // Quick parabola sketch
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let t = -80; t <= 80; t += 4) {
      const px = 820 + t;
      const py = 395 - (t * t) * 0.025;
      if (t === -80) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Chemistry Lab — Aromatic Hydrocarbons (Benzene)', 48, 130);
    ctx.font = '30px monospace';
    ctx.fillText('C6H6  +  HNO3  —(conc. H2SO4, 55°C)→  C6H5NO2 + H2O', 54, 206);
    ctx.fillText('Electrophilic Aromatic Substitution Mechanism', 54, 270);
    // Benzene hexagon
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = 830 + Math.cos(a) * 72;
      const py = 355 + Math.sin(a) * 72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(830, 355, 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Nostalgic Willes School Canteen Menu Signboard.
 */
export function createCanteenSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 320);
  ctx.fillStyle = '#18375d';
  ctx.fillRect(0, 0, 1024, 320);
  ctx.strokeStyle = '#f2be4c';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 300);

  ctx.fillStyle = '#f8ca57';
  ctx.font = '800 52px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WILLES CANTEEN  •  উইলস ক্যান্টিন', 512, 82);

  ctx.fillStyle = '#eef5fc';
  ctx.font = '600 32px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
  ctx.fillText('সিঙ্গারা ৳১০   •   সমুচা ৳১০   •   প্যাটিস ৳৩৫   •   বার্গার ৳৫০', 512, 168);
  ctx.fillStyle = '#9fd0ff';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Cold Drinks  •  Chips  •  Velpuri  •  Milk Tea ৳15  •  Tiffin Break Specials', 512, 240);

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Notice Board Texture (Office & Corridors).
 */
export function createNoticeBoardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#224a38';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = '#f5d276';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WILLES LITTLE FLOWER — NOTICE BOARD', 256, 42);

  // Pinned white paper sheets
  const papers = [
    [34, 62, 134, 108, 'SHIFT TIMINGS', 'Morning: 7:30-12:00', 'Day: 12:40-5:10'],
    [188, 62, 134, 114, 'EXAM ROUTINE', 'Half-Yearly Exam', 'Starts Next Sun'],
    [342, 62, 136, 106, 'SPORTS DAY', 'Inter-House', 'Football & Cricket'],
    [54, 186, 165, 102, 'FOUNDED 1956', 'Josephine Willes', '85 Kakrail, Dhaka'],
    [250, 188, 210, 100, 'EKUSHEY FEB', 'Shaheed Minar', 'Morning Tribute'],
  ] as const;

  for (const [px, py, pw, ph, h, l1, l2] of papers) {
    ctx.fillStyle = '#f6f5ef';
    ctx.fillRect(px, py, pw, ph);
    // Red pushpin
    ctx.fillStyle = '#d12c2c';
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b2b44';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(h, px + pw / 2, py + 32);
    ctx.fillStyle = '#3d4854';
    ctx.font = '11px sans-serif';
    ctx.fillText(l1, px + pw / 2, py + 56);
    ctx.fillText(l2, px + pw / 2, py + 76);
  }

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Kakrail street coaching banner right next to the Main Gate (seen in ref_1, ref_6!).
 */
export function createCoachingBannerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#f5f2e6';
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#c42126';
  ctx.fillRect(0, 0, 512, 66);
  ctx.fillStyle = '#1d3c78';
  ctx.fillRect(0, 246, 512, 74);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S.S.C / H.S.C COACHING', 256, 44);

  ctx.fillStyle = '#b61d22';
  ctx.font = '700 44px "Noto Sans Bengali", sans-serif';
  ctx.fillText('একাউন্টিং ও ফিন্যান্স', 256, 134);
  ctx.fillStyle = '#1d3c78';
  ctx.font = '700 34px "Noto Sans Bengali", sans-serif';
  ctx.fillText('ফিজিক্স • কেমিস্ট্রি • ম্যাথ', 256, 198);

  ctx.fillStyle = '#ffd659';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('85/A KAKRAIL MORE, DHAKA', 256, 292);

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Dhaka surrounding mid-rise / high-rise procedural window facade textures.
 */
export function createDhakaTowerFacadeTexture(
  wallHex: string,
  accentHex: string,
  glassHex = '#2a4158',
  cols = 4,
  rows = 4
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle weathering gradient
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 8);
  }

  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    // Floor accent band
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, r * ch, 512, 10);
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + cw * 0.16;
      const wy = r * ch + ch * 0.22;
      const ww = cw * 0.68;
      const wh = ch * 0.58;
      ctx.fillStyle = glassHex;
      ctx.fillRect(wx, wy, ww, wh);
      // Sky highlight + warm interior hint on occasional windows
      ctx.fillStyle =
        (r * 7 + col * 13) % 5 === 0
          ? 'rgba(248, 224, 175, 0.22)'
          : 'rgba(155, 200, 240, 0.18)';
      ctx.fillRect(wx + 3, wy + 3, ww - 6, wh * 0.45);
      // Window divider
      ctx.fillStyle = wallHex;
      ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
    }
  }

  return finalizeTexture(c, 1, 1, true);
}

/**
 * Simple framed signage / room number / street sign texture.
 */
export function createSignTexture(
  title: string,
  subtitle: string,
  bg = '#1b3d6f',
  fg = '#ffffff',
  border = '#f2c15a'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 148);

  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.font = '800 42px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
  ctx.fillText(title, 256, subtitle ? 68 : 92);

  if (subtitle) {
    ctx.fillStyle = border;
    ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(subtitle, 256, 120);
  }
  return finalizeTexture(c, 1, 1, true);
}

/**
 * Wood grain texture for school benches & classroom doors.
 */
export function createWoodTexture(base = '#8f5a30', grain = '#6b3e1d'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grain;
  ctx.globalAlpha = 0.35;
  for (let y = 0; y < 256; y += 5) {
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 6, 170, y + (Math.random() - 0.5) * 6, 256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, 1, 1, true);
}
