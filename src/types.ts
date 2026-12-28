/**
 * Core types and JSON level schema for Pulse Dash.
 */

export type GameMode = 'cube' | 'ship';
export type SpeedMultiplier = 1 | 1.5;

export type LevelObjectType =
  | 'block'
  | 'spike'
  | 'spike_down' // Ceiling spike for Ship mode
  | 'pad'
  | 'orb'
  | 'portal_ship'
  | 'portal_cube'
  | 'speed_1x'
  | 'speed_15x';

/**
 * A single object placed on the level's 2D grid.
 * Coordinates are in grid units:
 * - x: horizontal distance from level start (0 = start)
 * - y: height in grid units ABOVE the ground (0 = sitting on ground, 1 = 1 block up, etc.)
 */
export interface LevelObject {
  type: LevelObjectType;
  x: number;
  y: number;
  /** Optional width in grid units (defaults to 1, mainly for blocks) */
  w?: number;
  /** Optional height in grid units (defaults to 1, mainly for blocks) */
  h?: number;
  /** Runtime flag for one-time triggers like orbs/pads/portals */
  triggered?: boolean;
}

export interface LevelTheme {
  bgTop: string;
  bgBottom: string;
  groundFill: string;
  groundLine: string;
  accent: string;
  blockFill: string;
  blockStroke: string;
  playerPrimary: string;
  playerSecondary: string;
}

/**
 * JSON-serializable level definition.
 * Add new levels by creating a JSON object matching this interface.
 */
export interface LevelData {
  id: string;
  name: string;
  subtitle: string;
  difficulty: 'Normal' | 'Hard';
  bpm: number;
  /** Total level length in grid units */
  lengthGrid: number;
  theme: LevelTheme;
  /** Bassline MIDI notes per 16th/8th step for procedural synth */
  bassPattern: number[];
  /** Lead synth MIDI notes per step (0 = rest) */
  leadPattern: number[];
  objects: LevelObject[];
}

export interface PlayerState {
  x: number; // world X in px
  y: number; // world Y in px (0 = ground level, positive = UP)
  vy: number; // vertical velocity in px/s (positive = UP)
  mode: GameMode;
  speedMult: SpeedMultiplier;
  isGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  rotation: number; // radians
  isDead: boolean;
  deathTimer: number;
  hasFinished: boolean;
}

export interface Checkpoint {
  x: number;
  y: number;
  vy: number;
  mode: GameMode;
  speedMult: SpeedMultiplier;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'square' | 'circle';
}

export interface LevelStats {
  bestPercent: number;
  completed: boolean;
  attempts: number;
}
