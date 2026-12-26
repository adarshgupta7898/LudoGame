import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CAPTURE_RETURN_STEP_COUNT,
  getCaptureReturnSteps,
  getTokenMovementSteps,
  TOKEN_STEP_INTERVAL_MS,
  TOKEN_STEP_TRANSITION_MS,
} from '../src/game/animation-config.ts';

test('token movement enumerates every engine step from yard through the finish lane', () => {
  assert.deepEqual(getTokenMovementSteps(-1, 0), [0]);
  assert.deepEqual(getTokenMovementSteps(50, 53), [51, 52, 53]);
  assert.deepEqual(getTokenMovementSteps(55, 57), [56, 57]);
  assert.throws(() => getTokenMovementSteps(-1, 2), RangeError);
});

test('capture return follows a bounded, descending route and ends in the yard', () => {
  assert.deepEqual(getCaptureReturnSteps(0), [-1]);

  const steps = getCaptureReturnSteps(51);
  assert.equal(steps.length, CAPTURE_RETURN_STEP_COUNT);
  assert.equal(steps.at(-1), -1);
  assert.ok(steps.slice(1).every((step, index) => step < steps[index]));
});

test('movement animation timing leaves the transition inside each step interval', () => {
  assert.ok(TOKEN_STEP_TRANSITION_MS < TOKEN_STEP_INTERVAL_MS);
  assert.ok(TOKEN_STEP_INTERVAL_MS <= 200);
});
