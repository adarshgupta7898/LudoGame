import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACK, START_INDEX, PLAYER_COLOR, trackIndexForStep } from '../src/game/board.ts';
import { BOT_WEIGHTS, chooseBotMove, chooseBotMoveForDifficulty, opponentBestReply, rollDie } from '../src/game/bot.ts';
import { applyMove, createGame, getLegalMoves, passTurn, roll, RULES } from '../src/game/engine.ts';
import { DEFAULT_LOCAL_DATA, deserializeLocalData, normalizeLocalData, serializeLocalData } from '../src/game/local-data.ts';
import {
  DICE_RESULT_MIN_DISPLAY_MS,
  getRemainingTurnSeconds,
  TURN_TIMEOUT_SECONDS,
} from '../src/game/gameplay-timing.ts';

function stateWith(player, positions = {}) {
  const state = createGame(player);
  state.tokens = state.tokens.map((token) => ({ ...token, step: positions[token.id] ?? token.step }));
  return state;
}

function startMove(state, dice) {
  const rolled = roll(state, dice);
  assert.equal(rolled.phase, 'move');
  return rolled;
}

test('board and dice configuration are explicit and stable', () => {
  assert.equal(TRACK.length, RULES.trackLength);
  assert.equal(new Set(TRACK.map(([x, y]) => `${x},${y}`)).size, RULES.trackLength);
  assert.equal(rollDie(() => 0), 1);
  assert.equal(rollDie(() => 0.999999), 6);
  assert.equal(rollDie(() => Number.NaN), 4);
});

test('yard tokens require six and enter at their own start square', () => {
  const state = createGame();
  assert.deepEqual(getLegalMoves(state, 'human', 5), []);
  const six = startMove(state, 6);
  assert.equal(six.legalMoves.length, 4);
  const moved = applyMove(six, 'human-0');
  assert.equal(moved.accepted, true);
  assert.equal(moved.state.tokens.find((token) => token.id === 'human-0').step, 0);
  assert.equal(moved.state.currentPlayer, 'human');
  assert.equal(moved.state.phase, 'roll');
});

test('a non-six with no legal move passes the turn automatically', () => {
  const next = roll(createGame(), 2);
  assert.equal(next.currentPlayer, 'bot');
  assert.equal(next.phase, 'roll');
  assert.match(next.message, /No legal move/);
});

test('turn timeout passes only a player waiting to roll and resets turn-only state', () => {
  const state = { ...createGame(), consecutiveSixes: 2 };
  const passed = passTurn(state, 'human', state.turnNumber, 'YOU timed out — turn passed.');

  assert.equal(passed.currentPlayer, 'bot');
  assert.equal(passed.turnNumber, state.turnNumber + 1);
  assert.equal(passed.consecutiveSixes, 0);
  assert.equal(passed.phase, 'roll');
  assert.equal(passed, passTurn(passed, 'human', state.turnNumber, 'duplicate timeout'));
  const moving = { ...state, phase: 'move' };
  assert.equal(passTurn(moving, 'human', state.turnNumber, 'late timeout'), moving);
  const completed = { ...state, winner: 'human' };
  assert.equal(passTurn(completed, 'human', state.turnNumber, 'late timeout'), completed);
});

test('dice result hold and turn timeout use the specified gameplay durations', () => {
  assert.equal(DICE_RESULT_MIN_DISPLAY_MS, 1000);
  assert.equal(TURN_TIMEOUT_SECONDS, 30);
  assert.equal(getRemainingTurnSeconds(30_000, 0), 30);
  assert.equal(getRemainingTurnSeconds(25_000, 5_001), 20);
  assert.equal(getRemainingTurnSeconds(29_999, 30_000), 0);
});

test('ordinary movement advances by the die and switches turns', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 10 }), 3);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.state.tokens.find((token) => token.id === 'human-0').step, 13);
  assert.equal(result.state.currentPlayer, 'bot');
  assert.equal(result.accepted, true);
});

test('single opponent token on ordinary square is captured and returned to yard', () => {
  // human step 1+2=3 -> track (13+3)%52=16; bot step 42 -> track (26+42)%52=16
  const rolled = startMove(stateWith('human', { 'human-0': 1, 'bot-0': 42 }), 2);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.deepEqual(move.capturedTokenIds, ['bot-0']);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 1);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-0').step, -1);
})

