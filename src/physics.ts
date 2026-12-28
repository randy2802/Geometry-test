import {
  CEILING_Y,
  COYOTE_TIME,
  CUBE_GRAVITY,
  CUBE_JUMP_VEL,
  GRID_SIZE,
  JUMP_BUFFER_TIME,
  MAX_FALL_SPEED,
  ORB_JUMP_VEL,
  PAD_JUMP_VEL,
  PLAYER_SIZE,
  SHIP_GRAVITY,
  SHIP_MAX_VY,
  SHIP_THRUST,
  getBaseSpeed,
} from './constants';
import type { LevelObject, PlayerState } from './types';

export interface PhysicsEvents {
  jumped: boolean;
  padHit: boolean;
  orbHit: boolean;
  portalHit: boolean;
  died: boolean;
  finished: boolean;
}

export interface InputState {
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  orbBufferTimer: number;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/**
 * Advances player physics and resolves collisions over a single fixed timestep.
 */
export function stepPhysics(
  player: PlayerState,
  objects: LevelObject[],
  bpm: number,
  levelLengthPx: number,
  input: InputState,
  dt: number
): PhysicsEvents {
  const events: PhysicsEvents = {
    jumped: false,
    padHit: false,
    orbHit: false,
    portalHit: false,
    died: false,
    finished: false,
  };

  if (player.isDead || player.hasFinished) {
    return events;
  }

  const prevX = player.x;
  const prevY = player.y;

  // Horizontal scroll synced to BPM & active speed multiplier
  const speed = getBaseSpeed(bpm) * player.speedMult;
  player.x += speed * dt;

  if (player.x >= levelLengthPx) {
    player.x = levelLengthPx;
    player.hasFinished = true;
    events.finished = true;
    return events;
  }

  // Coyote time & input buffer updates
  if (player.isGrounded) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = JUMP_BUFFER_TIME;
    input.orbBufferTimer = JUMP_BUFFER_TIME;
  } else if (input.jumpHeld && player.mode === 'cube') {
    // Holding jump auto-jumps immediately on consecutive cube landings
    player.jumpBufferTimer = Math.max(player.jumpBufferTimer, 0.03);
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  // Allow holding jump into an orb as well as buffered taps
  const canTriggerOrb = input.orbBufferTimer > 0 || input.jumpHeld;
  input.orbBufferTimer = Math.max(0, input.orbBufferTimer - dt);

  // Mode-specific vertical motion
  if (player.mode === 'cube') {
    player.vy = Math.max(MAX_FALL_SPEED, player.vy + CUBE_GRAVITY * dt);
    player.y += player.vy * dt;

    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
      player.isGrounded = true;
    } else {
      player.isGrounded = false;
    }
  } else {
    const accel = input.jumpHeld ? SHIP_THRUST : SHIP_GRAVITY;
    player.vy = Math.max(-SHIP_MAX_VY, Math.min(SHIP_MAX_VY, player.vy + accel * dt));
    player.y += player.vy * dt;

    if (player.y <= 0) {
      player.y = 0;
      player.vy = Math.max(0, player.vy);
      player.isGrounded = true;
    } else {
      player.isGrounded = false;
    }

    if (player.y + PLAYER_SIZE >= CEILING_Y) {
      player.y = CEILING_Y - PLAYER_SIZE;
      player.vy = Math.min(0, player.vy);
    }
  }

  const minX = player.x - GRID_SIZE * 2;
  const maxX = player.x + PLAYER_SIZE + GRID_SIZE * 2;

  // Pass 1: Solid blocks & platforms
  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    if (obj.type !== 'block') continue;

    const bx = obj.x * GRID_SIZE;
    const bw = (obj.w ?? 1) * GRID_SIZE;
    if (bx + bw < minX || bx > maxX) continue;

    const by = obj.y * GRID_SIZE;
    const bh = (obj.h ?? 1) * GRID_SIZE;

