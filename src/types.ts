/**
 * Core game state interfaces and JSON level schema for Pulse Dash.
 */

export type GameMode = 'cube' | 'ship';
export type SpeedMultiplier = 1 | 1.5;

export type LevelObjectType =
  | 'block'
  | 'spike'
  | 'spike_down'
  | 'pad'
  | 'orb'
  | 'portal_ship'
  | 'portal_cube'
  | 'speed_1x'
  | 'speed_15x';

/**
 * Single grid object in a level.
 * x: horizontal grid units from level start (0 = start)
 * y: vertical grid units above ground (0 = sitting on ground)
 */
export interface LevelObject {
  type: LevelObjectType;
  x: number;
  y: number;
  w?: number;
  h?: number;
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
 * JSON-serializable schema for adding custom levels.
 */
export interface LevelData {
  id: string;
  name: string;
  subtitle: string;
  difficulty: 'Normal' | 'Hard';
  bpm: number;
  lengthGrid: number;
  theme: LevelTheme;
  /** 16-step MIDI note array for bass synth (0 = rest) */
  bassPattern: number[];
  /** 16-step MIDI note array for lead synth (0 = rest) */
  leadPattern: number[];
  objects: LevelObject[];
}

export interface PlayerState {
  x: number;
  y: number;
  vy: number;
  mode: GameMode;
  speedMult: SpeedMultiplier;
  isGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  rotation: number;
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
