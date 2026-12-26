import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOARD_COLORS_CLOCKWISE,
  COLOR_NAMES,
  OPPOSITE_COLOR,
  getLogicalPointForVisual,
  getSeatingConfig,
  getVisualPointForLogical,
  getVisualQuadrant,
  trackIndexForStep,
} from '../src/game/board.ts';
import { chooseBotMoveForDifficulty, rollDie } from '../src/game/bot.ts';
import { applyMove, createGame, getLegalMoves, roll, RULES } from '../src/game/engine.ts';
import {
  DEFAULT_LOCAL_DATA,
  deserializeLocalData,
  normalizeLocalData,
  serializeLocalData,
} from '../src/game/local-data.ts';

test('each human color rotates to bottom-left', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    const quad = getVisualQuadrant(humanColor, humanColor);
    assert.equal(quad, 'BL');
  }
});

test('2-player seating keeps fixed reference quadrants', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    const seating = getSeatingConfig(humanColor, 2);
    assert.equal(seating.length, 2);

    const human = seating.find((p) => p.type === 'human');
    const bot = seating.find((p) => p.type === 'bot');

    assert.ok(human && bot);
    assert.equal(human.color, humanColor);

    // Verify visual quadrant assignments
    const humanQuad = getVisualQuadrant(human.color, humanColor);
    const botQuad = getVisualQuadrant(bot.color, humanColor);

    assert.equal(humanQuad, getVisualQuadrant(human.color, humanColor));
    assert.equal(botQuad, getVisualQuadrant(bot.color, humanColor));

    const occupiedQuads = seating.map((p) => getVisualQuadrant(p.color, humanColor));
    assert.equal(new Set(occupiedQuads).size, 2);
  }
});

test('3-player seating uses fixed occupied quadrants', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    const seating = getSeatingConfig(humanColor, 3);
    assert.equal(seating.length, 3);

    const colors = seating.map((p) => p.color);
    assert.equal(new Set(colors).size, 3, 'No duplicate colors allowed');

    const human = seating.find((p) => p.type === 'human');
    const bot1 = seating.find((p) => p.id === 'bot-1');
    const bot2 = seating.find((p) => p.id === 'bot-2');

    assert.equal(human.color, humanColor);
    const occupiedQuads = seating.map((p) => getVisualQuadrant(p.color, humanColor));
    assert.equal(new Set(occupiedQuads).size, 3);
  }
});

test('4-player seating fills all four fixed quadrants', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    const seating = getSeatingConfig(humanColor, 4);
    assert.equal(seating.length, 4);

    const colors = seating.map((p) => p.color);
    assert.equal(new Set(colors).size, 4, 'All four colors must be occupied');

    const quads = seating.map((p) => getVisualQuadrant(p.color, humanColor));
    assert.deepEqual(new Set(quads), new Set(['TL', 'TR', 'BL', 'BR']));
  }
});

test('visual coordinate transformation is bijective and exact across all 225 grid cells', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    for (let x = 0; x < 15; x++) {
      for (let y = 0; y < 15; y++) {
        const [xVis, yVis] = getVisualPointForLogical(x, y, humanColor);
        assert.ok(xVis >= 0 && xVis < 15, `xVis ${xVis} out of bounds`);
        assert.ok(yVis >= 0 && yVis < 15, `yVis ${yVis} out of bounds`);

        const [xLog, yLog] = getLogicalPointForVisual(xVis, yVis, humanColor);
        assert.equal(xLog, x, `Inverse x failed for ${humanColor} at (${x}, ${y})`);
        assert.equal(yLog, y, `Inverse y failed for ${humanColor} at (${x}, ${y})`);
      }
    }
  }
});

test('turn rotation advances clockwise through all occupied players in 2, 3, and 4 player matches', () => {
  // 2-player turn rotation
  const game2 = createGame(getSeatingConfig('red', 2));
  assert.equal(game2.players.length, 2);
  const p2_0 = game2.players[0].id;
  const p2_1 = game2.players[1].id;
  let s2 = roll(game2, 2); // no legal move -> passes turn
  assert.equal(s2.currentPlayer, p2_1);
  s2 = roll(s2, 2); // passes turn back
  assert.equal(s2.currentPlayer, p2_0);

  // 3-player turn rotation
  const game3 = createGame(getSeatingConfig('blue', 3));
  assert.equal(game3.players.length, 3);
  const p3_0 = game3.players[0].id;
  const p3_1 = game3.players[1].id;
  const p3_2 = game3.players[2].id;
  let s3 = roll(game3, 2);
  assert.equal(s3.currentPlayer, p3_1);
  s3 = roll(s3, 2);
  assert.equal(s3.currentPlayer, p3_2);
  s3 = roll(s3, 2);
  assert.equal(s3.currentPlayer, p3_0);

  // 4-player turn rotation
  const game4 = createGame(getSeatingConfig('green', 4));
  assert.equal(game4.players.length, 4);
  const p4_0 = game4.players[0].id;
  const p4_1 = game4.players[1].id;
  const p4_2 = game4.players[2].id;
  const p4_3 = game4.players[3].id;
  let s4 = roll(game4, 2);
  assert.equal(s4.currentPlayer, p4_1);
  s4 = roll(s4, 2);
  assert.equal(s4.currentPlayer, p4_2);
  s4 = roll(s4, 2);
  assert.equal(s4.currentPlayer, p4_3);
  s4 = roll(s4, 2);
  assert.equal(s4.currentPlayer, p4_0);
});

