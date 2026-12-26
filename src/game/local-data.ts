import type { BoardColor } from './board.ts';
import type { Difficulty } from './types.ts';

export interface PlayerSettings {
  difficulty: Difficulty;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  selectedColor: BoardColor;
  playerCount: 2 | 3 | 4;
}

export interface LocalStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  currentWinStreak: number;
  bestWinStreak: number;
}

export interface LocalData {
  version: 1;
  settings: PlayerSettings;
  stats: LocalStats;
}

export const DEFAULT_LOCAL_DATA: LocalData = {
  version: 1,
  settings: {
    difficulty: 'normal',
    soundEnabled: true,
    hapticsEnabled: false,
    reducedMotion: false,
    selectedColor: 'red',
    playerCount: 2,
  },
  stats: { gamesPlayed: 0, wins: 0, losses: 0, currentWinStreak: 0, bestWinStreak: 0 },
};

export function serializeLocalData(data: LocalData): string {
  return JSON.stringify(data);
}

export function deserializeLocalData(value: string | null): LocalData {
  if (!value) return DEFAULT_LOCAL_DATA;
  try {
    return normalizeLocalData(JSON.parse(value) as unknown);
  } catch {
    return DEFAULT_LOCAL_DATA;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nonNegativeInteger(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

/** Whitelists known fields, upgrades old data, and falls back safely on invalid values. */
export function normalizeLocalData(value: unknown): LocalData {
  if (!isRecord(value)) return DEFAULT_LOCAL_DATA;
  const settings = isRecord(value.settings) ? value.settings : {};
  const stats = isRecord(value.stats) ? value.stats : {};
  const validDifficulties: Difficulty[] = ['beginner', 'easy', 'normal', 'hard', 'expert'];
  const difficulty: Difficulty = validDifficulties.includes(settings.difficulty as Difficulty)
    ? (settings.difficulty as Difficulty)
    : 'normal';

  const validColors: BoardColor[] = ['red', 'blue', 'green', 'yellow'];
  const selectedColor: BoardColor = validColors.includes(settings.selectedColor as BoardColor)
    ? (settings.selectedColor as BoardColor)
    : 'red';

  const validPlayerCounts = [2, 3, 4] as const;
  const playerCount: 2 | 3 | 4 = validPlayerCounts.includes(settings.playerCount as (2 | 3 | 4))
    ? (settings.playerCount as 2 | 3 | 4)
    : 2;

  return {
    version: 1,
    settings: {
      difficulty,
      soundEnabled: typeof settings.soundEnabled === 'boolean'
        ? settings.soundEnabled
        : DEFAULT_LOCAL_DATA.settings.soundEnabled,
      hapticsEnabled: settings.hapticsEnabled === true,
      reducedMotion: settings.reducedMotion === true,
      selectedColor,
      playerCount,
    },
    stats: {
      gamesPlayed: nonNegativeInteger(stats.gamesPlayed),
      wins: nonNegativeInteger(stats.wins),
      losses: nonNegativeInteger(stats.losses),
      currentWinStreak: nonNegativeInteger(stats.currentWinStreak),
      bestWinStreak: nonNegativeInteger(stats.bestWinStreak),
    },
  };
}

