import { isSafeTrackIndex, trackIndexForStep } from './board.ts';
import { applyMove, roll, RULES } from './engine.ts';
import type { Difficulty, GameState, LegalMove, PlayerId } from './types.ts';

/**
 * Per-difficulty evaluation weights.
 *
 * beginner  – mostly random; slight preference for progress and entry.
 * easy      – recognises captures and entry; limited threat awareness.
 * normal    – balances progress, captures, safety, and multi-token development.
 * hard      – adds opponent-threat evaluation and one-ply lookahead.
 * expert    – full multi-factor evaluation with bounded opponent bonus-turn lookahead.
 *
 * Fields:
 *   progress      – score per step advanced along the track.
 *   capture       – score per opponent token captured.
 *   safeSquare    – bonus for landing on a safe square.
 *   escapeThreat  – bonus for moving a threatened token to safety.
 *   deploy        – bonus for entering a token from the yard.
 *   lane          – bonus for entering the home lane.
 *   finish        – bonus for finishing a token.
 *   exposed       – penalty for landing on a threatened square.
 *   spread        – bonus per distinct token in play (encourages multi-token development).
 *   lookahead     – opponent moves to evaluate (0 = none, 1 = one move, 2 = two moves).
 *   randomNoise   – max uniform noise added to each score (breaks ties randomly at low levels).
 */
export const BOT_WEIGHTS: Record<Difficulty, {
  progress: number;
  capture: number;
  safeSquare: number;
  escapeThreat: number;
  deploy: number;
  lane: number;
  finish: number;
  exposed: number;
  spread: number;
  lookahead: number;
  randomNoise: number;
}> = {
  beginner: {
    progress: 1, capture: 5, safeSquare: 0, escapeThreat: 0,
    deploy: 2, lane: 2, finish: 500, exposed: 0,
    spread: 0, lookahead: 0, randomNoise: 60,
  },
  easy: {
    progress: 1, capture: 22, safeSquare: 0, escapeThreat: 0,
    deploy: 8, lane: 8, finish: 10_000, exposed: 0,
    spread: 0, lookahead: 0, randomNoise: 15,
  },
  normal: {
    progress: 2, capture: 45, safeSquare: 18, escapeThreat: 28,
    deploy: 14, lane: 18, finish: 10_000, exposed: 10,
    spread: 8, lookahead: 0, randomNoise: 4,
  },
  hard: {
    progress: 3, capture: 55, safeSquare: 22, escapeThreat: 38,
    deploy: 14, lane: 24, finish: 10_000, exposed: 16,
    spread: 10, lookahead: 1, randomNoise: 0,
  },
  expert: {
    progress: 4, capture: 65, safeSquare: 28, escapeThreat: 50,
    deploy: 16, lane: 30, finish: 10_000, exposed: 22,
    spread: 14, lookahead: 2, randomNoise: 0,
  },
};

const CAPTURE_REPLY_SCORE = 55;
const FINISH_REPLY_SCORE = 120;
const TERMINAL_LOSS_SCORE = 100_000;

export function rollDie(random: () => number = Math.random): number {
  const sample = random();
  const normalized = Number.isFinite(sample) ? Math.min(Math.max(sample, 0), 1 - Number.EPSILON) : 0.5;
  return Math.floor(normalized * RULES.diceSides) + 1;
}

function isThreatened(state: GameState, owner: PlayerId, trackIndex: number): boolean {
  if (isSafeTrackIndex(trackIndex)) return false;
  return state.tokens.some((token) => {
    if (token.owner === owner) return false;
    const opponentIndex = trackIndexForStep(token.color, token.step, state.players);
    if (opponentIndex === null) return false;
    const forwardDistance = (trackIndex - opponentIndex + RULES.trackLength) % RULES.trackLength;
    const maxSharedAdvance = RULES.trackLength - 1 - token.step;
    return forwardDistance >= 1 && forwardDistance <= RULES.diceSides && forwardDistance <= maxSharedAdvance;
  });
}

/** Count tokens in play (not in yard, not finished) for the given player. */
function tokensInPlay(state: GameState, owner: PlayerId): number {
  return state.tokens.filter((t) => t.owner === owner && t.step >= 0 && t.step < RULES.finalStep).length;
}