test('protected stack: two opponent tokens on same ordinary square cannot be captured', () => {
  // human step 1+2=3 -> track 16; bot step 42 -> track 16
  const rolled = startMove(stateWith('human', { 'human-0': 1, 'bot-0': 42, 'bot-1': 42 }), 2);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.deepEqual(move.capturedTokenIds, []);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 0);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-0').step, 42);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-1').step, 42);
})

test('safe squares protect opposing tokens from capture', () => {
  // human step 6+2=8 -> track (0+8)%52=8 SAFE; bot step 47 -> track (13+47)%52=8
  const rolled = startMove(stateWith('human', { 'human-0': 6, 'bot-0': 47 }), 2);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.equal(move.fromStep, 6);
  assert.equal(move.toStep, 8);
  assert.equal(move.destinationTrackIndex, 8);
  assert.deepEqual(move.capturedTokenIds, []);
  assert.equal(applyMove(rolled, 'human-0').state.tokens.find((token) => token.id === 'bot-0').step, 47);
})

test('leaving a safe square does not capture there but captures on the ordinary destination', () => {
  // human step 0 (safe track[0]), roll 1 -> track[1] not safe
  // bot-0 step 39 -> track (13+39)%52=0 SAFE (separate safe square, not captured)
  // bot-1 step 40 -> track (13+40)%52=1 (captured)
  const rolled = startMove(stateWith('human', { 'human-0': 0, 'bot-0': 39, 'bot-1': 40 }), 1);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.equal(move.fromStep, 0);
  assert.equal(move.toStep, 1);
  assert.equal(move.destinationTrackIndex, 1);
  assert.deepEqual(move.capturedTokenIds, ['bot-1']);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 1);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-0').step, 39);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-1').step, -1);
})

test('opposing tokens may share a safe square and neither is captured there', () => {
  // human step 6+2=8 -> track 8 SAFE; bot step 47 -> track 8
  const rolled = startMove(stateWith('human', { 'human-0': 6, 'bot-0': 47, 'bot-1': 47 }), 2);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.equal(move.destinationTrackIndex, 8);
  assert.deepEqual(move.capturedTokenIds, []);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 0);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-0').step, 47);
  assert.equal(result.state.tokens.find((token) => token.id === 'bot-1').step, 47);
})

test('home-lane positions are private and cannot capture', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 52, 'bot-0': 47 }), 1);
  const move = rolled.legalMoves.find((candidate) => candidate.tokenId === 'human-0');
  assert.equal(move.toStep, 53);
  assert.equal(move.destinationTrackIndex, null);
  assert.deepEqual(move.capturedTokenIds, []);
});

test('tokens must roll exactly to finish; overshoots pass without moving', () => {
  const beforeFinish = stateWith('human', { 'human-0': 56 });
  assert.deepEqual(getLegalMoves(beforeFinish, 'human', 2), []);
  const noMove = roll(beforeFinish, 2);
  assert.equal(noMove.tokens.find((token) => token.id === 'human-0').step, 56);
  const exact = startMove(beforeFinish, 1);
  const finished = applyMove(exact, 'human-0');
  assert.equal(finished.finished, true);
  assert.equal(finished.state.tokens.find((token) => token.id === 'human-0').step, RULES.finalStep);
});

test('six gives an extra roll even when no token can use it; third six forfeits', () => {
  let state = stateWith('human', { 'human-0': 56, 'human-1': 56, 'human-2': 56, 'human-3': 56 });
  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'human');
  assert.equal(state.phase, 'roll');
  assert.equal(state.consecutiveSixes, 1);
  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'human');
  assert.equal(state.consecutiveSixes, 2);
  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'bot');
  assert.equal(state.consecutiveSixes, 0);
  assert.match(state.message, /forfeited/);
});

test('a legal move with six keeps the turn, but a regular roll changes it', () => {
  const six = applyMove(startMove(createGame(), 6), 'human-0').state;
  assert.equal(six.currentPlayer, 'human');
  assert.equal(six.consecutiveSixes, 1);
  const regular = applyMove(startMove(stateWith('human', { 'human-0': 4 }), 2), 'human-0').state;
  assert.equal(regular.currentPlayer, 'bot');
});