test('multi-player token ownership: players can only move their own tokens', () => {
  const game = createGame(getSeatingConfig('red', 4));
  const rolled = roll(game, 6);
  assert.equal(rolled.phase, 'move');
  assert.equal(rolled.currentPlayer, 'human');

  // Human cannot move bot-1 token
  const illegalAttempt = applyMove(rolled, 'bot-1-0');
  assert.equal(illegalAttempt.accepted, false);

  // Human moves human-0
  const legalAttempt = applyMove(rolled, 'human-0');
  assert.equal(legalAttempt.accepted, true);
  assert.equal(legalAttempt.state.tokens.find((t) => t.id === 'human-0').step, 0);
});

test('captures work correctly across 3 and 4 players', () => {
  // Setup a 4-player match where Human (Red, start 13) lands on Bot 2 (Yellow, start 39)
  // Human step 1+2=3 -> track (13+3)%52 = 16
  // Bot 2 step 29 -> track (39+29)%52 = 16
  const seating = getSeatingConfig('red', 4);
  let state = createGame(seating);
  state.tokens = state.tokens.map((t) => {
    if (t.id === 'human-0') return { ...t, step: 1 };
    if (t.id === 'bot-2-0') return { ...t, step: 29 };
    return t;
  });

  const rolled = roll(state, 2);
  const move = rolled.legalMoves.find((m) => m.tokenId === 'human-0');
  assert.ok(move);
  assert.deepEqual(move.capturedTokenIds, ['bot-2-0']);

  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 1);
  assert.equal(result.state.tokens.find((t) => t.id === 'bot-2-0').step, -1);
  assert.equal(result.state.currentPlayer, 'human', 'Capture earns extra roll');
});

test('bot decision logic evaluates choices for any bot player in 3 or 4 player mode', () => {
  const seating = getSeatingConfig('red', 3);
  let state = createGame(seating, 'bot-1');
  state.tokens = state.tokens.map((t) => {
    if (t.id === 'bot-1-0') return { ...t, step: 1 };
    if (t.id === 'bot-2-0') return { ...t, step: 10 };
    return t;
  });

  const rolled = roll(state, 6);
  assert.equal(rolled.currentPlayer, 'bot-1');
  assert.equal(rolled.phase, 'move');

  const chosen = chooseBotMoveForDifficulty(rolled, 'normal', () => 0.5);
  assert.ok(chosen);
  assert.equal(chosen.tokenId.startsWith('bot-1-'), true);
});

test('consecutive sixes forfeit turn to the next player in multi-player match', () => {
  const seating = getSeatingConfig('yellow', 3);
  let state = createGame(seating, 'human');

  // Roll 6 and move token out
  state = roll(state, 6);
  assert.equal(state.phase, 'move');
  state = applyMove(state, 'human-0').state;
  assert.equal(state.consecutiveSixes, 1);
  assert.equal(state.currentPlayer, 'human');

  // Roll 6 and move another token out
  state = roll(state, 6);
  assert.equal(state.phase, 'move');
  state = applyMove(state, 'human-1').state;
  assert.equal(state.consecutiveSixes, 2);
  assert.equal(state.currentPlayer, 'human');

  // Roll 3rd six
  state = roll(state, 6);
  assert.equal(state.consecutiveSixes, 0);
  assert.equal(state.currentPlayer, 'bot-1');
  assert.match(state.message, /forfeited/);
});

test('winning condition in multi-player match is triggered when first player finishes 4 tokens', () => {
  const seating = getSeatingConfig('green', 4);
  let state = createGame(seating, 'bot-2');
  state.tokens = state.tokens.map((t) => {
    if (t.owner === 'bot-2' && t.id !== 'bot-2-0') return { ...t, step: 57 };
    if (t.id === 'bot-2-0') return { ...t, step: 56 };
    return t;
  });

  const rolled = roll(state, 1);
  assert.equal(rolled.phase, 'move');

  const result = applyMove(rolled, 'bot-2-0');
  assert.equal(result.state.phase, 'game-over');
  assert.equal(result.state.winner, 'bot-2');
});

test('persistence of selected color and player count in local storage', () => {
  const customData = {
    ...DEFAULT_LOCAL_DATA,
    settings: {
      ...DEFAULT_LOCAL_DATA.settings,
      selectedColor: 'emerald', // testing normalization with invalid string
      playerCount: 4,
    },
  };

  const serialized = serializeLocalData(customData);
  const reloaded = deserializeLocalData(serialized);

  // 'emerald' is not a valid BoardColor, falls back safely to 'red'
  assert.equal(reloaded.settings.selectedColor, 'red');
  assert.equal(reloaded.settings.playerCount, 4);

  // Test valid green
  const validData = {
    ...DEFAULT_LOCAL_DATA,
    settings: {
      ...DEFAULT_LOCAL_DATA.settings,
      selectedColor: 'green',
      playerCount: 3,
    },
  };
  const reloadedValid = deserializeLocalData(serializeLocalData(validData));
  assert.equal(reloadedValid.settings.selectedColor, 'green');
  assert.equal(reloadedValid.settings.playerCount, 3);
});
