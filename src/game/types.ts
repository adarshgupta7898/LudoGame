import type { BoardColor } from './board.ts';

export const PLAYER_IDS = ['human', 'bot'] as const;
export type PlayerId = string;
export type TokenId = `${string}-${number}`;
export type Difficulty = 'beginner' | 'easy' | 'normal' | 'hard' | 'expert';
export type GamePhase = 'roll' | 'move' | 'game-over';
export type PlayerType = 'human' | 'bot';

export interface PlayerConfig {
  id: PlayerId;
  color: BoardColor;
  type: PlayerType;
  name: string;
}

export interface Token {
  id: TokenId;
  owner: PlayerId;
  color: BoardColor;
  /** -1 is the yard; 0..51 are shared track cells; 52..56 are the home lane; 57 is finished. */
  step: number;
}

export interface LegalMove {
  tokenId: TokenId;
  fromStep: number;
  toStep: number;
  destinationTrackIndex: number | null;
  capturedTokenIds: TokenId[];
  finishesToken: boolean;
}

export interface GameState {
  players: PlayerConfig[];
  tokens: Token[];
  currentPlayer: PlayerId;
  phase: GamePhase;
  diceValue: number | null;
  legalMoves: LegalMove[];
  consecutiveSixes: number;
  turnNumber: number;
  winner: PlayerId | null;
  message: string;
}

export interface GameRules {
  tokenCount: number;
  trackLength: number;
  homeLaneLength: number;
  finalStep: number;
  entryRoll: number;
  diceSides: number;
  extraTurnOnSix: boolean;
  extraTurnOnCapture: boolean;
  extraTurnOnFinish: boolean;
  maxConsecutiveSixes: number;
  safeTrackIndices: readonly number[];
}