function scoreMove(state: GameState, move: LegalMove, difficulty: Difficulty, random?: () => number): number {
  const weights = BOT_WEIGHTS[difficulty];
  const token = state.tokens.find((candidate) => candidate.id === move.tokenId);
  if (!token) return Number.NEGATIVE_INFINITY;

  let score = 0;
  const stepsAdvanced = move.fromStep < 0 ? 0 : move.toStep - move.fromStep;
  score += stepsAdvanced * weights.progress;
  score += move.capturedTokenIds.length * weights.capture;
  if (move.finishesToken) score += weights.finish;
  if (move.fromStep < 0) score += weights.deploy;
  if (move.toStep >= RULES.trackLength && move.toStep < RULES.finalStep) score += weights.lane;

  // Spread bonus: reward deploying when few tokens are in play
  if (move.fromStep < 0 && weights.spread > 0) {
    const inPlay = tokensInPlay(state, token.owner);
    score += weights.spread * Math.max(0, 3 - inPlay);
  }

  if (move.destinationTrackIndex !== null) {
    if (isSafeTrackIndex(move.destinationTrackIndex)) score += weights.safeSquare;
    const oldIndex = trackIndexForStep(token.color, token.step, state.players);
    if (oldIndex !== null && isThreatened(state, token.owner, oldIndex) &&
        !isThreatened(state, token.owner, move.destinationTrackIndex)) {
      score += weights.escapeThreat;
    }
    if (isThreatened(state, token.owner, move.destinationTrackIndex)) score -= weights.exposed;
  }

  if (weights.randomNoise > 0 && random) {
    score += (random() * 2 - 1) * weights.randomNoise;
  }

  return score;
}

/** Estimate the opponent's best response, including bonus rolls within the search depth. */
export function opponentBestReply(afterMove: GameState, botPlayer: PlayerId, depth: number): number {
  if (
    depth <= 0 ||
    afterMove.phase !== 'roll' ||
    afterMove.winner !== null ||
    afterMove.currentPlayer === botPlayer
  ) return 0;

  const opponent = afterMove.currentPlayer;
  let best = 0;
  for (let die = 1; die <= RULES.diceSides; die += 1) {
    const rolled = roll(afterMove, die);
    if (rolled.currentPlayer !== opponent || rolled.phase === 'game-over') continue;

    if (rolled.phase === 'roll') {
      if (rolled.diceValue === RULES.entryRoll) {
        best = Math.max(best, opponentBestReply(rolled, botPlayer, depth));
      }
      continue;
    }

    for (const reply of rolled.legalMoves) {
      const result = applyMove(rolled, reply.tokenId);
      if (!result.accepted) continue;

      const lostGame = result.state.phase === 'game-over' && result.state.winner !== botPlayer;
      const replyValue = lostGame
        ? TERMINAL_LOSS_SCORE
        : reply.capturedTokenIds.length * CAPTURE_REPLY_SCORE + (reply.finishesToken ? FINISH_REPLY_SCORE : 0);
      const bonusTurnContinuation = depth > 1 &&
        result.state.phase === 'roll' &&
        result.state.currentPlayer === opponent
        ? opponentBestReply(result.state, botPlayer, depth - 1)
        : 0;

      best = Math.max(best, replyValue + bonusTurnContinuation);
    }
  }
  return best;
}

/** The bot selects only a supplied, currently legal move; ties are stable unless an RNG is injected. */
export function chooseBotMove(
  state: GameState,
  difficulty: Difficulty = 'normal',
  random?: () => number,
): LegalMove | null {
  const curPlayer = state.players?.find((p) => p.id === state.currentPlayer);
  const isBotTurn = curPlayer ? curPlayer.type === 'bot' : (state.currentPlayer === 'bot' || state.currentPlayer.startsWith('bot'));
  if (!isBotTurn || state.phase !== 'move' || state.legalMoves.length === 0) return null;

  const botPlayer = state.currentPlayer;
  const weights = BOT_WEIGHTS[difficulty];
  const scored = state.legalMoves.map((move) => {
    let score = scoreMove(state, move, difficulty, random);
    if (weights.lookahead > 0) {
      const result = applyMove(state, move.tokenId);
      if (result.accepted && result.state.phase !== 'game-over' && result.state.currentPlayer !== botPlayer) {
        score -= opponentBestReply(result.state, botPlayer, weights.lookahead) * 0.75;
      }
    }
    return { move, score };
  });
  const bestScore = Math.max(...scored.map(({ score }) => score));
  const bestMoves = scored.filter(({ score }) => score === bestScore).map(({ move }) => move);
  if (random && bestMoves.length > 1) {
    const sample = Math.min(Math.max(random(), 0), 1 - Number.EPSILON);
    return bestMoves[Math.floor(sample * bestMoves.length)];
  }
  return bestMoves[0] ?? null;
}

export function chooseBotMoveForDifficulty(
  state: GameState,
  difficulty: Difficulty,
  random: () => number = Math.random,
): LegalMove | null {
  const noiseEnabled = BOT_WEIGHTS[difficulty].randomNoise > 0;
  return chooseBotMove(state, difficulty, noiseEnabled ? random : undefined);
}

