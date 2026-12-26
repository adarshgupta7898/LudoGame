import { getSeatingConfig, isSafeTrackIndex, SAFE_TRACK_INDICES, trackIndexForStep } from './board.ts';
import type { GameState, LegalMove, PlayerConfig, PlayerId, Token, TokenId } from './types.ts';

/** Explicit multi-player / two-player rules: six enters from yard, six earns a roll, third consecutive six is forfeited.
 *  Captures and finishing also each earn one extra roll; multiple bonus conditions from one move
 *  still grant only one extra roll. Protected stacks (≥2 opponent tokens on one square) cannot be captured. */
export const RULES = {
  tokenCount: 4,
  trackLength: 52,
  homeLaneLength: 5,
  finalStep: 57,
  entryRoll: 6,
  diceSides: 6,
  extraTurnOnSix: true,
  extraTurnOnCapture: true,
  extraTurnOnFinish: true,
  maxConsecutiveSixes: 3,
  safeTrackIndices: SAFE_TRACK_INDICES,
} as const;

export function nextPlayer(players: PlayerConfig[], currentId: PlayerId): PlayerId {
  const idx = players.findIndex((p) => p.id === currentId);
  if (idx === -1) return players[0]?.id ?? currentId;
  return players[(idx + 1) % players.length].id;
}

export function createGame(
  playersOrStarting: PlayerConfig[] | PlayerId = 'human',
  startingPlayerId?: PlayerId,
): GameState {
  let players: PlayerConfig[];
  let startingPlayer: PlayerId;

  if (Array.isArray(playersOrStarting)) {
    players = playersOrStarting;
    startingPlayer = startingPlayerId ?? players[0]?.id ?? 'human';
  } else {
    // Default 2-player configuration (Human Red vs Bot Blue) for legacy test backwards compatibility
    players = [
      { id: 'human', color: 'red', type: 'human', name: 'YOU' },
      { id: 'bot', color: 'blue', type: 'bot', name: 'BOT (Sapphire)' },
    ];
    startingPlayer = playersOrStarting;
  }

  const tokens: Token[] = players.flatMap((player) =>
    Array.from({ length: RULES.tokenCount }, (_, index) => ({
      id: `${player.id}-${index}` as TokenId,
      owner: player.id,
      color: player.color,
      step: -1,
    })),
  );

  const activePlayer = players.find((p) => p.id === startingPlayer) ?? players[0];

  return {
    players,
    tokens,
    currentPlayer: activePlayer.id,
    phase: 'roll',
    diceValue: null,
    legalMoves: [],
    consecutiveSixes: 0,
    turnNumber: 1,
    winner: null,
    message: activePlayer.type === 'human' ? 'Your turn — roll the dice.' : `${activePlayer.name} is getting ready…`,
  };
}


export function getLegalMoves(state: GameState, player: PlayerId, roll: number): LegalMove[] {
  if (!Number.isInteger(roll) || roll < 1 || roll > RULES.diceSides) return [];
  const playerConfig = state.players?.find((p) => p.id === player);
  const defaultColor = player === 'bot' ? 'blue' : 'red';

  return state.tokens
    .filter((token) => token.owner === player)
    .flatMap((token) => {
      let toStep: number;
      if (token.step === -1) {
        if (roll !== RULES.entryRoll) return [];
        toStep = 0;
      } else {
        toStep = token.step + roll;
        if (toStep > RULES.finalStep) return [];
      }

      const tokenColor = token.color ?? playerConfig?.color ?? defaultColor;
      const destinationTrackIndex = trackIndexForStep(tokenColor, toStep);

      // Collect opponent tokens at the destination (shared track only).
      const opponentsAtDest = destinationTrackIndex === null || isSafeTrackIndex(destinationTrackIndex)
        ? []
        : state.tokens.filter(
            (other) => other.owner !== player && trackIndexForStep(other.color, other.step) === destinationTrackIndex,
          );

      // Protected stack: ≥2 opponent tokens on the same square cannot be captured.
      const capturedTokenIds = opponentsAtDest.length === 1 ? [opponentsAtDest[0].id] : [];

      return [{
        tokenId: token.id,
        fromStep: token.step,
        toStep,
        destinationTrackIndex,
        capturedTokenIds,
        finishesToken: toStep === RULES.finalStep,
      }];
    });
}

function transitionTurn(state: GameState, player: PlayerId, message: string): GameState {
  const nextId = nextPlayer(state.players ?? getSeatingConfig('red', 2), player);
  return {
    ...state,
    currentPlayer: nextId,
    phase: 'roll',
    diceValue: null,
    legalMoves: [],
    consecutiveSixes: 0,
    turnNumber: state.turnNumber + 1,
    message,
  };
}

export function passTurn(
  state: GameState,
  expectedPlayer: PlayerId,
  expectedTurnNumber: number,
  message: string,
): GameState {
  if (
    state.phase !== 'roll'
    || state.winner !== null
    || state.currentPlayer !== expectedPlayer
    || state.turnNumber !== expectedTurnNumber
  ) return state;
  return transitionTurn(state, state.currentPlayer, message);
}

