import {
  GRID_SIZE,
  YARD_POINTS,
  getPlayerPoint,
  getVisualPointForLogical,
  getVisualQuadrant,
  type BoardColor,
  type VisualQuadrant,
} from '../game/board.ts';
import type { LegalMove, PlayerConfig, Token, TokenId } from '../game/types.ts';

export const MAX_BOARD_SIZE = 520;
export const BOARD_FRAME_WIDTH = 8;

const UNROTATED_QUADRANTS: Record<BoardColor, VisualQuadrant> = {
  red: 'TL',
  blue: 'TR',
  green: 'BL',
  yellow: 'BR',
};

const VISUAL_QUADRANT_ORIGINS: Record<VisualQuadrant, readonly [column: number, row: number]> = {
  TL: [0, 0],
  TR: [9, 0],
  BL: [0, 9],
  BR: [9, 9],
};

export interface BoardHighlights {
  legalTokenIds: ReadonlySet<TokenId>;
  legalDestinationKeys: ReadonlySet<string>;
}

export function getResponsiveBoardSize(availableWidth: number): number {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return 0;
  return Math.min(availableWidth, MAX_BOARD_SIZE);
}

export function getBoardCellSize(boardSize: number): number {
  if (!Number.isFinite(boardSize) || boardSize <= BOARD_FRAME_WIDTH * 2) return 0;
  return (boardSize - BOARD_FRAME_WIDTH * 2) / GRID_SIZE;
}

export function getBoardCellCenter(boardSize: number, column: number, row: number): { x: number; y: number } {
  if (!Number.isInteger(column) || column < 0 || column >= GRID_SIZE) {
    throw new RangeError(`Invalid board column: ${column}`);
  }
  if (!Number.isInteger(row) || row < 0 || row >= GRID_SIZE) {
    throw new RangeError(`Invalid board row: ${row}`);
  }

  const cellSize = getBoardCellSize(boardSize);
  return { x: (column + 0.5) * cellSize, y: (row + 0.5) * cellSize };
}

export function getCenterFinishFrame(boardSize: number) {
  const cellSize = getBoardCellSize(boardSize);
  return {
    left: BOARD_FRAME_WIDTH + cellSize * 6,
    top: BOARD_FRAME_WIDTH + cellSize * 6,
    width: cellSize * 3,
    height: cellSize * 3,
  };
}

export function getYardHomeFrame(color: BoardColor, boardSize: number, humanColor?: BoardColor) {
  const cellSize = getBoardCellSize(boardSize);
  const quad = humanColor ? getVisualQuadrant(color, humanColor) : UNROTATED_QUADRANTS[color];
  const [column, row] = VISUAL_QUADRANT_ORIGINS[quad];
  return {
    left: (column + 1) * cellSize,
    top: (row + 1) * cellSize,
    width: 4 * cellSize,
    height: 4 * cellSize,
  };
}

export function getYardSlotLayout(color: BoardColor, tokenIndex: number, boardSize: number, humanColor?: BoardColor) {
  const point = YARD_POINTS[color][tokenIndex];
  if (!point) throw new RangeError(`Invalid ${color} yard token index: ${tokenIndex}`);

  const cellSize = getBoardCellSize(boardSize);
  const frame = getYardHomeFrame(color, boardSize, humanColor);
  const visPoint = humanColor ? getVisualPointForLogical(point[0], point[1], humanColor) : point;
  const center = getBoardCellCenter(boardSize, visPoint[0], visPoint[1]);
  return {
    centerX: center.x - frame.left,
    centerY: center.y - frame.top,
    size: cellSize * 0.88,
  };
}

export function getBoardHighlights(
  tokens: readonly Token[],
  legalMoves: readonly LegalMove[],
  humanColor?: BoardColor,
  players?: readonly PlayerConfig[],
): BoardHighlights {
  const tokensById = new Map(tokens.map((token) => [token.id, token]));
  const legalTokenIds = new Set<TokenId>();
  const legalDestinationKeys = new Set<string>();

  for (const move of legalMoves) {
    const token = tokensById.get(move.tokenId);
    if (!token) continue;

    legalTokenIds.add(move.tokenId);
    const tokenIndex = Number(token.id.slice(token.id.lastIndexOf('-') + 1));
    const [column, row] = getPlayerPoint(token.owner, move.toStep, tokenIndex, players);
    const visPoint = humanColor ? getVisualPointForLogical(column, row, humanColor) : [column, row];
    legalDestinationKeys.add(`${visPoint[0]}-${visPoint[1]}`);
  }

  return { legalTokenIds, legalDestinationKeys };
}