test('capture grants an extra roll', () => {
  // human step 1+2=3 -> track 16; bot step 42 -> track 16
  const rolled = startMove(stateWith('human', { 'human-0': 1, 'bot-0': 42 }), 2);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 1);
  assert.equal(result.state.currentPlayer, 'human');
  assert.equal(result.state.phase, 'roll');
})

test('finishing a token grants an extra roll', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 56, 'human-1': 0, 'human-2': 0, 'human-3': 0 }), 1);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.finished, true);
  assert.equal(result.state.currentPlayer, 'human');
  assert.equal(result.state.phase, 'roll');
});

test('capture bonus and six bonus together grant only one extra roll', () => {
  // human step 1+6=7 -> track (13+7)%52=20; bot step 46 -> track (26+46)%52=20
  const rolled = startMove(stateWith('human', { 'human-0': 1, 'bot-0': 46 }), 6);
  const move = rolled.legalMoves.find((m) => m.tokenId === 'human-0');
  assert.ok(move);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.state.currentPlayer, 'human');
  assert.equal(result.state.phase, 'roll');
  assert.equal(result.state.consecutiveSixes, 1);
})

test('finish bonus and six bonus together grant only one extra roll', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 51, 'human-1': 0, 'human-2': 0, 'human-3': 0 }), 6);
  const move = rolled.legalMoves.find((m) => m.tokenId === 'human-0');
  assert.ok(move);
  assert.equal(move.toStep, 57);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.finished, true);
  assert.equal(result.state.currentPlayer, 'human');
  assert.equal(result.state.phase, 'roll');
  assert.equal(result.state.consecutiveSixes, 1);
});

test('capture bonus resets consecutive-six counter', () => {
  // human-0 at step 0; after two sixes it will be at step 12.
  // bot-0 at step 1 -> track (26+1)%52=27; human step 14 -> track (13+14)%52=27.
  let state = stateWith('human', { 'human-0': 0, 'bot-0': 1 });
  state = roll(state, 6);
  state = applyMove(state, 'human-0').state;
  assert.equal(state.consecutiveSixes, 1);
  state = roll(state, 6);
  state = applyMove(state, 'human-0').state;
  assert.equal(state.consecutiveSixes, 2);
  const rolled3 = roll(state, 2);
  const captureResult = applyMove(rolled3, 'human-0');
  assert.equal(captureResult.captured, 1);
  assert.equal(captureResult.state.consecutiveSixes, 0);
  assert.equal(captureResult.state.currentPlayer, 'human');
})

test('illegal, duplicate, and out-of-phase actions are rejected atomically', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 4 }), 2);
  assert.equal(applyMove(rolled, 'human-1').accepted, false);
  const applied = applyMove(rolled, 'human-0');
  assert.equal(applyMove(applied.state, 'human-0').accepted, false);
  assert.strictEqual(roll(rolled, 6), rolled);
  const initial = createGame();
  assert.strictEqual(applyMove(initial, 'human-0').state, initial);
});

test('all four finished tokens end the match and block queued actions', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 56, 'human-1': 57, 'human-2': 57, 'human-3': 57 }), 1);
  const won = applyMove(rolled, 'human-0').state;
  assert.equal(won.phase, 'game-over');
  assert.equal(won.winner, 'human');
  assert.strictEqual(roll(won, 6), won);
  assert.equal(applyMove(won, 'human-0').accepted, false);
});

test('human enters red start index 0; bot enters blue start index 13', () => {
  const humanStart = trackIndexForStep('human', 0);
  const botStart = trackIndexForStep('bot', 0);
  assert.equal(humanStart, START_INDEX[PLAYER_COLOR['human']]);
  assert.equal(botStart, START_INDEX[PLAYER_COLOR['bot']]);
  assert.equal(humanStart, 0);
  assert.equal(botStart, 13);
});

test('each player route advances in the correct direction around the shared track', () => {
  for (const player of ['human', 'bot']) {
    for (let step = 0; step < RULES.trackLength - 1; step++) {
      const cur = trackIndexForStep(player, step);
      const nxt = trackIndexForStep(player, step + 1);
      assert.equal(nxt, (cur + 1) % RULES.trackLength, `${player} step ${step} should advance by 1`);
    }
  }
});

test('own tokens cannot capture each other', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 4, 'human-1': 6 }), 2);
  const move = rolled.legalMoves.find((m) => m.tokenId === 'human-0');
  assert.deepEqual(move.capturedTokenIds, []);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.captured, 0);
  assert.equal(result.state.tokens.find((t) => t.id === 'human-1').step, 6);
});

