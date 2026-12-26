export const TROPHY_ENTRANCE_DISTANCE = 72;

export function getTrophyEntranceOffset(progress: number): number {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  return clampedProgress === 1 ? 0 : -TROPHY_ENTRANCE_DISTANCE * (1 - clampedProgress);
}
