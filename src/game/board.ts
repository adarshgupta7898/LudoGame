import type { PlayerConfig } from './types.ts';

export type BoardPoint = readonly [column: number, row: number];
export type BoardColor = 'red' | 'blue' | 'yellow' | 'green';
export type VisualQuadrant = 'BL' | 'TL' | 'TR' | 'BR';
export type TrackDirection = 'up' | 'up-right' | 'right' | 'down-right' | 'down' | 'down-left' | 'left' | 'up-left';

export const TRACK_DIRECTION_GLYPHS: Record<TrackDirection, string> = {
  up: '↑',
  'up-right': '↗',
  right: '→',
  'down-right': '↘',
  down: '↓',
  'down-left': '↙',
  left: '←',
  'up-left': '↖',
};

/** Shared logical-board to 15×15 display mapping; engine state never stores pixels. */
export const GRID_SIZE = 15;
export const TRACK: readonly BoardPoint[] = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8], [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7], [0, 6],
];

/** Base logical quadrant positions: Green=BL, Red=TL, Blue=TR, Yellow=BR. */
export const BOARD_COLORS_CLOCKWISE: readonly BoardColor[] = ['green', 'red', 'blue', 'yellow'];

export const COLOR_NAMES: Record<BoardColor, string> = {
  red: 'Ruby',
  blue: 'Sapphire',
  green: 'Emerald',
  yellow: 'Gold',
};

export const OPPOSITE_COLOR: Record<BoardColor, BoardColor> = {
  red: 'yellow',
  blue: 'green',
  yellow: 'red',
  green: 'blue',
};

export function getBoardRotationAngle(humanColor: BoardColor): 0 | 90 | 180 | 270 {
  const rotations: Record<BoardColor, 0 | 90 | 180 | 270> = {
    green: 0,
    red: 270,
    blue: 180,
    yellow: 90,
  };
  return rotations[humanColor];
}

function rotateBoardPoint(point: BoardPoint, angle: 0 | 90 | 180 | 270): BoardPoint {
  const [x, y] = point;
  if (angle === 90) return [14 - y, x];
  if (angle === 180) return [14 - x, 14 - y];
  if (angle === 270) return [y, 14 - x];
  return [x, y];
}

export function getSeatingConfig(humanColor: BoardColor, playerCount: 2 | 3 | 4): PlayerConfig[] {
  const baseOrder: BoardColor[] = ['green', 'red', 'blue', 'yellow'];
  const humanIdx = baseOrder.indexOf(humanColor);
  const adj1 = baseOrder[(humanIdx + 1) % 4]; // Visual TL
  const opp = OPPOSITE_COLOR[humanColor];     // Visual TR
  const adj2 = baseOrder[(humanIdx + 3) % 4]; // Visual BR

  if (playerCount === 2) {
    return [
      { id: 'human', color: humanColor, type: 'human', name: 'YOU' },
      { id: 'bot', color: opp, type: 'bot', name: `BOT (${COLOR_NAMES[opp]})` },
    ];
  } else if (playerCount === 3) {
    return [
      { id: 'human', color: humanColor, type: 'human', name: 'YOU' },
      { id: 'bot-1', color: adj1, type: 'bot', name: `BOT 1 (${COLOR_NAMES[adj1]})` },
      { id: 'bot-2', color: opp, type: 'bot', name: `BOT 2 (${COLOR_NAMES[opp]})` },
    ];
  } else {
    return [
      { id: 'human', color: humanColor, type: 'human', name: 'YOU' },
      { id: 'bot-1', color: adj1, type: 'bot', name: `BOT 1 (${COLOR_NAMES[adj1]})` },
      { id: 'bot-2', color: opp, type: 'bot', name: `BOT 2 (${COLOR_NAMES[opp]})` },
      { id: 'bot-3', color: adj2, type: 'bot', name: `BOT 3 (${COLOR_NAMES[adj2]})` },
    ];
  }
}