/** Apply one die result. Rejected actions leave state unchanged. */
export function roll(state: GameState, result: number): GameState {
  if (state.phase !== 'roll' || state.winner !== null) return state;
  if (!Number.isInteger(result) || result < 1 || result > RULES.diceSides) return state;

  const sixes = result === RULES.entryRoll ? state.consecutiveSixes + 1 : 0;
  if (sixes >= RULES.maxConsecutiveSixes) {
    return transitionTurn({ ...state, consecutiveSixes: 0, diceValue: result }, state.currentPlayer, 'Three sixes in a row — turn forfeited.');
  }

  const legalMoves = getLegalMoves(state, state.currentPlayer, result);
  const curPlayerConfig = state.players?.find((p) => p.id === state.currentPlayer);
  const isHuman = curPlayerConfig ? curPlayerConfig.type === 'human' : state.currentPlayer === 'human';

  if (legalMoves.length === 0) {
    if (result === RULES.entryRoll && RULES.extraTurnOnSix) {
      return {
        ...state,
        phase: 'roll',
        diceValue: result,
        legalMoves: [],
        consecutiveSixes: sixes,
        message: `${isHuman ? 'No legal move' : `${curPlayerConfig?.name ?? 'Bot'}: no legal move`} — six earns another roll.`,
      };
    }
    return transitionTurn({ ...state, diceValue: result }, state.currentPlayer, 'No legal move — turn passed.');
  }

  return {
    ...state,
    phase: 'move',
    diceValue: result,
    legalMoves,
    consecutiveSixes: sixes,
    message: isHuman ? 'Your turn — choose a highlighted token.' : `${curPlayerConfig?.name ?? 'Bot'} turn — choose a token.`,
  };
}

export interface MoveResult {
  state: GameState;
  accepted: boolean;
  captured: number;
  finished: boolean;
}

/** The reducer accepts only a move in the current generated legal-move list. */
export function applyMove(state: GameState, tokenId: TokenId): MoveResult {
  if (state.phase !== 'move' || state.winner !== null) {
    return { state, accepted: false, captured: 0, finished: false };
  }
  const move = state.legalMoves.find((candidate) => candidate.tokenId === tokenId);
  if (!move) return { state, accepted: false, captured: 0, finished: false };

  const captureSet = new Set(move.capturedTokenIds);
  const tokens = state.tokens.map((token) => {
    if (token.id === move.tokenId) return { ...token, step: move.toStep };
    return captureSet.has(token.id) ? { ...token, step: -1 } : token;
  });

  const curPlayerConfig = state.players?.find((p) => p.id === state.currentPlayer);
  const isHuman = curPlayerConfig ? curPlayerConfig.type === 'human' : state.currentPlayer === 'human';

  const finishedByPlayer = tokens.filter((token) => token.owner === state.currentPlayer && token.step === RULES.finalStep).length;
  if (finishedByPlayer === RULES.tokenCount) {
    const winningState: GameState = {
      ...state,
      tokens,
      phase: 'game-over',
      diceValue: null,
      legalMoves: [],
      winner: state.currentPlayer,
      message: isHuman ? 'You win! All four tokens are home.' : `${curPlayerConfig?.name ?? 'Bot'} wins this round.`,
    };
    return { state: winningState, accepted: true, captured: captureSet.size, finished: move.finishesToken };
  }

  // Determine whether this move earns an extra roll.
  const rolledSix = RULES.extraTurnOnSix && state.diceValue === RULES.entryRoll;
  const didCapture = RULES.extraTurnOnCapture && captureSet.size > 0;
  const didFinish = RULES.extraTurnOnFinish && move.finishesToken;
  const earnsExtraRoll = rolledSix || didCapture || didFinish;

  // When the extra roll comes from a non-six bonus (capture/finish), reset the consecutive-six counter.
  const nextConsecutiveSixes = earnsExtraRoll && rolledSix ? state.consecutiveSixes : 0;

  const nextState: GameState = {
    ...state,
    tokens,
    currentPlayer: earnsExtraRoll ? state.currentPlayer : nextPlayer(state.players ?? getSeatingConfig('red', 2), state.currentPlayer),
    phase: 'roll',
    diceValue: null,
    legalMoves: [],
    consecutiveSixes: earnsExtraRoll ? nextConsecutiveSixes : 0,
    turnNumber: earnsExtraRoll ? state.turnNumber : state.turnNumber + 1,
    message: captureSet.size > 0
      ? `Captured! ${earnsExtraRoll ? 'Roll again.' : 'Next turn.'}`
      : move.finishesToken
        ? `Token home! ${earnsExtraRoll ? 'Roll again.' : 'Next turn.'}`
        : `${earnsExtraRoll ? 'Six — roll again.' : 'Move complete — next turn.'}`,
  };
  return { state: nextState, accepted: true, captured: captureSet.size, finished: move.finishesToken };
}

export function withCurrentPlayer(state: GameState, player: PlayerId): boolean {
  return state.currentPlayer === player && state.phase !== 'game-over';
}

