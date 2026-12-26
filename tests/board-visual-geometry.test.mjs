import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FINISH_POINT,
  BOARD_COLORS_CLOCKWISE,
  GRID_SIZE,
  HOME_LANES,
  SAFE_TRACK_INDICES,
  START_INDEX,
  TRACK,
  YARD_POINTS,
  getPlayerPoint,
  getBoardRotationAngle,
  isLegitimateBoardStep,
  getSafeTrackColor,
  getTrackDirection,
  getVisualPointForLogical,
  getVisualQuadrant,
  getSeatingConfig,
} from '../src/game/board.ts';
import {
  BOARD_FRAME_WIDTH,
  getBoardCellCenter,
  getBoardCellSize,
  getCenterFinishFrame,
  getBoardHighlights,
  getResponsiveBoardSize,
  getYardHomeFrame,
  getYardSlotLayout,
} from '../src/components/board-geometry.ts';
import {
  DICE_REST_ORIENTATION,
  getDiceFaceMatrix,
  getDiceLandingOrientation,
  getDicePipCenters,
} from '../src/game/dice-layout.ts';
import { getDiceDisplayValue } from '../src/game/dice-display.ts';
import { getTrophyEntranceOffset } from '../src/game/trophy-animation.ts';
import { applyMove, createGame, roll } from '../src/game/engine.ts';
import { PLAYER_IDS } from '../src/game/types.ts';

test('responsive sizing caps available width without imposing an overflowing minimum', () => {
  const widths = [288, 328, 358, 380, 396, 520, 560, 723];

  for (const width of widths) {
    const size = getResponsiveBoardSize(width);

    assert.ok(size > 0 && size <= width);
    assert.equal(size, Math.min(width, 520));
  }

  assert.equal(getResponsiveBoardSize(0), 0);
  assert.equal(getResponsiveBoardSize(Number.NaN), 0);
});

test('the board frame and 15 by 15 cells remain mathematically uniform', () => {
  assert.equal(BOARD_FRAME_WIDTH, 8);

  for (const boardSize of [288, 390, 520]) {
    const cellSize = getBoardCellSize(boardSize);
    assert.ok(Math.abs((boardSize - BOARD_FRAME_WIDTH * 2) - cellSize * GRID_SIZE) < 1e-9);

    for (let row = 0; row < GRID_SIZE; row += 1) {
      for (let column = 0; column < GRID_SIZE; column += 1) {
        const center = getBoardCellCenter(boardSize, column, row);
        assert.ok(Math.abs(center.x - (column + 0.5) * cellSize) < 1e-9);
        assert.ok(Math.abs(center.y - (row + 0.5) * cellSize) < 1e-9);
      }
    }
  }
});

test('the central finishing area is exactly three uniform cells per side', () => {
  for (const boardSize of [288, 390, 520]) {
    const cellSize = getBoardCellSize(boardSize);
    const frame = getCenterFinishFrame(boardSize);
    assert.equal(frame.width, cellSize * 3);
    assert.equal(frame.height, cellSize * 3);
    assert.equal(frame.left, BOARD_FRAME_WIDTH + cellSize * 6);
    assert.equal(frame.top, BOARD_FRAME_WIDTH + cellSize * 6);
  }
});

test('all logical board positions fit the same 15 by 15 grid', () => {
  assert.equal(GRID_SIZE, 15);
  assert.equal(TRACK.length, 52);

  for (const player of PLAYER_IDS) {
    for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
      for (let step = -1; step <= 57; step += 1) {
        const [column, row] = getPlayerPoint(player, step, tokenIndex);
        assert.ok(column >= 0 && column < GRID_SIZE, `${player} column at step ${step}`);
        assert.ok(row >= 0 && row < GRID_SIZE, `${player} row at step ${step}`);
      }
    }
  }

  for (const points of Object.values(YARD_POINTS)) {
    assert.equal(points.length, 4);
    for (const [column, row] of points) {
      assert.ok(column >= 0 && column < GRID_SIZE);
      assert.ok(row >= 0 && row < GRID_SIZE);
    }
  }
  for (const points of Object.values(HOME_LANES)) assert.equal(points.length, 5);
  assert.deepEqual(FINISH_POINT, [7, 7]);
  assert.equal(SAFE_TRACK_INDICES.length, 8);
  assert.deepEqual(START_INDEX, { red: 0, blue: 13, yellow: 26, green: 39 });
});

