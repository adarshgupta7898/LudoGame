const TRACK = [
  [6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],
  [1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],
  [8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
  [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]
];
const START = { red: 13, blue: 26, green: 0, yellow: 39 };
const SAFE = new Set([0,8,13,21,26,34,39,47]);

function trackIdx(color, step) {
  if (step < 0 || step >= 52) return null;
  return (START[color] + step) % 52;
}

// Test: 'expert lookahead follows multiple opponent bonus moves'
// Old: human-0 at 32, bot-0 at 10, bot-1 at 12
// opponentBestReply(state, 'bot', 1) == 55
// opponentBestReply(state, 'bot', 2) == 110
// This test is about the bot's lookahead scoring, not about captures
// The step values are relative to each player's start, so they should still work
// as long as the positions are valid (0..51 on track)
// Let's verify: human-0 at step 32 -> track (13+32)%52=45
// bot-0 at step 10 -> track (26+10)%52=36
// bot-1 at step 12 -> track (26+12)%52=38
// These are all valid track positions. The test checks scoring, not captures.
// The scoring is based on step progress (higher step = better), so it should still work.
console.log('=== Expert lookahead test ===');
console.log('human-0 step 32 -> track['+trackIdx('red',32)+']');
console.log('bot-0 step 10 -> track['+trackIdx('blue',10)+']');
console.log('bot-1 step 12 -> track['+trackIdx('blue',12)+']');
console.log('These are valid positions, test should work.');

// Test: 'lookahead treats the opponent winning move as an immediate loss'
// human-0 at 56, human-1/2/3 at 57 -> human can win with roll 1
// This is about step values, not track positions. Should still work.
console.log('\n=== Lookahead winning move test ===');
console.log('human-0 step 56 -> home lane step 4 (valid)');
console.log('This test should work unchanged.');

// Test: 'capture bonus resets consecutive-six counter'
// New values: human-0 at 0, bot-0 at 1
// After two sixes: human-0 at 12, bot-0 at 1
// Roll 2: human-0 at 14 -> track (13+14)%52=27, bot-0 at 1 -> track (26+1)%52=27 ✓
console.log('\n=== Capture resets sixes counter - verify ===');
const h14 = (13+14)%52;
const b1 = (26+1)%52;
console.log('human step 14 -> track['+h14+'] =', JSON.stringify(TRACK[h14]));
console.log('bot step 1 -> track['+b1+'] =', JSON.stringify(TRACK[b1]));
console.log('Same?', h14 === b1);
console.log('Safe?', SAFE.has(h14));

// Verify the two sixes don't cause issues
// human-0 starts at step 0, rolls 6 -> step 6 -> track (13+6)%52=19
// rolls 6 again -> step 12 -> track (13+12)%52=25
// rolls 2 -> step 14 -> track (13+14)%52=27 == bot track[27] ✓
console.log('human step 0 -> track['+trackIdx('red',0)+']');
console.log('human step 6 -> track['+trackIdx('red',6)+']');
console.log('human step 12 -> track['+trackIdx('red',12)+']');
console.log('human step 14 -> track['+trackIdx('red',14)+']');

// Test: 'bot chooses only legal moves and takes a capture when available'
// New: bot-0 at 1, bot-1 at 20, human-0 at 16, roll 2
// bot-0 step 1+2=3 -> track (26+3)%52=29, human step 16 -> track (13+16)%52=29 ✓
const b3 = (26+3)%52;
const h16 = (13+16)%52;
console.log('\n=== Bot capture test verify ===');
console.log('bot step 3 -> track['+b3+'] =', JSON.stringify(TRACK[b3]));
console.log('human step 16 -> track['+h16+'] =', JSON.stringify(TRACK[h16]));
console.log('Same?', b3 === h16);
console.log('Safe?', SAFE.has(b3));

// Test: 'normal, hard, and expert prefer capture over plain progress'
// Old: bot-0 at 5, bot-1 at 20, human-0 at 33, roll 2
// New: bot-0 at 1, bot-1 at 20, human-0 at 16, roll 2
// bot-0 step 1+2=3 -> track 29, human step 16 -> track 29 ✓
// bot-1 step 20+2=22 -> track (26+22)%52=48 (no capture)
console.log('\n=== Normal/hard/expert prefer capture ===');
console.log('bot-0 step 1+2=3 -> track['+b3+'] captures human step 16 -> track['+h16+']');
console.log('bot-1 step 20+2=22 -> track['+(26+22)%52+'] (no capture)');

// Test: 'expert avoids landing on a threatened square when a safe alternative exists'
// New: bot-0 at 1, bot-1 at 7, human-0 at 15, roll 1
// bot-0 step 1+1=2 -> track (26+2)%52=28, human step 15 -> track (13+15)%52=28 ✓ (threatened)
// bot-1 step 7+1=8 -> track (26+8)%52=34 SAFE ✓ (preferred)
const b2 = (26+2)%52;
const h15 = (13+15)%52;
const b8 = (26+8)%52;
console.log('\n=== Expert threat avoidance verify ===');
console.log('bot-0 step 2 -> track['+b2+'] =', JSON.stringify(TRACK[b2]));
console.log('human step 15 -> track['+h15+'] =', JSON.stringify(TRACK[h15]));
console.log('Same (threatened)?', b2 === h15);
console.log('bot-1 step 8 -> track['+b8+'] SAFE?', SAFE.has(b8));

// Test: 'opponent at step 51 entering home lane'
// Old: bot-0 at 27, bot-1 at 16, human-0 at 51, roll 5
// human step 51 -> track (13+51)%52=12 at [0,6]
// After roll 5: step 56 -> home lane (not on track, can't capture)
// bot-0 step 27+5=32 -> track (26+32)%52=6 (not safe, not threatened by human)
// bot-1 step 16+5=21 -> track (26+21)%52=47 SAFE
// The test expects bot-1 to be chosen (safe square preferred over non-safe)
// But wait: is bot-0's destination threatened? human at step 51 can't reach track[6] with roll 5
// (human goes to home lane). So bot-0 is NOT threatened. Bot-1 lands on safe square.
// For 'hard' difficulty: safe square bonus should make bot-1 preferred.
// This test should still work with old values!
console.log('\n=== Opponent entering home lane test verify ===');
const h51 = (13+51)%52;
const bot0_32 = (26+32)%52;
const bot1_21 = (26+21)%52;
console.log('human step 51 -> track['+h51+'] =', JSON.stringify(TRACK[h51]));
console.log('bot-0 step 32 -> track['+bot0_32+'] safe?', SAFE.has(bot0_32));
console.log('bot-1 step 21 -> track['+bot1_21+'] safe?', SAFE.has(bot1_21));
// human step 51+5=56 -> home lane, not on track -> can't threaten bot-0
console.log('human step 56 is in home lane -> cannot threaten track');
console.log('Test should work with old values: bot-0=27, bot-1=16, human-0=51, roll=5');

// Test: 'finish bonus and six bonus together grant only one extra roll'
// Old: human-0 at 51, human-1/2/3 at 0, roll 6
// human step 51+6=57 -> finished ✓
// human-1/2/3 at step 0 -> track (13+0)%52=13 (valid)
// Roll 6 on human-0 at step 51: 51+6=57 = finalStep ✓
console.log('\n=== Finish+six bonus test ===');
console.log('human-0 step 51+6=57 -> finished ✓');
console.log('human-1/2/3 at step 0 -> track['+trackIdx('red',0)+'] (valid)');
