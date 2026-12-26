export const TOKEN_STEP_INTERVAL_MS = 150;
export const TOKEN_STEP_TRANSITION_MS = 125;
export const CAPTURE_RETURN_STEP_COUNT = 6;

export function getTokenMovementSteps(fromStep: number, toStep: number): number[] {
  if (!Number.isInteger(fromStep) || !Number.isInteger(toStep) || fromStep < -1 || toStep > 57 || toStep <= fromStep) {
    throw new RangeError(`Invalid token movement: ${fromStep} to ${toStep}`);
  }
  if (fromStep === -1) {
    if (toStep !== 0) throw new RangeError('A token leaving its yard must enter at step 0');
    return [0];
  }
  return Array.from({ length: toStep - fromStep }, (_, index) => fromStep + index + 1);
}

export function getCaptureReturnSteps(fromStep: number): number[] {
  if (!Number.isInteger(fromStep) || fromStep < 0 || fromStep >= 52) {
    throw new RangeError(`Invalid captured token step: ${fromStep}`);
  }

  const distance = fromStep + 1;
  const segmentCount = Math.min(CAPTURE_RETURN_STEP_COUNT, distance);
  const steps: number[] = [];
  for (let index = 1; index <= segmentCount; index += 1) {
    const step = index === segmentCount
      ? -1
      : Math.max(0, fromStep - Math.ceil((distance * index) / segmentCount));
    if (steps[steps.length - 1] !== step) steps.push(step);
  }
  return steps;
}