test('finished tokens cannot be moved again', () => {
  const state = stateWith('human', { 'human-0': 57 });
  const moves = getLegalMoves(state, 'human', 1);
  assert.ok(!moves.some((m) => m.tokenId === 'human-0'));
});

test('victory only when all four tokens are finished', () => {
  const three = stateWith('human', { 'human-0': 56, 'human-1': 57, 'human-2': 57, 'human-3': 57 });
  const rolled = startMove(three, 1);
  const result = applyMove(rolled, 'human-0');
  assert.equal(result.state.winner, 'human');
  assert.equal(result.state.phase, 'game-over');
  const notYet = stateWith('human', { 'human-0': 56, 'human-1': 57, 'human-2': 57, 'human-3': 0 });
  const rolled2 = startMove(notYet, 1);
  const result2 = applyMove(rolled2, 'human-0');
  assert.equal(result2.state.winner, null);
  assert.notEqual(result2.state.phase, 'game-over');
});

test('bot chooses only legal moves and takes a capture when available', () => {
  // bot step 1+2=3 -> track (26+3)%52=29; human step 16 -> track (13+16)%52=29
  let bot = stateWith('bot', { 'bot-0': 1, 'bot-1': 20, 'human-0': 16 });
  bot = startMove(bot, 2);
  const chosen = chooseBotMove(bot, 'normal');
  assert.ok(bot.legalMoves.some((move) => move.tokenId === chosen.tokenId));
  assert.equal(chosen.tokenId, 'bot-0');
  assert.deepEqual(chosen.capturedTokenIds, ['human-0']);
  assert.equal(chooseBotMove(createGame('human')), null);
})

test('bot wins immediately instead of choosing a non-winning action', () => {
  const bot = stateWith('bot', { 'bot-0': 56, 'bot-1': 57, 'bot-2': 57, 'bot-3': 57 });
  const rolled = startMove(bot, 1);
  const chosen = chooseBotMove(rolled, 'hard');
  assert.equal(chosen.tokenId, 'bot-0');
  assert.equal(applyMove(rolled, chosen.tokenId).state.winner, 'bot');
});

test('bot tie-breaking is stable by default and injectable when seeded', () => {
  const rolled = startMove(createGame('bot'), 6);
  assert.equal(chooseBotMove(rolled, 'easy').tokenId, 'bot-0');
  assert.equal(chooseBotMove(rolled, 'easy', () => 0.75).tokenId, 'bot-3');
});

test('difficulty policy injects randomness only for levels configured with noise', () => {
  const rolled = startMove(createGame('bot'), 6);
  let sample = 0;
  const samples = [0, 0.25, 0.5, 0.75];
  const random = () => samples[sample++ % samples.length];

  assert.equal(chooseBotMoveForDifficulty(rolled, 'beginner', random).tokenId, 'bot-3');
  assert.equal(chooseBotMoveForDifficulty(rolled, 'expert', () => 0.75).tokenId, 'bot-0');
});

test('expert lookahead follows multiple opponent bonus moves', () => {
  const afterBotMove = stateWith('human', {
    'human-0': 32,
    'bot-0': 20,
    'bot-1': 22,
  });

  assert.equal(opponentBestReply(afterBotMove, 'bot', 1), 55);
  assert.equal(opponentBestReply(afterBotMove, 'bot', 2), 110);
});

test('lookahead treats the opponent winning move as an immediate loss', () => {
  const afterBotMove = stateWith('human', {
    'human-0': 56,
    'human-1': 57,
    'human-2': 57,
    'human-3': 57,
  });

  assert.equal(opponentBestReply(afterBotMove, 'bot', 1), 100_000);
});

test('corrupt, empty, and outdated local preferences are normalized safely', () => {
  assert.deepEqual(normalizeLocalData(null), DEFAULT_LOCAL_DATA);
  assert.deepEqual(normalizeLocalData({}), DEFAULT_LOCAL_DATA);
  const recovered = normalizeLocalData({ version: 0, settings: { difficulty: 'impossible', hapticsEnabled: true }, stats: { wins: -4, gamesPlayed: 'many', losses: 2 } });
  assert.equal(recovered.version, 1);
  assert.equal(recovered.settings.difficulty, 'normal');
  assert.equal(recovered.settings.hapticsEnabled, true);
  assert.equal(recovered.stats.wins, 0);
  assert.equal(recovered.stats.gamesPlayed, 0);
  assert.equal(recovered.stats.losses, 2);
});

