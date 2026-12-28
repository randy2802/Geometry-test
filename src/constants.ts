/**
 * Physics, timing, and layout constants.
 * World coordinates:
 *   x: pixels from level start (increases right)
 *   y: pixels above the ground plane (0 = resting on ground, positive = up)
 */

export const GRID_SIZE = 48;
export const VIRTUAL_HEIGHT = 540;
export const GROUND_HEIGHT = 96;
export const CEILING_Y = VIRTUAL_HEIGHT - GROUND_HEIGHT - 36; // 408px (~8.5 grid units)

// Fixed 120Hz physics step with clamped frame delta
export const FIXED_DT = 1 / 120;
export const MAX_FRAME_DT = 0.05;

// Player geometry
export const PLAYER_SIZE = 42;
export const PLAYER_SCREEN_X_RATIO = 0.24;

// Cube kinematics
export const CUBE_GRAVITY = -3400;
export const CUBE_JUMP_VEL = 860;
export const PAD_JUMP_VEL = 1140;
export const ORB_JUMP_VEL = 880;
export const MAX_FALL_SPEED = -1400;

// Ship kinematics
export const SHIP_GRAVITY = -1650;
export const SHIP_THRUST = 2150;
export const SHIP_MAX_VY = 620;

// Input responsiveness
export const COYOTE_TIME = 0.075;
export const JUMP_BUFFER_TIME = 0.11;
export const DEATH_RESPAWN_DELAY = 0.32;

// Practice mode
export const AUTO_CHECKPOINT_INTERVAL = 2.4;

/**
 * Base horizontal speed (px/s) locked to BPM: 4 grid units per quarter-note beat at 1x speed.
 */
export function getBaseSpeed(bpm: number): number {
  return (bpm / 60) * 4 * GRID_SIZE;
}