test('yard token spots use the reference base positions at responsive sizes', () => {
  for (const availableWidth of [288, 390, 520, 723]) {
    const boardSize = getResponsiveBoardSize(availableWidth);
    assert.ok(boardSize > 0);
  }

  for (const [color, points] of Object.entries(YARD_POINTS)) {
    assert.equal(points.length, 4);
    assert.equal(new Set(points.map(([column, row]) => `${column}-${row}`)).size, 4);
    assert.ok(points.every(([column, row]) => column >= 0 && column < 15 && row >= 0 && row < 15));

    if (color === 'red') assert.deepEqual(points, [[1.1, 1.1], [3.9, 1.1], [1.1, 3.9], [3.9, 3.9]]);
    if (color === 'blue') assert.deepEqual(points, [[10.1, 1.1], [12.9, 1.1], [10.1, 3.9], [12.9, 3.9]]);
    if (color === 'green') assert.deepEqual(points, [[1.1, 10.1], [3.9, 10.1], [1.1, 12.9], [3.9, 12.9]]);
    if (color === 'yellow') assert.deepEqual(points, [[10.1, 10.1], [12.9, 10.1], [10.1, 12.9], [12.9, 12.9]]);
  }
});

test('human colour maps to the bottom-left board orientation', () => {
  assert.equal(getBoardRotationAngle('green'), 0);
  assert.equal(getBoardRotationAngle('red'), 270);
  assert.equal(getBoardRotationAngle('blue'), 180);
  assert.equal(getBoardRotationAngle('yellow'), 90);

  assert.equal(getVisualQuadrant('green', 'green'), 'BL');
  assert.equal(getVisualQuadrant('red', 'red'), 'BL');
  assert.equal(getVisualQuadrant('blue', 'blue'), 'BL');
  assert.equal(getVisualQuadrant('yellow', 'yellow'), 'BL');
});

test('every player follows only its own shared track and home lane', () => {
  for (const color of ['red', 'blue', 'yellow', 'green']) {
    for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
      for (let step = -1; step <= 57; step += 1) {
        assert.equal(isLegitimateBoardStep(color, step, tokenIndex), true);
        const [column, row] = getPlayerPoint(color, step, tokenIndex);
        assert.ok(column >= 0 && column < 15);
        assert.ok(row >= 0 && row < 15);
      }
    }
  }

  assert.deepEqual(HOME_LANES.red, [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]]);
  assert.deepEqual(HOME_LANES.blue, [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]]);
  assert.deepEqual(HOME_LANES.yellow, [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]);
  assert.deepEqual(HOME_LANES.green, [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]);
});

test('home lanes exclude track-only boundary cells', () => {
  for (const lane of Object.values(HOME_LANES)) {
    for (const point of lane) assert.ok(!TRACK.includes(point), `lane boundary ${point} must not be a shared track square`);
  }
  assert.ok(!HOME_LANES.red.some(([column, row]) => column === 0 && row === 7));
  assert.ok(!HOME_LANES.blue.some(([column, row]) => column === 7 && row === 0));
  assert.ok(!HOME_LANES.yellow.some(([column, row]) => column === 14 && row === 7));
  assert.ok(!HOME_LANES.green.some(([column, row]) => column === 7 && row === 14));
});

