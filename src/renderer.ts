import {
  CEILING_Y,
  GRID_SIZE,
  GROUND_HEIGHT,
  PLAYER_SCREEN_X_RATIO,
  PLAYER_SIZE,
  VIRTUAL_HEIGHT,
} from './constants';
import type { Checkpoint, LevelData, LevelObject, Particle, PlayerState } from './types';

/**
 * High-DPI HTML5 Canvas renderer.
 * Maintains a fixed virtual height (540px) while adapting width to fill any viewport.
 */
export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private virtualWidth = 960;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width || window.innerWidth);
    const height = Math.max(240, rect.height || window.innerHeight);

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);

    const scale = height / VIRTUAL_HEIGHT;
    this.virtualWidth = width / scale;

    this.ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }

  /**
   * Converts world Y (0 = ground, positive = up) to canvas Y (top = 0).
   */
  private toScreenY(worldY: number, height = 0): number {
    return VIRTUAL_HEIGHT - GROUND_HEIGHT - worldY - height;
  }

  public render(
    level: LevelData,
    player: PlayerState,
    particles: Particle[],
    checkpoints: Checkpoint[],
    shakeAmount: number,
    beatPulse: number,
    timeSec: number
  ): void {
    const ctx = this.ctx;
    const vw = this.virtualWidth;
    const vh = VIRTUAL_HEIGHT;
    const theme = level.theme;

    ctx.save();

    // Apply screen shake on death
    if (shakeAmount > 0.2) {
      const sx = (Math.random() - 0.5) * shakeAmount * 2;
      const sy = (Math.random() - 0.5) * shakeAmount * 2;
      ctx.translate(sx, sy);
    }

    // 1. Sky / Background gradient with subtle beat pulse
    const bgGrad = ctx.createLinearGradient(0, 0, 0, vh - GROUND_HEIGHT);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, vw + 40, vh + 40);

    // Subtle parallax geometric pillars synced to beat
    const cameraX = player.x - vw * PLAYER_SCREEN_X_RATIO;
    const parallaxOffset = (cameraX * 0.22) % 180;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.02 + beatPulse * 0.03})`;
    for (let px = -parallaxOffset; px < vw + 180; px += 180) {
      ctx.fillRect(px, 40, 48, vh - GROUND_HEIGHT - 80);
    }

    // Speed lines when 1.5x is active
    if (player.speedMult > 1 && !player.isDead) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ly = 50 + ((i * 67) % (vh - GROUND_HEIGHT - 90));
        const lx = vw - (((timeSec * 1400 + i * 210) % (vw + 240)));
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 95, ly);
        ctx.stroke();
      }
    }

    // Ceiling line in Ship mode
    if (player.mode === 'ship') {
      const ceilScreenY = this.toScreenY(CEILING_Y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(0, 0, vw, ceilScreenY);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ceilScreenY);
      ctx.lineTo(vw, ceilScreenY);
      ctx.stroke();
    }

    // 2. Render visible level objects
    const minWorldX = cameraX - GRID_SIZE * 2;
    const maxWorldX = cameraX + vw + GRID_SIZE * 2;

    for (let i = 0; i < level.objects.length; i++) {
      const obj = level.objects[i];
      const ox = obj.x * GRID_SIZE;
      const ow = (obj.w ?? 1) * GRID_SIZE;
      if (ox + ow < minWorldX || ox > maxWorldX) continue;

      this.drawObject(ctx, obj, ox - cameraX, level, timeSec);
    }

    // Finish gate
    const finishWorldX = level.lengthGrid * GRID_SIZE;
    if (finishWorldX >= minWorldX && finishWorldX <= maxWorldX) {
      const fx = finishWorldX - cameraX;
      const gateGrad = ctx.createLinearGradient(fx, 0, fx + 36, 0);
      gateGrad.addColorStop(0, theme.accent);
      gateGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gateGrad;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(fx, 0, 36, vh - GROUND_HEIGHT);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.lineTo(fx, vh - GROUND_HEIGHT);
      ctx.stroke();
    }

    // 3. Practice checkpoints
    for (let i = 0; i < checkpoints.length; i++) {
      const cp = checkpoints[i];
      if (cp.x < minWorldX || cp.x > maxWorldX) continue;
      const cx = cp.x - cameraX + PLAYER_SIZE * 0.5;
      const cy = this.toScreenY(cp.y + PLAYER_SIZE * 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#34d399';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.restore();
    }

    // 4. Particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      const sx = p.x - cameraX;
      const sy = this.toScreenY(p.y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'square') {
        ctx.fillRect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 5. Player
    if (!player.isDead) {
      this.drawPlayer(ctx, player, cameraX, level);
    }

    // 6. Ground strip
    const groundY = vh - GROUND_HEIGHT;
    ctx.fillStyle = theme.groundFill;
    ctx.fillRect(-20, groundY, vw + 40, GROUND_HEIGHT + 20);

    // Moving ground tick marks for speed sensation
    const groundScroll = cameraX % GRID_SIZE;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    for (let gx = -groundScroll; gx < vw + GRID_SIZE; gx += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(gx, groundY);
      ctx.lineTo(gx - 16, groundY + GROUND_HEIGHT);
      ctx.stroke();
    }

    // Crisp glowing horizon line
    ctx.strokeStyle = theme.groundLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, groundY);
    ctx.lineTo(vw + 20, groundY);
    ctx.stroke();

    ctx.restore();
  }

  private drawObject(
    ctx: CanvasRenderingContext2D,
    obj: LevelObject,
    screenX: number,
    level: LevelData,
    timeSec: number
  ): void {
    const theme = level.theme;
    const by = obj.y * GRID_SIZE;

    switch (obj.type) {
      case 'block': {
        const bw = (obj.w ?? 1) * GRID_SIZE;
        const bh = (obj.h ?? 1) * GRID_SIZE;
        const sy = this.toScreenY(by, bh);
        ctx.fillStyle = theme.blockFill;
        ctx.fillRect(screenX, sy, bw, bh);

        // Crisp bevel border
        ctx.strokeStyle = theme.blockStroke;
        ctx.lineWidth = 2;
        ctx.strokeRect(screenX + 1, sy + 1, bw - 2, bh - 2);

        // Top highlight edge
        ctx.fillStyle = theme.blockStroke;
        ctx.fillRect(screenX, sy, bw, 4);
        break;
      }

      case 'spike': {
        const syBottom = this.toScreenY(by);
        const syTop = syBottom - GRID_SIZE;
        ctx.beginPath();
        ctx.moveTo(screenX + 2, syBottom);
        ctx.lineTo(screenX + GRID_SIZE * 0.5, syTop + 3);
        ctx.lineTo(screenX + GRID_SIZE - 2, syBottom);
        ctx.closePath();

        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Inner danger core
        ctx.beginPath();
        ctx.moveTo(screenX + GRID_SIZE * 0.28, syBottom - 4);
        ctx.lineTo(screenX + GRID_SIZE * 0.5, syTop + 16);
        ctx.lineTo(screenX + GRID_SIZE * 0.72, syBottom - 4);
        ctx.closePath();
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        break;
      }

      case 'spike_down': {
        const syBottom = this.toScreenY(by);
        const syTop = syBottom - GRID_SIZE;
        ctx.beginPath();
        ctx.moveTo(screenX + 2, syTop);
        ctx.lineTo(screenX + GRID_SIZE * 0.5, syBottom - 3);
        ctx.lineTo(screenX + GRID_SIZE - 2, syTop);
        ctx.closePath();

        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(screenX + GRID_SIZE * 0.28, syTop + 4);
        ctx.lineTo(screenX + GRID_SIZE * 0.5, syBottom - 16);
        ctx.lineTo(screenX + GRID_SIZE * 0.72, syTop + 4);
        ctx.closePath();
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        break;
      }

      case 'pad': {
        const syBottom = this.toScreenY(by);
        const padH = 12;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(screenX + 4, syBottom - padH, GRID_SIZE - 8, padH);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(screenX + 8, syBottom - padH - 3, GRID_SIZE - 16, 4);
        break;
      }

      case 'orb': {
        const cx = screenX + GRID_SIZE * 0.5;
        const cy = this.toScreenY(by + GRID_SIZE * 0.5);
        const pulse = 1 + Math.sin(timeSec * 8) * 0.1;
        const radius = 15 * pulse;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = obj.triggered ? 'rgba(250,204,21,0.25)' : 'rgba(250,204,21,0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = obj.triggered ? '#a16207' : '#facc15';
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'portal_ship':
      case 'portal_cube':
      case 'speed_1x':
      case 'speed_15x': {
        const syBottom = this.toScreenY(by);
        const portalH = GRID_SIZE * 2.8;
        const syTop = syBottom - portalH;
        const cx = screenX + GRID_SIZE * 0.5;

        let color = '#00e5ff';
        let label = 'CUBE';
        if (obj.type === 'portal_ship') {
          color = '#f59e0b';
          label = 'SHIP';
        } else if (obj.type === 'speed_1x') {
          color = '#38bdf8';
          label = '1x';
        } else if (obj.type === 'speed_15x') {
          color = '#fb7185';
          label = '1.5x';
        }

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, syTop + portalH * 0.5, 16, portalH * 0.46, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.2;
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, cx, syTop - 8);
        ctx.restore();
        break;
      }
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    cameraX: number,
    level: LevelData
  ): void {
    const theme = level.theme;
    const screenX = player.x - cameraX;
    const screenY = this.toScreenY(player.y, PLAYER_SIZE);
    const cx = screenX + PLAYER_SIZE * 0.5;
    const cy = screenY + PLAYER_SIZE * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(player.rotation);

    if (player.mode === 'cube') {
      const half = PLAYER_SIZE * 0.5;
      // Outer cube
      ctx.fillStyle = theme.playerPrimary;
      ctx.fillRect(-half, -half, PLAYER_SIZE, PLAYER_SIZE);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeRect(-half + 1.5, -half + 1.5, PLAYER_SIZE - 3, PLAYER_SIZE - 3);

      // Inner geometric core
      ctx.fillStyle = theme.playerSecondary;
      ctx.fillRect(-half * 0.45, -half * 0.45, PLAYER_SIZE * 0.45, PLAYER_SIZE * 0.45);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-half * 0.45, -half * 0.45, PLAYER_SIZE * 0.45, PLAYER_SIZE * 0.45);
    } else {
      // Sleek aerodynamic ship + mini cube pilot
      ctx.fillStyle = theme.playerSecondary;
      ctx.beginPath();
      ctx.moveTo(22, 2);
      ctx.lineTo(-18, -14);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-20, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cockpit cube
      ctx.fillStyle = theme.playerPrimary;
      ctx.fillRect(-8, -12, 16, 16);
      ctx.strokeRect(-8, -12, 16, 16);
    }

    ctx.restore();
  }
}