test('sound is enabled by default while an explicit opt-out is preserved', () => {
  assert.equal(DEFAULT_LOCAL_DATA.settings.soundEnabled, true);
  assert.equal(normalizeLocalData({ settings: {} }).settings.soundEnabled, true);
  assert.equal(normalizeLocalData({ settings: { soundEnabled: false } }).settings.soundEnabled, false);
});

test('sound preference survives local-data serialization and reload', () => {
  const disabled = {
    ...DEFAULT_LOCAL_DATA,
    settings: { ...DEFAULT_LOCAL_DATA.settings, soundEnabled: false },
  };

  assert.equal(deserializeLocalData(serializeLocalData(disabled)).settings.soundEnabled, false);
  assert.equal(deserializeLocalData(serializeLocalData(DEFAULT_LOCAL_DATA)).settings.soundEnabled, true);
});

test('exactly one legal move is identified correctly by the engine', () => {
  const state = stateWith('human', { 'human-0': 50, 'human-1': 57, 'human-2': 57, 'human-3': 57 });
  const moves = getLegalMoves(state, 'human', 2);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].tokenId, 'human-0');
  assert.equal(moves[0].toStep, 52);
});

test('no legal moves on a non-six with all tokens in yard passes the turn', () => {
  const state = createGame('human');
  const after = roll(state, 3);
  assert.equal(after.phase, 'roll');
  assert.equal(after.currentPlayer, 'bot');
  assert.match(after.message, /No legal move/);
});

test('multiple legal moves require explicit selection; wrong token is rejected', () => {
  const state = stateWith('human', { 'human-0': 4, 'human-1': 10 });
  const rolled = startMove(state, 3);
  assert.equal(rolled.legalMoves.length, 2);
  assert.equal(applyMove(rolled, 'human-2').accepted, false);
  assert.equal(applyMove(rolled, 'human-0').accepted, true);
});

test('applying the same move twice is rejected the second time', () => {
  const rolled = startMove(stateWith('human', { 'human-0': 4 }), 2);
  const first = applyMove(rolled, 'human-0');
  assert.equal(first.accepted, true);
  assert.equal(applyMove(first.state, 'human-0').accepted, false);
});

test('all five difficulty levels have distinct weight configurations', () => {
  const levels = ['beginner', 'easy', 'normal', 'hard', 'expert'];
  for (const level of levels) {
    assert.ok(BOT_WEIGHTS[level], `Missing weights for ${level}`);
  }
  assert.ok(BOT_WEIGHTS.beginner.capture < BOT_WEIGHTS.easy.capture);
  assert.ok(BOT_WEIGHTS.easy.capture < BOT_WEIGHTS.normal.capture);
  assert.ok(BOT_WEIGHTS.normal.capture < BOT_WEIGHTS.hard.capture);
  assert.ok(BOT_WEIGHTS.hard.capture < BOT_WEIGHTS.expert.capture);
  assert.equal(BOT_WEIGHTS.beginner.lookahead, 0);
  assert.equal(BOT_WEIGHTS.easy.lookahead, 0);
  assert.equal(BOT_WEIGHTS.normal.lookahead, 0);
  assert.ok(BOT_WEIGHTS.hard.lookahead >= 1);
  assert.ok(BOT_WEIGHTS.expert.lookahead >= 2);
  assert.ok(BOT_WEIGHTS.beginner.randomNoise > 0);
  assert.ok(BOT_WEIGHTS.easy.randomNoise > 0);
  assert.equal(BOT_WEIGHTS.hard.randomNoise, 0);
  assert.equal(BOT_WEIGHTS.expert.randomNoise, 0);
});

test('all five difficulty levels select only legal moves', () => {
  const levels = ['beginner', 'easy', 'normal', 'hard', 'expert'];
  const state = stateWith('bot', { 'bot-0': 5, 'bot-1': 20, 'bot-2': 30, 'bot-3': 40 });
  const rolled = startMove(state, 3);
  for (const level of levels) {
    const chosen = chooseBotMove(rolled, level);
    assert.ok(chosen, `${level} returned null`);
    assert.ok(rolled.legalMoves.some((m) => m.tokenId === chosen.tokenId), `${level} chose illegal move`);
  }
});