test('legal token highlights and destination cells derive from engine move coordinates', () => {
  const state = roll(createGame(), 6);
  const highlights = getBoardHighlights(state.tokens, state.legalMoves);

  assert.equal(highlights.legalTokenIds.size, 4);
  assert.deepEqual([...highlights.legalTokenIds].sort(), ['human-0', 'human-1', 'human-2', 'human-3']);
  // human=red, START_INDEX.red=0, step 0 -> TRACK[0]=[1,6]
  assert.deepEqual([...highlights.legalDestinationKeys], ['1-6']);
  assert.deepEqual(getPlayerPoint('human', state.legalMoves[0].toStep, 0), [1, 6]);

  const staleMove = { ...state.legalMoves[0], tokenId: 'missing-0' };
  const staleHighlights = getBoardHighlights(state.tokens, [staleMove]);
  assert.equal(staleHighlights.legalTokenIds.size, 0);
  assert.equal(staleHighlights.legalDestinationKeys.size, 0);
});

test('legal highlighting follows multiple, single, and unavailable move states', () => {
  const noMoveState = roll(createGame(), 3);
  assert.equal(getBoardHighlights(noMoveState.tokens, noMoveState.legalMoves).legalTokenIds.size, 0);

  const sixState = roll(createGame(), 6);
  const multiple = getBoardHighlights(sixState.tokens, sixState.legalMoves);
  assert.equal(multiple.legalTokenIds.size, 4);

  const entered = applyMove(sixState, 'human-0');
  assert.equal(entered.accepted, true);
  const singleMoveState = roll(entered.state, 4);
  const single = getBoardHighlights(singleMoveState.tokens, singleMoveState.legalMoves);
  assert.deepEqual([...single.legalTokenIds], ['human-0']);

  const moved = applyMove(singleMoveState, 'human-0');
  assert.equal(moved.accepted, true);
  assert.equal(getBoardHighlights(moved.state.tokens, moved.state.legalMoves).legalTokenIds.size, 0);
});

test('all six dice faces use unique, centered pip coordinates', () => {
  const expectedCounts = [1, 2, 3, 4, 5, 6];

  for (const [index, expectedCount] of expectedCounts.entries()) {
    const pips = getDicePipCenters(index + 1);
    assert.equal(pips.length, expectedCount);
    assert.equal(new Set(pips.map(({ x, y }) => `${x},${y}`)).size, expectedCount);
    for (const { x, y } of pips) {
      assert.ok(x > 0 && x < 1);
      assert.ok(y > 0 && y < 1);
    }
    assert.ok(Math.abs(pips.reduce((total, pip) => total + pip.x, 0) / expectedCount - 0.5) < 1e-9);
    assert.ok(Math.abs(pips.reduce((total, pip) => total + pip.y, 0) / expectedCount - 0.5) < 1e-9);
  }

  assert.deepEqual(getDicePipCenters(1), [{ x: 0.5, y: 0.5 }]);
  const six = getDicePipCenters(6);
  assert.deepEqual(six.map(({ y }) => y), [1 / 6, 1 / 6, 0.5, 0.5, 5 / 6, 5 / 6]);
  assert.deepEqual(getDicePipCenters(0), getDicePipCenters(1));
});

test('all six dice results have a distinct final 3D face orientation', () => {
  assert.deepEqual(getDiceLandingOrientation(1), [0, 0, 0]);
  assert.deepEqual(getDiceLandingOrientation(2), [0, -90, 0]);
  assert.deepEqual(getDiceLandingOrientation(3), [0, 90, 0]);
  assert.deepEqual(getDiceLandingOrientation(4), [-90, 0, 0]);
  assert.deepEqual(getDiceLandingOrientation(5), [90, 0, 0]);
  assert.deepEqual(getDiceLandingOrientation(6), [0, 180, 0]);
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map((value) => getDiceLandingOrientation(value).join(','))).size, 6);
});

test('dice settles at a front-facing orientation with no residual rotation', () => {
  assert.deepEqual(DICE_REST_ORIENTATION, [720, 1080, 720]);
  assert.ok(DICE_REST_ORIENTATION.every((angle) => angle % 360 === 0));
});

