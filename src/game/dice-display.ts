export function getDiceDisplayValue(
  isRolling: boolean,
  rollingValue: number,
  lastCompletedResult: number | null,
): number {
  return isRolling ? rollingValue : lastCompletedResult ?? 1;
}
