import { SynthAudio } from './audio';
import {
  AUTO_CHECKPOINT_INTERVAL,
  DEATH_RESPAWN_DELAY,
  FIXED_DT,
  GRID_SIZE,
  MAX_FRAME_DT,
  PLAYER_SIZE,
} from './constants';
import { stepPhysics, type InputState } from './physics';
import { GameRenderer } from './renderer';
import { saveLevelProgress } from './storage';
import type { Checkpoint, LevelData, LevelObject, Particle, PlayerState } from './types';

export interface HudSnapshot {
  attempt: number;
  percent: number;
  mode: 'cube' | 'ship';
  speedMult: 1 | 1.5;
  practiceMode: boolean;
  checkpointsCount: number;
  isPaused: boolean;
}

export interface GameCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (level: LevelData, attempts: number, practiceMode: boolean) => void;
  onPauseChange: (paused: boolean) => void;
}

/**
 * Fixed-timestep game loop, particle emitter, instant respawn, and Practice Mode manager.
 */
export class GameEngine {
  private renderer: GameRenderer;
  private audio: SynthAudio;
  private callbacks: GameCallbacks;

  private level!: LevelData;
  private activeObjects: LevelObject[] = [];
  private player!: PlayerState;
  private particles: Particle[] = [];
  private checkpoints: Checkpoint[] = [];

  private input: InputState = {
    jumpHeld: false,
    jumpJustPressed: false,
    orbBufferTimer: 0,
  };

  private attempt = 1;
  private practiceMode = false;
  private isRunning = false;
  private isPaused = false;
  private rafId = 0;
  private lastFrameTime = 0;
  private accumulator = 0;
  private totalTime = 0;
  private shakeAmount = 0;
  private autoCheckpointTimer = 0;
  private lastHudPercent = -1;

  constructor(canvas: HTMLCanvasElement, audio: SynthAudio, callbacks: GameCallbacks) {
    this.renderer = new GameRenderer(canvas);
    this.audio = audio;
    this.callbacks = callbacks;
  }

  public resize(): void {
    this.renderer.resize();
  }

