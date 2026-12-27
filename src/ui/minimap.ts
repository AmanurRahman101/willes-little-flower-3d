import osmData from '../data/osmCampus.json';

/**
 * Interactive 1:1 OpenStreetMap Mini-Map rendered on Canvas.
 * Displays real Willes campus footprints, Kakrail Road, Foot Overbridge,
 * live player marker + FOV cone, and click-to-teleport!
 */
export class CampusMiniMap {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scale = 1.15; // px per meter (shows ~163m x 163m centered on campus)
  private readonly centerX = 94;
  private readonly centerY = 94;

  constructor(
    canvas: HTMLCanvasElement,
    onTeleportXZ: (x: number, z: number) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const wx = (px - this.centerX) / this.scale;
      const wz = (py - this.centerY) / this.scale + 4;
      onTeleportXZ(wx, wz);
    });
  }

  private toCanvas(x: number, z: number): [number, number] {
    return [this.centerX + x * this.scale, this.centerY + (z - 4) * this.scale];
  }

  public render(playerX: number, playerZ: number, yawRad: number): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = '#0e1520';
    ctx.fillRect(0, 0, w, h);

    // Subtle 20m metric grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let g = -80; g <= 80; g += 20) {
      const [gx] = this.toCanvas(g, 0);
      const [, gy] = this.toCanvas(0, g);
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Kakrail Road horizontal corridor
    const [, rY1] = this.toCanvas(0, 47);
    const [, rY2] = this.toCanvas(0, 70);
    ctx.fillStyle = '#252f3d';
    ctx.fillRect(0, rY1, w, rY2 - rY1);

    // Surrounding OSM buildings
    ctx.fillStyle = 'rgba(105, 122, 145, 0.35)';
    for (const b of osmData.surrounding) {
      const [cx, cz] = b.center;
      if (Math.abs(cx) > 90 || Math.abs(cz) > 90) continue;
      const pts = b.pts as [number, number][];
      if (pts.length < 3) continue;
      ctx.beginPath();
      pts.forEach(([px, pz], idx) => {
        const [sx, sy] = this.toCanvas(px, pz);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fill();
    }

    // Campus Boundary Polygon
    const boundary = (osmData.core['447737249']?.pts ?? []) as [number, number][];
    if (boundary.length > 2) {
      ctx.beginPath();
      boundary.forEach(([px, pz], idx) => {
        const [sx, sy] = this.toCanvas(px, pz);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(54, 110, 82, 0.38)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Color-coded Willes Hero Buildings on mini-map
    const drawRect = (x1: number, z1: number, x2: number, z2: number, color: string) => {
      const [sx1, sy1] = this.toCanvas(x1, z1);
      const [sx2, sy2] = this.toCanvas(x2, z2);
      ctx.fillStyle = color;
      ctx.fillRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
    };

    drawRect(-33.6, 11.6, -21.8, 41.1, '#d6574c');  // 12F Red-Grid Tower
    drawRect(-35.6, -14.6, -24.8, 10.8, '#963b3a'); // 2F Maroon Office
    drawRect(13.5, -44.0, 37.5, -4.5, '#4b86c4');   // 6F Blue Building
    drawRect(-25.0, -58.0, -7.8, -20.0, '#a36e50'); // NW Brick Wing
    drawRect(-7.8, -61.0, 27.5, -45.5, '#8f5d42');  // North Brick Wing
    drawRect(7.5, 1.0, 12.8, 31.0, '#d6a442');      // Canteen
    drawRect(5.4, 44.2, 8.6, 73.2, '#e2e8f0');      // Kakrail Foot Overbridge!

    // Shaheed Minar & Fountain dots
    const [smx, smy] = this.toCanvas(-7.2, -11.6);
    ctx.fillStyle = '#f87171';
    ctx.beginPath(); ctx.arc(smx, smy, 3.2, 0, Math.PI * 2); ctx.fill();

    const [fx, fy] = this.toCanvas(4.5, -30.5);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, Math.PI * 2); ctx.fill();

    // Player Position + Viewing Cone
    const [px, py] = this.toCanvas(playerX, playerZ);
    const lookAngle = -yawRad - Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(248, 200, 108, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 18, lookAngle - 0.52, lookAngle + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