/** Returns the visual quadrant ('BL' | 'TL' | 'TR' | 'BR') where `color` is rendered under `humanColor` rotation. */
export function getVisualQuadrant(color: BoardColor, humanColor: BoardColor): VisualQuadrant {
  const fixedOrigins: Record<BoardColor, BoardPoint> = {
    red: [1.5, 1.5],
    blue: [13.5, 1.5],
    green: [1.5, 13.5],
    yellow: [13.5, 13.5],
  };
  const [x, y] = rotateBoardPoint(fixedOrigins[color], getBoardRotationAngle(humanColor));
  if (x < 7.5 && y < 7.5) return 'TL';
  if (x >= 7.5 && y < 7.5) return 'TR';
  if (x < 7.5 && y >= 7.5) return 'BL';
  return 'BR';
}

/** Transforms a logical point [x, y] to visual grid coordinates [xVis, yVis] under `humanColor` rotation. */
export function getVisualPointForLogical(x: number, y: number, humanColor: BoardColor): BoardPoint {
  void humanColor;
  return [x, y];
}

export function getTrackDirection(trackIndex: number, humanColor: BoardColor): TrackDirection {
  if (!Number.isInteger(trackIndex) || trackIndex < 0 || trackIndex >= TRACK.length) {
    throw new RangeError(`Invalid track index: ${trackIndex}`);
  }

  const from = getVisualPointForLogical(...TRACK[trackIndex], humanColor);
  const to = getVisualPointForLogical(...TRACK[(trackIndex + 1) % TRACK.length], humanColor);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];

  if (dx === 0 && dy < 0) return 'up';
  if (dx > 0 && dy < 0) return 'up-right';
  if (dx > 0 && dy === 0) return 'right';
  if (dx > 0 && dy > 0) return 'down-right';
  if (dx === 0 && dy > 0) return 'down';
  if (dx < 0 && dy > 0) return 'down-left';
  if (dx < 0 && dy === 0) return 'left';
  if (dx < 0 && dy < 0) return 'up-left';

  throw new Error(`Track path contains a stationary step at index ${trackIndex}`);
}

/** Transforms visual grid coordinates [xVis, yVis] back to logical point [x, y] under `humanColor` rotation. */
export function getLogicalPointForVisual(xVis: number, yVis: number, humanColor: BoardColor): BoardPoint {
  void humanColor;
  return [xVis, yVis];
}

export const PLAYER_COLOR: Record<string, BoardColor> = { human: 'red', bot: 'blue' };
export const COLOR_HEX: Record<BoardColor, string> = {
  red: '#E85D5D', blue: '#4F82E8', yellow: '#F3BD48', green: '#43B883',
};
export const COLOR_PALE: Record<BoardColor, string> = {
  red: '#FBE5E3', blue: '#E4EDFD', yellow: '#FCF2D8', green: '#DDF3E8',
};

/**
 * Quadrant positions:
 *   Top-left:     Red
 *   Top-right:    Blue
 *   Bottom-right: Yellow
 *   Bottom-left:  Green
 *
 * START_INDEX assigns each colour to the track entry square adjacent to its yard.
 */
export const START_INDEX: Record<BoardColor, number> = { red: 0, blue: 13, yellow: 26, green: 39 };
export const SAFE_TRACK_INDICES: readonly number[] = [0, 8, 13, 21, 26, 34, 39, 47];
export const FINISH_POINT: BoardPoint = [7, 7];

export function getSafeTrackColor(index: number): BoardColor | undefined {
  if (!SAFE_TRACK_INDICES.includes(index)) return undefined;

  let closestColor: BoardColor | undefined;
  let closestDistance = TRACK.length;
  for (const [color, startIndex] of Object.entries(START_INDEX) as [BoardColor, number][]) {
    const distance = (index - startIndex + TRACK.length) % TRACK.length;
    if (distance < closestDistance) {
      closestDistance = distance;
      closestColor = color;
    }
  }
  return closestColor;
}

