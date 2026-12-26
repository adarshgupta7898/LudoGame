export const DICE_RESULT_MIN_DISPLAY_MS = 1000;
export const TURN_TIMEOUT_SECONDS = 30;

export function getRemainingTurnSeconds(deadlineMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}
