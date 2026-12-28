import type { LevelStats } from './types';

const STATS_KEY = 'pulse_dash_stats_v1';
const MUTE_KEY = 'pulse_dash_muted_v1';

export function loadAllStats(): Record<string, LevelStats> {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LevelStats>;
  } catch {
    return {};
  }
}

export function getLevelStats(levelId: string): LevelStats {
  const all = loadAllStats();
  return all[levelId] ?? { bestPercent: 0, completed: false, attempts: 0 };
}

export function saveLevelProgress(
  levelId: string,
  percent: number,
  completed: boolean,
  incrementAttempt: boolean
): LevelStats {
  const all = loadAllStats();
  const prev = all[levelId] ?? { bestPercent: 0, completed: false, attempts: 0 };
  const next: LevelStats = {
    bestPercent: Math.max(prev.bestPercent, Math.min(100, Math.floor(percent))),
    completed: prev.completed || completed,
    attempts: prev.attempts + (incrementAttempt ? 1 : 0),
  };
  all[levelId] = next;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota restrictions
  }
  return next;
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage quota restrictions
  }
}