test('normal, hard, and expert prefer capture over plain progress', () => {
  // bot step 1+2=3 -> track 29; human step 16 -> track 29 (capture)
  const state = stateWith('bot', { 'bot-0': 1, 'bot-1': 20, 'human-0': 16 });
  const rolled = startMove(state, 2);
  for (const level of ['normal', 'hard', 'expert']) {
    const chosen = chooseBotMove(rolled, level);
    assert.equal(chosen.tokenId, 'bot-0', `${level} should prefer capture`);
  }
})

test('expert avoids landing on a threatened square when a safe alternative exists', () => {
  // bot-0 step 1+1=2 -> track (26+2)%52=28; human step 15 -> track (13+15)%52=28 (threatened)
  // bot-1 step 7+1=8 -> track (26+8)%52=34 SAFE (preferred)
  const state = stateWith('bot', { 'bot-0': 1, 'bot-1': 7, 'human-0': 15 });
  const rolled = startMove(state, 1);
  const chosen = chooseBotMove(rolled, 'expert');
  assert.equal(chosen.tokenId, 'bot-1');
})

test('beginner uses random noise and varies choices across seeds', () => {
  const rolled = startMove(stateWith('bot', { 'bot-0': 4, 'bot-1': 10, 'bot-2': 20, 'bot-3': 30 }), 3);
  const results = new Set();
  for (let i = 1; i <= 10; i++) {
    const seed = i / 11;
    results.add(chooseBotMove(rolled, 'beginner', () => seed).tokenId);
  }
  assert.ok(results.size >= 2, 'beginner should vary choices with different seeds');
});

test('dice distribution is uniform across 600 rolls with a counter-based RNG', () => {
  let counter = 0;
  const seededRandom = () => { counter = (counter + 1) % 600; return counter / 600; };
  const counts = new Array(7).fill(0);
  for (let i = 0; i < 600; i++) counts[rollDie(seededRandom)]++;
  for (let face = 1; face <= 6; face++) {
    assert.ok(counts[face] >= 50 && counts[face] <= 150, `Face ${face} count ${counts[face]} outside expected range`);
  }
});

test('bot cannot make illegal moves under any difficulty', () => {
  for (const level of ['beginner', 'easy', 'normal', 'hard', 'expert']) {
    const state = stateWith('bot', { 'bot-0': 50, 'bot-1': 57, 'bot-2': 57, 'bot-3': 57 });
    for (let die = 1; die <= 6; die++) {
      const rolled = roll(state, die);
      if (rolled.phase !== 'move') continue;
      const chosen = chooseBotMove(rolled, level);
      if (!chosen) continue;
      assert.ok(rolled.legalMoves.some((m) => m.tokenId === chosen.tokenId), `${level} die=${die} chose illegal move`);
    }
  }
});

test('human and bot turns obey identical rules for entry, movement, and capture', () => {
  // human: step 1+2=3 -> track (13+3)%52=16; bot step 42 -> track (26+42)%52=16
  const humanRolled = startMove(stateWith('human', { 'human-0': 1, 'bot-0': 42 }), 2);
  const humanMove = humanRolled.legalMoves.find((m) => m.tokenId === 'human-0');
  assert.ok(humanMove, 'human should have a legal move');
  assert.deepEqual(humanMove.capturedTokenIds, ['bot-0']);
  const humanResult = applyMove(humanRolled, 'human-0');
  assert.equal(humanResult.captured, 1);
  assert.equal(humanResult.state.tokens.find((t) => t.id === 'bot-0').step, -1);
  assert.equal(humanResult.state.currentPlayer, 'human');

  // bot: step 1+2=3 -> track (26+3)%52=29; human step 16 -> track (13+16)%52=29
  const botRolled = startMove(stateWith('bot', { 'bot-0': 1, 'human-0': 16 }), 2);
  const botMove = botRolled.legalMoves.find((m) => m.tokenId === 'bot-0');
  assert.ok(botMove, 'bot should have a legal move');
  assert.deepEqual(botMove.capturedTokenIds, ['human-0']);
  const botResult = applyMove(botRolled, 'bot-0');
  assert.equal(botResult.captured, 1);
  assert.equal(botResult.state.tokens.find((t) => t.id === 'human-0').step, -1);
  assert.equal(botResult.state.currentPlayer, 'bot');
});

