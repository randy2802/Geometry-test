/**
 * Tuned physics, timing, and layout constants.
 * Coordinate system:
 *   x: pixels from level start (increases right)
 *   y: pixels above the ground line (0 = resting on ground, positive = up)
 */

export const GRID_SIZE = 48; // 1 grid unit = 48 virtual pixels
export const VIRTUAL_HEIGHT = 540; // Fixed virtual viewport height in px
export const GROUND_HEIGHT = 96; // Height of the ground strip at bottom of screen
export const CEILING_Y = VIRTUAL_HEIGHT - GROUND_HEIGHT - 36; // Playable ceiling height above ground (~408px = 8.5 grid units)

// Fixed timestep for deterministic, tight physics
export const FIXED_DT = 1 / 120; // 120 Hz physics step
export const MAX_FRAME_DT = 0.05; // Clamp delta-time to prevent tunneling on tab switch

// Player dimensions (in virtual pixels)
export const PLAYER_SIZE = 42; // Slightly smaller than 48px grid for clean visual clearance
export const PLAYER_SCREEN_X_RATIO = 0.24; // Player sits at 24% of viewport width

// Cube physics
export const CUBE_GRAVITY = -3400; // px/s^2 (negative = pulls down toward y=0)
export const CUBE_JUMP_VEL = 860; // px/s upward -> max height ~108.7px (2.26 grid units)
export const PAD_JUMP_VEL = 1140; // px/s upward -> max height ~191px (3.98 grid units)
export const ORB_JUMP_VEL = 860; // px/s upward
export const MAX_FALL_SPEED = -1400; // Terminal velocity downward

// Ship physics
export const SHIP_GRAVITY = -1650; // px/s^2 downward when released
export const SHIP_THRUST = 2150; // px/s^2 upward when holding input
export const SHIP_MAX_VY = 620; // Max upward/downward vertical speed in ship mode

// Game feel & responsiveness
export const COYOTE_TIME = 0.075; // 75ms grace period after leaving a ledge
export const JUMP_BUFFER_TIME = 0.11; // 110ms input buffer before landing
export const DEATH_RESPAWN_DELAY = 0.35; // Brief shatter/shake before instant respawn

// Practice mode
export const AUTO_CHECKPOINT_INTERVAL = 2.4; // seconds between auto-checkpoints when safe

/**
 * Computes base horizontal scroll speed (px/s) from level BPM.
 * At 1x speed, 1 musical beat = 4 grid units, so grid coordinates align to the beat.
 */
export function getBaseSpeed(bpm: number): number {
  return (bpm / 60) * 4 * GRID_SIZE;
}