test('dice face matrices place all six faces around the cube center', () => {
  const faceMatrices = [
    getDiceFaceMatrix(0, 0),
    getDiceFaceMatrix(0, 180),
    getDiceFaceMatrix(90, 0),
    getDiceFaceMatrix(-90, 0),
    getDiceFaceMatrix(0, 90),
    getDiceFaceMatrix(0, -90),
  ];

  assert.ok(faceMatrices.every((matrix) => matrix.length === 16));
  assert.deepEqual(faceMatrices.map((matrix) => matrix.slice(12, 15)), [
    [0, 0, 22],
    [0, 0, -22],
    [0, -22, 0],
    [0, 22, 0],
    [22, 0, 0],
    [-22, 0, 0],
  ]);
});

test('dice display retains the completed result outside an active roll', () => {
  assert.equal(getDiceDisplayValue(false, 6, 4), 4);
  assert.equal(getDiceDisplayValue(true, 6, 4), 6);
  assert.equal(getDiceDisplayValue(false, 6, null), 1);
});

test('trophy entrance moves only down and settles at the board center', () => {
  const offsets = [0, 0.25, 0.5, 0.75, 1].map(getTrophyEntranceOffset);

  assert.equal(offsets[0], -72);
  assert.equal(offsets[offsets.length - 1], 0);
  assert.ok(offsets.every((offset, index) => index === 0 || offset > offsets[index - 1]));
  assert.equal(getTrophyEntranceOffset(-1), -72);
  assert.equal(getTrophyEntranceOffset(2), 0);
});

test('track arrows follow each actual path segment after every board rotation', () => {
  const directions = new Map([
    ['0,-1', 'up'],
    ['1,-1', 'up-right'],
    ['1,0', 'right'],
    ['1,1', 'down-right'],
    ['0,1', 'down'],
    ['-1,1', 'down-left'],
    ['-1,0', 'left'],
    ['-1,-1', 'up-left'],
  ]);

  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    for (let index = 0; index < TRACK.length; index += 1) {
      const from = getVisualPointForLogical(...TRACK[index], humanColor);
      const to = getVisualPointForLogical(...TRACK[(index + 1) % TRACK.length], humanColor);
      const direction = directions.get(`${to[0] - from[0]},${to[1] - from[1]}`);
      assert.ok(direction, `track edge ${index} must move to an adjacent cell`);
      assert.equal(getTrackDirection(index, humanColor), direction);
    }
  }
});

test('safe squares inherit the nearest preceding player start color', () => {
  assert.deepEqual(
    Object.fromEntries(SAFE_TRACK_INDICES.map((index) => [index, getSafeTrackColor(index)])),
    { 0: 'red', 8: 'red', 13: 'blue', 21: 'blue', 26: 'yellow', 34: 'yellow', 39: 'green', 47: 'green' },
  );
  assert.equal(getSafeTrackColor(1), undefined);
});

test('multi-player move highlights use the owning bot color for every human orientation', () => {
  for (const humanColor of BOARD_COLORS_CLOCKWISE) {
    const players = getSeatingConfig(humanColor, 4);
    const bot = players[1];
    const state = createGame(players, bot.id);
    state.tokens = state.tokens.map((token) =>
      token.id === `${bot.id}-0` ? { ...token, step: 1 } : token,
    );
    const rolled = roll(state, 2);
    assert.equal(rolled.phase, 'move');

    const highlights = getBoardHighlights(rolled.tokens, rolled.legalMoves, humanColor, rolled.players);
    const [column, row] = getPlayerPoint(bot.id, 3, 0, rolled.players);
    const [visualColumn, visualRow] = getVisualPointForLogical(column, row, humanColor);
    assert.deepEqual([...highlights.legalDestinationKeys], [`${visualColumn}-${visualRow}`]);
  }
});
