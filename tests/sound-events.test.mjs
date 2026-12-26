import assert from 'node:assert/strict';
import test from 'node:test';

import { soundForGameEvent } from '../src/game/sound-events.ts';

test('game events map to their existing sound assets', () => {
  assert.equal(soundForGameEvent('diceRoll'), 'dice');
  assert.equal(soundForGameEvent('tokenSelected'), 'select');
  assert.equal(soundForGameEvent('tokenMoved'), 'move');
  assert.equal(soundForGameEvent('tokenCaptured'), 'capture');
  assert.equal(soundForGameEvent('victory'), 'win');
  assert.equal(soundForGameEvent('defeat'), 'lose');
});