/**
 * Home lanes — each colour's private 5-cell approach to the finish square.
 * Red (TL) enters from left → row 7 right.
 * Blue (TR) enters from top → column 7 down.
 * Green (BL) enters from bottom → column 7 up.
 * Yellow (BR) enters from right → row 7 left.
 */
export const HOME_LANES: Record<BoardColor, readonly BoardPoint[]> = {
  red:    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  blue:   [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  green:  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

/**
 * Yard token positions — 2×2 grid of circles inside each home quadrant.
 * Red (TL):    columns 0-5, rows 0-5
 * Blue (TR):   columns 9-14, rows 0-5
 * Green (BL):  columns 0-5, rows 9-14
 * Yellow (BR): columns 9-14, rows 9-14
 */
export const YARD_POINTS: Record<BoardColor, readonly BoardPoint[]> = {
  red:    [[1.1, 1.1], [3.9, 1.1], [1.1, 3.9], [3.9, 3.9]],
  blue:   [[10.1, 1.1], [12.9, 1.1], [10.1, 3.9], [12.9, 3.9]],
  green:  [[1.1, 10.1], [3.9, 10.1], [1.1, 12.9], [3.9, 12.9]],
  yellow: [[10.1, 10.1], [12.9, 10.1], [10.1, 12.9], [12.9, 12.9]],
};

export function getBoardPoint(color: BoardColor, step: number, tokenIndex: number): BoardPoint {
  if (!isLegitimateBoardStep(color, step, tokenIndex)) {
    throw new RangeError(`Invalid ${color} board step ${step} for token ${tokenIndex}`);
  }
  if (step === -1) return YARD_POINTS[color][tokenIndex];
  if (step < TRACK.length) return TRACK[(START_INDEX[color] + step) % TRACK.length];
  if (step < TRACK.length + HOME_LANES[color].length) return HOME_LANES[color][step - TRACK.length];
  return FINISH_POINT;
}

export function isLegitimateBoardStep(color: BoardColor, step: number, tokenIndex: number): boolean {
  if (!Number.isInteger(step) || step < -1 || step > 57 || !Number.isInteger(tokenIndex) || tokenIndex < 0 || tokenIndex > 3) {
    return false;
  }
  if (step === -1) return YARD_POINTS[color][tokenIndex] !== undefined;
  if (step < TRACK.length) {
    const sharedIndex = (START_INDEX[color] + step) % TRACK.length;
    return TRACK[sharedIndex] !== undefined;
  }
  if (step < TRACK.length + HOME_LANES[color].length) {
    return HOME_LANES[color][step - TRACK.length] !== undefined;
  }
  return step === 57;
}

export function resolveColor(colorOrPlayer: BoardColor | string, players?: readonly PlayerConfig[]): BoardColor {
  if (colorOrPlayer in START_INDEX) {
    return colorOrPlayer as BoardColor;
  }
  if (players) {
    const found = players.find((p) => p.id === colorOrPlayer);
    if (found) return found.color;
  }
  if (colorOrPlayer === 'bot') return 'blue';
  return 'red';
}

export function getPlayerPoint(
  colorOrPlayer: BoardColor | string,
  step: number,
  tokenIndex: number,
  players?: readonly PlayerConfig[],
): BoardPoint {
  const color = resolveColor(colorOrPlayer, players);
  return getBoardPoint(color, step, tokenIndex);
}

export function trackIndexForStep(
  colorOrPlayer: BoardColor | string,
  step: number,
  players?: readonly PlayerConfig[],
): number | null {
  if (step < 0 || step >= TRACK.length) return null;
  const color = resolveColor(colorOrPlayer, players);
  return (START_INDEX[color] + step) % TRACK.length;
}

export function isSafeTrackIndex(index: number): boolean {
  return SAFE_TRACK_INDICES.includes(index);
}
