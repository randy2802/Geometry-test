import type { LevelData, LevelObject } from './types';

function spikeRow(startX: number, count: number, y = 0): LevelObject[] {
  return Array.from({ length: count }, (_, i) => ({
    type: 'spike' as const,
    x: startX + i,
    y,
  }));
}

/**
 * Handcrafted BPM-synced levels using the JSON LevelData schema.
 * Add more levels by appending a LevelData JSON object to LEVELS.
 */
export const LEVELS: LevelData[] = [
  {
    id: 'neon-grid',
    name: 'Neon Grid',
    subtitle: '128 BPM • Rhythmic Jumps, Orbs & Ship Corridor',
    difficulty: 'Normal',
    bpm: 128,
    lengthGrid: 212,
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
    bassPattern: [42, 0, 42, 42, 45, 0, 45, 45, 47, 0, 47, 47, 49, 0, 47, 45],
    leadPattern: [66, 0, 69, 0, 73, 0, 69, 0, 71, 0, 73, 0, 76, 0, 73, 71],
    objects: [
      // Beat-aligned opening spikes (every 8 units = 2 beats)
      { type: 'spike', x: 16, y: 0 },
      { type: 'spike', x: 24, y: 0 },
      { type: 'spike', x: 32, y: 0 },
      { type: 'spike', x: 33, y: 0 },

      // Step-up platforms (4-grid spacing = 1 beat per jump)
      { type: 'block', x: 40, y: 0, w: 3, h: 1 },
      { type: 'block', x: 45, y: 0, w: 3, h: 2 },
      { type: 'block', x: 50, y: 0, w: 4, h: 1 },

      // Yellow jump pad launching onto elevated deck
      { type: 'pad', x: 58, y: 0 },
      ...spikeRow(59, 3, 0),
      { type: 'block', x: 62, y: 0, w: 6, h: 2 },
      { type: 'spike', x: 65, y: 2 },

      // Mid-air jump orb chain across spike pit
      ...spikeRow(71, 8, 0),
      { type: 'orb', x: 72, y: 2 },
      { type: 'orb', x: 76, y: 3 },
      { type: 'block', x: 79, y: 0, w: 5, h: 1 },

      // Ship portal
      { type: 'portal_ship', x: 88, y: 0 },

      // Ship flight tunnel
      { type: 'block', x: 96, y: 6, w: 6, h: 2 },
      { type: 'spike_down', x: 98, y: 5 },
      { type: 'spike_down', x: 99, y: 5 },

      { type: 'block', x: 106, y: 0, w: 6, h: 2 },
      { type: 'spike', x: 108, y: 2 },
      { type: 'spike', x: 109, y: 2 },

      { type: 'block', x: 116, y: 5, w: 6, h: 3 },
      { type: 'block', x: 124, y: 0, w: 5, h: 2 },
      { type: 'spike', x: 126, y: 2 },

      // Cube portal + 1.5x speed boost
      { type: 'portal_cube', x: 134, y: 0 },
      { type: 'speed_15x', x: 136, y: 0 },

      // 1.5x rhythmic finale
      { type: 'spike', x: 146, y: 0 },
      { type: 'block', x: 154, y: 0, w: 4, h: 1 },
      { type: 'spike', x: 162, y: 0 },
      { type: 'spike', x: 163, y: 0 },

      // High-speed pad + orb combo
      { type: 'pad', x: 170, y: 0 },
      ...spikeRow(171, 6, 0),
      { type: 'block', x: 177, y: 0, w: 5, h: 2 },
      ...spikeRow(182, 6, 0),
      { type: 'orb', x: 185, y: 3 },

      { type: 'block', x: 188, y: 0, w: 5, h: 1 },
      { type: 'spike', x: 198, y: 0 },
      { type: 'spike', x: 199, y: 0 },
    ],
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    subtitle: '145 BPM • Fast Pads, Double Orbs & Precision Ship',
    difficulty: 'Hard',
    bpm: 145,
    lengthGrid: 248,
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
    bassPattern: [40, 40, 0, 40, 43, 43, 0, 43, 45, 45, 0, 45, 47, 45, 43, 41],
    leadPattern: [64, 0, 67, 71, 72, 0, 71, 67, 69, 0, 72, 76, 74, 0, 71, 69],
    objects: [
      // Energetic intro
      { type: 'spike', x: 14, y: 0 },
      { type: 'spike', x: 15, y: 0 },
      { type: 'block', x: 22, y: 0, w: 3, h: 1 },
      { type: 'spike', x: 28, y: 0 },
      { type: 'spike', x: 29, y: 0 },
      { type: 'block', x: 35, y: 0, w: 3, h: 1 },
      { type: 'block', x: 40, y: 0, w: 3, h: 2 },

      // Early 1.5x overdrive portal
      { type: 'speed_15x', x: 46, y: 0 },

      // 1.5x Pad -> Orb -> Deck -> Orb
      { type: 'pad', x: 54, y: 0 },
      ...spikeRow(55, 9, 0),
      { type: 'orb', x: 60, y: 3 },
      { type: 'block', x: 64, y: 0, w: 6, h: 2 },
      ...spikeRow(70, 7, 0),
      { type: 'orb', x: 73, y: 3 },
      { type: 'block', x: 77, y: 0, w: 5, h: 1 },

      // Precision Ship section at 1x speed
      { type: 'portal_ship', x: 86, y: 0 },
      { type: 'speed_1x', x: 88, y: 0 },

      { type: 'block', x: 96, y: 0, w: 4, h: 2 },
      { type: 'block', x: 96, y: 6, w: 4, h: 2 },

      { type: 'block', x: 106, y: 3, w: 5, h: 2 },
      { type: 'spike', x: 108, y: 5 },
      { type: 'spike_down', x: 108, y: 2 },

      { type: 'block', x: 117, y: 0, w: 5, h: 3 },
      { type: 'spike', x: 119, y: 3 },
      { type: 'block', x: 127, y: 5, w: 5, h: 3 },
      { type: 'spike_down', x: 129, y: 4 },

      // Back to Cube + 1.5x sprint
      { type: 'portal_cube', x: 138, y: 0 },
      { type: 'speed_15x', x: 140, y: 0 },

      { type: 'spike', x: 150, y: 0 },
      { type: 'spike', x: 151, y: 0 },

      { type: 'block', x: 158, y: 0, w: 4, h: 1 },
      { type: 'pad', x: 161, y: 1 },
      ...spikeRow(162, 8, 0),
      { type: 'block', x: 170, y: 0, w: 5, h: 3 },
      ...spikeRow(175, 7, 0),
      { type: 'orb', x: 178, y: 4 },

      { type: 'block', x: 182, y: 0, w: 6, h: 1 },
      { type: 'spike', x: 192, y: 0 },
      { type: 'spike', x: 193, y: 0 },

      // Double-orb climax
      { type: 'pad', x: 200, y: 0 },
      ...spikeRow(201, 18, 0),
      { type: 'orb', x: 207, y: 3 },
      { type: 'orb', x: 214, y: 4 },

      { type: 'block', x: 219, y: 0, w: 6, h: 1 },
      { type: 'spike', x: 231, y: 0 },
      { type: 'spike', x: 232, y: 0 },
    ],
  },
];