    if (rectsOverlap(player.x + 2, player.y, PLAYER_SIZE - 4, PLAYER_SIZE, bx, by, bw, bh)) {
      const blockTop = by + bh;
      if (prevY >= blockTop - 15 && player.vy <= 0) {
        player.y = blockTop;
        player.vy = 0;
        player.isGrounded = true;
      } else if (
        player.mode === 'ship' &&
        prevY + PLAYER_SIZE <= by + 15 &&
        player.vy >= 0
      ) {
        player.y = by - PLAYER_SIZE;
        player.vy = 0;
      } else if (prevX + PLAYER_SIZE <= bx + 16 || player.mode === 'cube') {
        player.isDead = true;
        events.died = true;
        return events;
      }
    }
  }

  // Pass 2: Cube jump execution (supports coyote time + jump buffer)
  if (
    player.mode === 'cube' &&
    (player.isGrounded || player.coyoteTimer > 0) &&
    player.jumpBufferTimer > 0
  ) {
    player.vy = CUBE_JUMP_VEL;
    player.isGrounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    events.jumped = true;
  }

  // Pass 3: Pads, orbs, portals, and forgiving inner spike hitboxes
  const pxInner = player.x + 6;
  const pyInner = player.y + 6;
  const psInner = PLAYER_SIZE - 12;

  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    if (obj.type === 'block') continue;

    const bx = obj.x * GRID_SIZE;
    if (bx + GRID_SIZE * 2 < minX || bx > maxX) continue;
    const by = obj.y * GRID_SIZE;

    switch (obj.type) {
      case 'spike': {
        const hx = bx + GRID_SIZE * 0.32;
        const hw = GRID_SIZE * 0.36;
        const hy = by;
        const hh = GRID_SIZE * 0.5;
        if (rectsOverlap(pxInner, pyInner, psInner, psInner, hx, hy, hw, hh)) {
          player.isDead = true;
          events.died = true;
          return events;
        }
        break;
      }
      case 'spike_down': {
        const hx = bx + GRID_SIZE * 0.32;
        const hw = GRID_SIZE * 0.36;
        const hy = by + GRID_SIZE * 0.5;
        const hh = GRID_SIZE * 0.5;
        if (rectsOverlap(pxInner, pyInner, psInner, psInner, hx, hy, hw, hh)) {
          player.isDead = true;
          events.died = true;
          return events;
        }
        break;
      }
      case 'pad': {
        if (
          !obj.triggered &&
          rectsOverlap(player.x, player.y, PLAYER_SIZE, PLAYER_SIZE, bx, by, GRID_SIZE, GRID_SIZE * 0.42)
        ) {
          obj.triggered = true;
          player.vy = PAD_JUMP_VEL;
          player.isGrounded = false;
          player.coyoteTimer = 0;
          player.jumpBufferTimer = 0;
          events.padHit = true;
        }
        break;
      }
      case 'orb': {
        // Orbs require an active jump tap or held jump once airborne
        if (!obj.triggered && canTriggerOrb && (input.orbBufferTimer > 0 || !player.isGrounded)) {
          const cx = bx + GRID_SIZE * 0.5;
          const cy = by + GRID_SIZE * 0.5;
          const dx = player.x + PLAYER_SIZE * 0.5 - cx;
          const dy = player.y + PLAYER_SIZE * 0.5 - cy;
          const radius = GRID_SIZE * 0.82;
          if (dx * dx + dy * dy <= radius * radius) {
            obj.triggered = true;
            input.orbBufferTimer = 0;
            player.jumpBufferTimer = 0;
            player.vy = ORB_JUMP_VEL;
            player.isGrounded = false;
            events.orbHit = true;
          }
        }
        break;
      }
      case 'portal_ship': {
        if (
          !obj.triggered &&
          rectsOverlap(player.x, player.y, PLAYER_SIZE, PLAYER_SIZE, bx, by, GRID_SIZE, GRID_SIZE * 3)
        ) {
          obj.triggered = true;
          if (player.mode !== 'ship') {
            player.mode = 'ship';
            events.portalHit = true;
          }
        }
        break;
      }
      case 'portal_cube': {
        if (
          !obj.triggered &&
          rectsOverlap(player.x, player.y, PLAYER_SIZE, PLAYER_SIZE, bx, by, GRID_SIZE, GRID_SIZE * 3)
        ) {
          obj.triggered = true;
          if (player.mode !== 'cube') {
            player.mode = 'cube';
            events.portalHit = true;
          }
        }
        break;
      }
      case 'speed_1x': {
        if (
          !obj.triggered &&
          rectsOverlap(player.x, player.y, PLAYER_SIZE, PLAYER_SIZE, bx, by, GRID_SIZE, GRID_SIZE * 3)
        ) {
          obj.triggered = true;
          if (player.speedMult !== 1) {
            player.speedMult = 1;
            events.portalHit = true;
          }
        }
        break;
      }
      case 'speed_15x': {
        if (
          !obj.triggered &&
          rectsOverlap(player.x, player.y, PLAYER_SIZE, PLAYER_SIZE, bx, by, GRID_SIZE, GRID_SIZE * 3)
        ) {
          obj.triggered = true;
          if (player.speedMult !== 1.5) {
            player.speedMult = 1.5;
            events.portalHit = true;
          }
        }
        break;
      }
    }
  }

  // Visual rotation
  if (player.mode === 'cube') {
    if (!player.isGrounded) {
      player.rotation += 6.6 * dt;
    } else {
      const target = Math.round(player.rotation / (Math.PI / 2)) * (Math.PI / 2);
      player.rotation += (target - player.rotation) * Math.min(1, 24 * dt);
    }
  } else {
    const targetTilt = Math.max(-0.55, Math.min(0.55, -player.vy * 0.00085));
    player.rotation += (targetTilt - player.rotation) * Math.min(1, 14 * dt);
  }

  return events;
}