test('opponent at step 51 entering home lane is not treated as threatening the shared track', () => {
  // human-0 at step 51 (shared 51) can only enter its home lane, never capture shared 0..5.
  // bot-0 at step 27 (shared 1) is 2 ahead of shared 51, so moving 5 to shared 6 grants NO real escapeThreat.
  // bot-1 at step 16 (shared 42) + 5 lands on safe square shared 47 (+22 for hard).
  const state = stateWith('bot', { 'bot-0': 27, 'bot-1': 16, 'bot-2': 57, 'bot-3': 57, 'human-0': 51 });
  const rolled = startMove(state, 5);
  assert.equal(chooseBotMove(rolled, 'hard').tokenId, 'bot-1');
});

test('two consecutive sixes with no legal moves advance counter before third forfeits for bot', () => {
  let state = stateWith('bot', { 'bot-0': 56, 'bot-1': 56, 'bot-2': 56, 'bot-3': 56 });
  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'bot');
  assert.equal(state.phase, 'roll');
  assert.equal(state.diceValue, 6);
  assert.equal(state.consecutiveSixes, 1);

  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'bot');
  assert.equal(state.phase, 'roll');
  assert.equal(state.diceValue, 6);
  assert.equal(state.consecutiveSixes, 2);

  state = roll(state, 6);
  assert.equal(state.currentPlayer, 'human');
  assert.equal(state.phase, 'roll');
  assert.equal(state.diceValue, null);
  assert.equal(state.consecutiveSixes, 0);
});

test('full deterministic matches terminate cleanly with valid invariants for both human and bot winners', () => {
  function runFullMatch(seedInit, startingPlayer, botDifficulty) {
    let seed = seedInit >>> 0;
    const rng = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    let state = createGame(startingPlayer);
    let actions = 0;
    let captures = 0;
    let seenSixes = new Set();
    while (state.phase !== 'game-over' && actions < 5000) {
      if (state.phase === 'roll') {
        const die = rollDie(rng);
        assert.ok(die >= 1 && die <= 6);
        seenSixes.add(die);
        state = roll(state, die);
      } else {
        const move = state.currentPlayer === 'bot'
          ? chooseBotMoveForDifficulty(state, botDifficulty, rng)
          : state.legalMoves[Math.floor(rng() * state.legalMoves.length)];
        assert.ok(move);
        const result = applyMove(state, move.tokenId);
        assert.equal(result.accepted, true);
        captures += result.captured;
        state = result.state;
      }
      assert.equal(state.tokens.length, 8);
      for (const token of state.tokens) {
        assert.ok(token.step >= -1 && token.step <= RULES.finalStep);
      }
      assert.ok(state.consecutiveSixes >= 0 && state.consecutiveSixes < RULES.maxConsecutiveSixes);
      actions += 1;
    }
    assert.equal(state.phase, 'game-over');
    assert.ok(state.winner === 'human' || state.winner === 'bot');
    const winnerHome = state.tokens.filter((t) => t.owner === state.winner && t.step === RULES.finalStep).length;
    assert.equal(winnerHome, 4);
    assert.equal(seenSixes.size, 6);
    assert.strictEqual(roll(state, 6), state);
    assert.equal(applyMove(state, 'human-0').accepted, false);
    const restarted = createGame('human');
    assert.equal(restarted.phase, 'roll');
    assert.equal(restarted.winner, null);
    assert.equal(restarted.turnNumber, 1);
    assert.ok(restarted.tokens.every((t) => t.step === -1));
    return { winner: state.winner, captures };
  }

  const winners = new Set();
  for (const [seed, starter, diff] of [
    [1, 'human', 'beginner'],
    [2, 'bot', 'normal'],
    [3, 'human', 'hard'],
    [4, 'bot', 'expert'],
    [42, 'bot', 'easy'],
    [99, 'human', 'expert'],
    [123, 'bot', 'hard'],
    [777, 'human', 'normal'],
  ]) {
    const result = runFullMatch(seed, starter, diff);
    winners.add(result.winner);
  }
  assert.ok(winners.has('human') && winners.has('bot'), `Expected both human and bot winners, got: ${[...winners]}`);
});