  public startLevel(level: LevelData, practiceMode: boolean): void {
    this.level = level;
    this.practiceMode = practiceMode;
    this.attempt = 1;
    this.checkpoints = [];
    this.isPaused = false;
    this.isRunning = true;
    this.accumulator = 0;
    this.audio.init();
    this.audio.resetMusic();
    this.resetRun(true);

    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public togglePause(): void {
    if (!this.isRunning || this.player.hasFinished) return;
    this.isPaused = !this.isPaused;
    this.callbacks.onPauseChange(this.isPaused);
    this.emitHud(true);
  }

  public setPaused(paused: boolean): void {
    if (!this.isRunning) return;
    this.isPaused = paused;
    this.callbacks.onPauseChange(this.isPaused);
    this.emitHud(true);
  }

  public restartFromStart(): void {
    if (!this.isRunning) return;
    this.isPaused = false;
    this.checkpoints = [];
    this.attempt += 1;
    this.audio.resetMusic();
    this.resetRun(true);
    this.callbacks.onPauseChange(false);
  }

  public togglePracticeMode(): boolean {
    this.practiceMode = !this.practiceMode;
    if (!this.practiceMode) {
      this.checkpoints = [];
    }
    this.emitHud(true);
    return this.practiceMode;
  }

  public placeManualCheckpoint(): void {
    if (!this.isRunning || !this.practiceMode || this.player.isDead || this.player.hasFinished) {
      return;
    }
    this.checkpoints.push({
      x: this.player.x,
      y: this.player.y,
      vy: this.player.vy,
      mode: this.player.mode,
      speedMult: this.player.speedMult,
    });
    this.audio.playCheckpoint();
    this.emitHud(true);
  }

  public removeLastCheckpoint(): void {
    if (!this.isRunning || !this.practiceMode || this.checkpoints.length === 0) {
      return;
    }
    this.checkpoints.pop();
    this.emitHud(true);
  }

  public handlePressDown(): void {
    this.audio.init();
    if (!this.input.jumpHeld) {
      this.input.jumpJustPressed = true;
    }
    this.input.jumpHeld = true;
  }

  public handlePressUp(): void {
    this.input.jumpHeld = false;
  }

  private resetRun(fullReset: boolean): void {
    this.activeObjects = this.level.objects.map((o) => ({ ...o, triggered: false }));
    this.particles = [];
    this.shakeAmount = 0;
    this.autoCheckpointTimer = 0;
    this.input.jumpJustPressed = false;
    this.input.orbBufferTimer = 0;

    const cp =
      !fullReset && this.practiceMode && this.checkpoints.length > 0
        ? this.checkpoints[this.checkpoints.length - 1]
        : null;

    if (cp) {
      this.player = {
        x: cp.x,
        y: cp.y,
        vy: cp.vy,
        mode: cp.mode,
        speedMult: cp.speedMult,
        isGrounded: cp.y <= 0.5,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        rotation: 0,
        isDead: false,
        deathTimer: 0,
        hasFinished: false,
      };
      for (const obj of this.activeObjects) {
        if (obj.x * GRID_SIZE < cp.x - GRID_SIZE) {
          obj.triggered = true;
        }
      }
    } else {
      this.player = {
        x: 0,
        y: 0,
        vy: 0,
        mode: 'cube',
        speedMult: 1,
        isGrounded: true,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        rotation: 0,
        isDead: false,
        deathTimer: 0,
        hasFinished: false,
      };
      this.audio.resetMusic();
    }

    this.emitHud(true);
  }

  private loop = (now: number): void => {
    if (!this.isRunning) return;

    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const frameDt = Math.min(MAX_FRAME_DT, Math.max(0, rawDt));

    if (!this.isPaused) {
      this.totalTime += frameDt;
      this.accumulator += frameDt;

      this.audio.updateMusic(this.level, !this.player.isDead && !this.player.hasFinished);

      const levelLengthPx = this.level.lengthGrid * GRID_SIZE;

      while (this.accumulator >= FIXED_DT) {
        this.accumulator -= FIXED_DT;

        if (this.player.isDead) {
          this.player.deathTimer += FIXED_DT;
          if (this.player.deathTimer >= DEATH_RESPAWN_DELAY) {
            this.attempt += 1;
            this.resetRun(false);
          }
        } else if (!this.player.hasFinished) {
          const events = stepPhysics(
            this.player,
            this.activeObjects,
            this.level.bpm,
            levelLengthPx,
            this.input,
            FIXED_DT
          );
          this.input.jumpJustPressed = false;

          if (events.jumped) {
            this.audio.playJump();
            this.spawnBurst(
              this.player.x + PLAYER_SIZE * 0.5,
              this.player.y,
              7,
              this.level.theme.playerPrimary
            );
          }
          if (events.padHit) {
            this.audio.playPad();
            this.spawnBurst(this.player.x + PLAYER_SIZE * 0.5, this.player.y, 14, '#facc15');
          }
          if (events.orbHit) {
            this.audio.playOrb();
            this.spawnBurst(
              this.player.x + PLAYER_SIZE * 0.5,
              this.player.y + PLAYER_SIZE * 0.5,
              14,
              '#facc15'
            );
          }
          if (events.portalHit) {
            this.audio.playPortal();
            this.spawnBurst(
              this.player.x + PLAYER_SIZE * 0.5,
              this.player.y + PLAYER_SIZE * 0.5,
              18,
              '#ffffff'
            );
          }
          if (events.died) {
            this.audio.playDeath();
            this.shakeAmount = 14;
            this.spawnDeathShatter(
              this.player.x + PLAYER_SIZE * 0.5,
              this.player.y + PLAYER_SIZE * 0.5
            );
            const pct = (this.player.x / levelLengthPx) * 100;
            if (!this.practiceMode) {
              saveLevelProgress(this.level.id, pct, false, true);
            }
          }
          if (events.finished) {
            this.audio.playWin();
            this.spawnBurst(this.player.x, this.player.y + PLAYER_SIZE * 0.5, 36, '#34d399');
            if (!this.practiceMode) {
              saveLevelProgress(this.level.id, 100, true, true);
            }
            this.callbacks.onLevelComplete(this.level, this.attempt, this.practiceMode);
          }

          this.spawnTrail();

          if (this.practiceMode) {
            this.autoCheckpointTimer += FIXED_DT;
            if (
              this.autoCheckpointTimer >= AUTO_CHECKPOINT_INTERVAL &&
              (this.player.isGrounded || this.player.mode === 'ship')
            ) {
              this.autoCheckpointTimer = 0;
              this.checkpoints.push({
                x: this.player.x,
                y: this.player.y,
                vy: this.player.vy,
                mode: this.player.mode,
                speedMult: this.player.speedMult,
              });
              this.emitHud(true);
            }
          }
        }

        this.updateParticles(FIXED_DT);
        this.shakeAmount = Math.max(0, this.shakeAmount - 48 * FIXED_DT);
      }

      this.emitHud(false);
    }

    const beatPulse = this.audio.getBeatPulse(this.level.bpm);
    this.renderer.render(
      this.level,
      this.player,
      this.particles,
      this.checkpoints,
      this.shakeAmount,
      beatPulse,
      this.totalTime
    );

    this.rafId = requestAnimationFrame(this.loop);
  };

  private emitHud(force: boolean): void {
    const levelLengthPx = this.level.lengthGrid * GRID_SIZE;
    const pct = Math.min(100, Math.max(0, Math.floor((this.player.x / levelLengthPx) * 100)));
    if (force || pct !== this.lastHudPercent) {
      this.lastHudPercent = pct;
      this.callbacks.onHudUpdate({
        attempt: this.attempt,
        percent: pct,
        mode: this.player.mode,
        speedMult: this.player.speedMult,
        practiceMode: this.practiceMode,
        checkpointsCount: this.checkpoints.length,
        isPaused: this.isPaused,
      });
    }
  }

  private spawnTrail(): void {
    if (Math.random() > 0.45) return;
    if (this.player.mode === 'cube' && this.player.isGrounded) {
      this.particles.push({
        x: this.player.x + 4,
        y: this.player.y + 3,
        vx: -80 - Math.random() * 60,
        vy: 30 + Math.random() * 70,
        size: 4 + Math.random() * 3,
        life: 0.25,
        maxLife: 0.25,
        color: this.level.theme.playerPrimary,
        shape: 'square',
      });
    } else if (this.player.mode === 'ship') {
      this.particles.push({
        x: this.player.x - 4,
        y: this.player.y + PLAYER_SIZE * 0.45,
        vx: -140 - Math.random() * 80,
        vy: (Math.random() - 0.5) * 60,
        size: this.input.jumpHeld ? 7 : 4,
        life: 0.22,
        maxLife: 0.22,
        color: this.input.jumpHeld ? '#facc15' : this.level.theme.playerSecondary,
        shape: 'circle',
      });
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 5,
        life: 0.32 + Math.random() * 0.15,
        maxLife: 0.45,
        color,
        shape: 'square',
      });
    }
  }

  private spawnDeathShatter(x: number, y: number): void {
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 140 + Math.random() * 380;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 7,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color: i % 2 === 0 ? this.level.theme.playerPrimary : this.level.theme.playerSecondary,
        shape: 'square',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
}
