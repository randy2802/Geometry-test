import type { LevelData, LevelObject } from './types';

/**
 * Helper to create a run of spikes or blocks cleanly.
 */
function spikeRow(startX: number, count: number, y = 0): LevelObject[] {
  return Array.from({ length: count }, (_, i) => ({
    type: 'spike' as const,
    x: startX + i,
    y,
  }));
}

/**
 * Two handcrafted, BPM-synced levels.
 * Every 4 grid units = 1 musical beat at 1x speed.
 *
 * JSON Level Schema:
 *   {
 *     id: string,
 *     name: string,
 *     subtitle: string,
 *     difficulty: 'Normal' | 'Hard',
 *     bpm: number,
 *     lengthGrid: number,
 *     theme: { bgTop, bgBottom, groundFill, groundLine, accent, blockFill, blockStroke, playerPrimary, playerSecondary },
 *     bassPattern: number[], // MIDI notes (16 steps)
 *     leadPattern: number[], // MIDI notes (16 steps, 0 = rest)
 *     objects: Array<{ type, x, y, w?, h? }>
 *   }
 */
export const LEVELS: LevelData[] = [
  {
    id: 'neon-grid',
    name: 'Neon Grid',
    subtitle: '128 BPM • Rhythmic Intro & Ship Flight',
    difficulty: 'Normal',
    bpm: 128,
    lengthGrid: 216,
    theme: {
      bgTop: '#08101c',
      bgBottom: '#11223a',
      groundFill: '#050a12',
      groundLine: '#00e5ff',
      accent: '#00e5ff',
      blockFill: '#0e1d33',
      blockStroke: '#38bdf8',
      playerPrimary: '#00e5ff',
      playerSecondary: '#f59e0b',
    },
    // F# minor / A major driving synthwave progression
    bassPattern: [42, 0, 42, 42, 45, 0, 45, 45, 47, 0, 47, 47, 49, 0, 47, 45],
    leadPattern: [66, 0, 69, 0, 73, 0, 69, 0, 71, 0, 73, 0, 76, 0, 73, 71],
    objects: [
      // Beat-synced intro spikes
      { type: 'spike', x: 16, y: 0 },
      { type: 'spike', x: 24, y: 0 },
      { type: 'spike', x: 32, y: 0 },
      { type: 'spike', x: 33, y: 0 },

      // Rhythmic block staircase
      { type: 'block', x: 42, y: 0, w: 3, h: 1 },
      { type: 'block', x: 47, y: 0, w: 3, h: 2 },
      { type: 'block', x: 52, y: 0, w: 3, h: 1 },

      // Yellow jump pad onto elevated deck
      { type: 'pad', x: 58, y: 0 },
      ...spikeRow(60, 3, 0),
      { type: 'block', x: 63, y: 2, w: 5, h: 1 },
      { type: 'spike', x: 66, y: 3 },

      // Mid-air orb chain over spike pit
      ...spikeRow(72, 10, 0),
      { type: 'orb', x: 73, y: 2 },
      { type: 'orb', x: 78, y: 3 },
      { type: 'block', x: 82, y: 0, w: 4, h: 1 },

      // Transition to Ship mode
      { type: 'portal_ship', x: 90, y: 0 },

      // Ship corridor with clear sightlines
      { type: 'block', x: 98, y: 6, w: 6, h: 2 },
      { type: 'spike_down', x: 100, y: 5 },
      { type: 'spike_down', x: 101, y: 5 },

      { type: 'block', x: 108, y: 0, w: 6, h: 2 },
      { type: 'spike', x: 110, y: 2 },
      { type: 'spike', x: 111, y: 2 },

      { type: 'block', x: 118, y: 5, w: 6, h: 3 },
      { type: 'block', x: 126, y: 0, w: 5, h: 2 },
      { type: 'spike', x: 128, y: 2 },

      // Back to Cube + 1.5x Speed Boost!
      { type: 'portal_cube', x: 136, y: 0 },
      { type: 'speed_15x', x: 138, y: 0 },

      // High-energy 1.5x finale
      { type: 'spike', x: 148, y: 0 },
      { type: 'block', x: 155, y: 0, w: 4, h: 1 },
      { type: 'spike', x: 162, y: 0 },
      { type: 'spike', x: 163, y: 0 },

      // Pad -> Orb -> Finale jump
      { type: 'pad', x: 170, y: 0 },
      ...spikeRow(172, 6, 0),
      { type: 'block', x: 178, y: 2, w: 4, h: 1 },
      ...spikeRow(183, 6, 0),
      { type: 'orb', x: 185, y: 3 },

      { type: 'block', x: 192, y: 0, w: 4, h: 1 },
      { type: 'spike', x: 200, y: 0 },
      { type: 'spike', x: 201, y: 0 },
    ],
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    subtitle: '145 BPM • High-Speed Orbs & Precision Ship',
    difficulty: 'Hard',
    bpm: 145,
    lengthGrid: 256,
    theme: {
      bgTop: '#071312',
      bgBottom: '#0f2926',
      groundFill: '#040b0a',
      groundLine: '#10b981',
      accent: '#10b981',
      blockFill: '#0b201d',
      blockStroke: '#34d399',
      playerPrimary: '#10b981',
      playerSecondary: '#f43f5e',
    },
    // E minor / Phrygian high-energy bass & lead
    bassPattern: [40, 40, 0, 40, 43, 43, 0, 43, 45, 45, 0, 45, 47, 45, 43, 41],
    leadPattern: [64, 0, 67, 71, 72, 0, 71, 67, 69, 0, 72, 76, 74, 0, 71, 69],
    objects: [
      // Fast opening
      { type: 'spike', x: 14, y: 0 },
      { type: 'spike', x: 15, y: 0 },
      { type: 'block', x: 22, y: 0, w: 3, h: 1 },
      { type: 'spike', x: 28, y: 0 },
      { type: 'spike', x: 29, y: 0 },
      { type: 'block', x: 35, y: 0, w: 3, h: 1 },
      { type: 'block', x: 40, y: 0, w: 3, h: 2 },

      // Speed up early!
      { type: 'speed_15x', x: 46, y: 0 },

      // 1.5x Pad + Orb chain
      { type: 'pad', x: 54, y: 0 },
      ...spikeRow(56, 6, 0),
      { type: 'orb', x: 60, y: 3 },
      { type: 'block', x: 65, y: 2, w: 5, h: 1 },
      ...spikeRow(71, 7, 0),
      { type: 'orb', x: 74, y: 3 },
      { type: 'block', x: 79, y: 0, w: 5, h: 1 },

      // Ship section at 1x speed for tight control
      { type: 'portal_ship', x: 88, y: 0 },
      { type: 'speed_1x', x: 90, y: 0 },

      { type: 'block', x: 98, y: 0, w: 4, h: 2 },
      { type: 'block', x: 98, y: 6, w: 4, h: 2 },

      // Floating island obstacle
      { type: 'block', x: 108, y: 3, w: 5, h: 2 },
      { type: 'spike', x: 110, y: 5 },
      { type: 'spike_down', x: 110, y: 2 },

      { type: 'block', x: 119, y: 0, w: 5, h: 3 },
      { type: 'spike', x: 121, y: 3 },
      { type: 'block', x: 129, y: 5, w: 5, h: 3 },
      { type: 'spike_down', x: 131, y: 4 },

      // Back to Cube + 1.5x Overdrive Finale
      { type: 'portal_cube', x: 140, y: 0 },
      { type: 'speed_15x', x: 142, y: 0 },

      { type: 'spike', x: 152, y: 0 },
      { type: 'spike', x: 153, y: 0 },

      { type: 'block', x: 160, y: 0, w: 4, h: 1 },
      { type: 'pad', x: 163, y: 1 },
      ...spikeRow(165, 8, 0),
      { type: 'block', x: 173, y: 3, w: 4, h: 1 },
      ...spikeRow(178, 8, 0),
      { type: 'orb', x: 181, y: 4 },

      { type: 'block', x: 188, y: 0, w: 5, h: 1 },
      { type: 'spike', x: 196, y: 0 },
      { type: 'spike', x: 197, y: 0 },

      { type: 'pad', x: 205, y: 0 },
      ...spikeRow(207, 6, 0),
      { type: 'orb', x: 211, y: 3 },
      { type: 'orb', x: 218, y: 4 },
      ...spikeRow(214, 10, 0),

      { type: 'block', x: 226, y: 0, w: 5, h: 1 },
      { type: 'spike', x: 236, y: 0 },
      { type: 'spike', x: 237, y: 0 },
    ],
  },
];
