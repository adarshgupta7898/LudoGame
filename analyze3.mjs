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

// For human (red, start=13): step X -> track (13+X)%52
// For bot (blue, start=26): step Y -> track (26+Y)%52

// Test: 'single opponent token on ordinary square is captured'
// Need: human step X, bot step Y, roll 2, such that (13+X+2)%52 == (26+Y)%52 and not safe
// Old: X=5, Y=33 -> (13+7)%52=20, (26+33)%52=7 -> WRONG
// New: find X,Y
console.log('=== Capture test (human rolls 2) ===');
for (let x = 1; x <= 30; x++) {
  const dest = (13+x+2) % 52;
  if (SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    console.log('human step '+x+' + 2 -> track['+dest+'] = '+JSON.stringify(TRACK[dest])+', bot step '+botY);
    break;
  }
}

// Test: 'protected stack: two opponent tokens on same ordinary square cannot be captured'
// Need: human step X, bot step Y (two bots), roll 2, same dest, not safe
console.log('\n=== Protected stack test (human rolls 2) ===');
for (let x = 1; x <= 30; x++) {
  const dest = (13+x+2) % 52;
  if (SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    console.log('human step '+x+' + 2 -> track['+dest+'], bot step '+botY+' (use same for bot-0 and bot-1)');
    break;
  }
}

// Test: 'safe squares protect opposing tokens from capture'
// Need: human step X, roll 2, dest is SAFE, bot step Y at same safe dest
// Old: X=6, Y=34, roll 2 -> (13+8)%52=21 SAFE, (26+34)%52=8 -> NOT same
// New: find X such that (13+X+2)%52 is safe, and bot step Y = (safe_idx - 26 + 52)%52
console.log('\n=== Safe square protection test (human rolls 2) ===');
for (let x = 0; x <= 30; x++) {
  const dest = (13+x+2) % 52;
  if (!SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY >= 0 && botY < 52) {
    console.log('human step '+x+' + 2 -> track['+dest+'] SAFE, bot step '+botY);
    // Also verify: human step X is not safe (so human can move)
    const humanCur = (13+x) % 52;
    console.log('  human current track['+humanCur+'] safe?', SAFE.has(humanCur));
    break;
  }
}

// Test: 'leaving a safe square does not capture there but captures on the ordinary destination'
// Need: human step X (on safe), roll 1, dest X+1 is NOT safe, bot-1 at step Y at dest X+1
// Old: X=8, Y=35, roll 1 -> (13+9)%52=22 not safe, (26+35)%52=9 -> NOT same
// New: find X such that (13+X)%52 is safe, (13+X+1)%52 is not safe
console.log('\n=== Leaving safe square test (human rolls 1) ===');
for (let x = 0; x <= 51; x++) {
  const cur = (13+x) % 52;
  const dest = (13+x+1) % 52;
  if (!SAFE.has(cur)) continue;
  if (SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    // Also need bot-0 at some other safe square
    const botSafe = (cur - 26 + 52) % 52; // bot at same safe square
    console.log('human step '+x+' (safe track['+cur+']), roll 1 -> track['+dest+'] not safe');
    console.log('  bot-1 step '+botY+' at dest, bot-0 step '+botSafe+' at safe square');
    break;
  }
}

// Test: 'opposing tokens may share a safe square and neither is captured there'
// Need: human step X, roll 2, dest is SAFE, two bots at same safe dest
console.log('\n=== Shared safe square test (human rolls 2) ===');
for (let x = 0; x <= 30; x++) {
  const dest = (13+x+2) % 52;
  if (!SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY >= 0 && botY < 52) {
    console.log('human step '+x+' + 2 -> track['+dest+'] SAFE, bot step '+botY+' (use for bot-0 and bot-1)');
    break;
  }
}

// Test: 'capture grants an extra roll'
// Need: human step X, bot step Y, roll 2, capture
console.log('\n=== Capture extra roll test (human rolls 2) ===');
for (let x = 1; x <= 30; x++) {
  const dest = (13+x+2) % 52;
  if (SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    console.log('human step '+x+' + 2 -> track['+dest+'], bot step '+botY);
    break;
  }
}

// Test: 'capture bonus and six bonus together grant only one extra roll'
// Need: human step X, bot step Y, roll 6, capture
console.log('\n=== Capture+six bonus test (human rolls 6) ===');
for (let x = 1; x <= 30; x++) {
  const dest = (13+x+6) % 52;
  if (SAFE.has(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    console.log('human step '+x+' + 6 -> track['+dest+'], bot step '+botY);
    break;
  }
}

// Test: 'capture bonus resets consecutive-six counter'
// Old: human-0 at 3, bot-0 at 43, two sixes then roll 2
// After two sixes: human-0 at 3+6+6=15, bot-0 at 43
// human step 15+2=17 -> track (13+17)%52=30, bot step 43 -> track (26+43)%52=17 -> NOT same
// Need: human step A, bot step B, such that after two sixes (A+12) and then roll 2: (13+A+14)%52 == (26+B)%52
console.log('\n=== Capture resets sixes counter test ===');
for (let a = 0; a <= 30; a++) {
  const dest = (13+a+14) % 52; // after 2 sixes + roll 2
  if (SAFE.has(dest)) continue;
  const botB = (dest - 26 + 52) % 52;
  if (botB > 0 && botB < 52) {
    // Also verify intermediate steps don't overshoot
    const step6 = (13+a+6) % 52;
    const step12 = (13+a+12) % 52;
    console.log('human step '+a+', bot step '+botB);
    console.log('  after six: human track['+(a+6)+']='+(13+a+6)+'%52='+step6);
    console.log('  after two sixes: human track['+(a+12)+']='+(13+a+12)+'%52='+step12);
    console.log('  after roll 2: human track['+(a+14)+']='+(13+a+14)+'%52='+dest+' == bot track['+botB+']='+(26+botB)+'%52='+(26+botB)%52);
    break;
  }
}

// Test: 'bot chooses only legal moves and takes a capture when available'
// Old: bot-0 at 5, bot-1 at 20, human-0 at 33, roll 2
// bot step 5+2=7 -> track (26+7)%52=33, human step 33 -> track (13+33)%52=46 -> NOT same
// Need: bot step X, human step Y, roll 2, capture
console.log('\n=== Bot capture test (bot rolls 2) ===');
for (let x = 1; x <= 30; x++) {
  const dest = (26+x+2) % 52;
  if (SAFE.has(dest)) continue;
  const humanY = (dest - 13 + 52) % 52;
  if (humanY > 0 && humanY < 52) {
    console.log('bot step '+x+' + 2 -> track['+dest+'], human step '+humanY);
    // Need a second bot token at a different position for the test
    const bot1 = (x + 15) % 51 + 1; // some other position
    console.log('  bot-1 could be at step '+bot1);
    break;
  }
}

// Test: 'human and bot turns obey identical rules for entry, movement, and capture'
// Uses same X,Y for both players - need to find values that work for both
console.log('\n=== Symmetry test: find X,Y for both human and bot ===');
// For human: (13+X+2)%52 == (26+Y)%52 -> Y = (X-11+52)%52
// For bot: (26+X+2)%52 == (13+Y)%52 -> Y = (X+15)%52
// These can't be equal, so we need separate values
// Let's find the smallest X for each:
let humanX = -1, humanY = -1, botX = -1, botY2 = -1;
for (let x = 1; x <= 30; x++) {
  if (humanX < 0) {
    const dest = (13+x+2) % 52;
    if (!SAFE.has(dest)) {
      const y = (dest - 26 + 52) % 52;
      if (y > 0 && y < 52) { humanX = x; humanY = y; }
    }
  }
  if (botX < 0) {
    const dest = (26+x+2) % 52;
    if (!SAFE.has(dest)) {
      const y = (dest - 13 + 52) % 52;
      if (y > 0 && y < 52) { botX = x; botY2 = y; }
    }
  }
  if (humanX >= 0 && botX >= 0) break;
}
console.log('For human: player-0 at step '+humanX+', other-0 at step '+humanY+', roll 2');
console.log('For bot: player-0 at step '+botX+', other-0 at step '+botY2+', roll 2');

// Test: 'expert avoids landing on a threatened square when a safe alternative exists'
// Old: bot-0 at 6, bot-1 at 12, human-0 at 32, roll 1
// bot-0 step 6+1=7 -> track (26+7)%52=33, human step 32 -> track (13+32)%52=45 -> NOT same
// bot-1 step 12+1=13 -> track (26+13)%52=39 SAFE -> no threat
// Need: bot-0 at X, bot-1 at Z, human-0 at Y, roll 1
// bot-0 step X+1 -> track (26+X+1)%52 == (13+Y)%52 (threatened)
// bot-1 step Z+1 -> track (26+Z+1)%52 != (13+Y)%52 (safe alternative)
console.log('\n=== Expert threat avoidance test (bot rolls 1) ===');
for (let x = 1; x <= 30; x++) {
  const dest0 = (26+x+1) % 52;
  if (SAFE.has(dest0)) continue; // bot-0 destination must not be safe
  const humanY = (dest0 - 13 + 52) % 52;
  if (humanY <= 0 || humanY >= 52) continue;
  // Find bot-1 at Z such that (26+Z+1)%52 is safe or different
  for (let z = 1; z <= 30; z++) {
    if (z === x) continue;
    const dest1 = (26+z+1) % 52;
    if (dest1 === dest0) continue; // must be different destination
    // bot-1's destination should be safe (so it's the preferred move)
    if (SAFE.has(dest1)) {
      console.log('bot-0 step '+x+' + 1 -> track['+dest0+'] (threatened by human step '+humanY+')');
      console.log('bot-1 step '+z+' + 1 -> track['+dest1+'] SAFE (preferred)');
      console.log('human-0 step '+humanY);
      break;
    }
  }
  break;
}

// Test: 'opponent at step 51 entering home lane is not treated as threatening the shared track'
// Old: bot-0 at 27, bot-1 at 16, bot-2/3 at 57, human-0 at 51, roll 5
// bot-0 step 27+5=32 -> track (26+32)%52=6, human step 51 -> in home lane (not on track)
// bot-1 step 16+5=21 -> track (26+21)%52=47 SAFE
// This test checks that human at step 51 (entering home lane) doesn't threaten track
// human step 51 is in home lane (step >= 52 is home lane, but 51 is last track step)
// Actually step 51 is still on track: track (13+51)%52=12
// After roll 5: step 56 -> home lane step 56-52=4 -> HOME_LANES.red[4]=[6,7]
// So human at step 51 CAN'T capture on track after roll 5 (goes to home lane)
// The test should still work conceptually, just need correct step values
console.log('\n=== Opponent entering home lane test ===');
// human step 51 -> track (13+51)%52=12 at [0,6]
// After roll 5: step 56 -> home lane (red home lane step 4 = [6,7])
const humanStep51 = (13+51)%52;
console.log('human step 51 -> track['+humanStep51+'] =', JSON.stringify(TRACK[humanStep51]));
// bot-0 at step 27+5=32 -> track (26+32)%52=6
// bot-1 at step 16+5=21 -> track (26+21)%52=47 SAFE -> bot-1 preferred
// These values still work! Let's verify:
const bot0dest = (26+27+5)%52;
const bot1dest = (26+16+5)%52;
console.log('bot-0 step 27+5=32 -> track['+bot0dest+'] safe?', SAFE.has(bot0dest));
console.log('bot-1 step 16+5=21 -> track['+bot1dest+'] safe?', SAFE.has(bot1dest));
// bot-1 lands on safe -> preferred. But is human at step 51 threatening bot-0's dest?
// human step 51 is on track[12]. After roll 5 it goes to home lane, not track[6].
// So bot-0's dest track[6] is NOT threatened by human. 
// But the test expects bot-1 to be chosen (safe square). Let's check if bot-0 is threatened.
// For bot-0 to be threatened: human must be able to reach track[6] in one roll.
// human at step 51 -> track[12]. To reach track[6] = (13+X)%52=6 -> X=(6-13+52)%52=45
// human step 45 -> track[6]. But human is at step 51, not 45. So no threat.
// The test might need different values. Let me check what makes bot-1 preferred over bot-0.
// bot-0 lands on track[6] (not safe, not threatened) -> score based on progress
// bot-1 lands on track[47] (SAFE) -> safe bonus
// For 'hard' difficulty, safe square bonus should make bot-1 preferred.
console.log('This test should still work with old values - verifying...');
console.log('bot-0 dest track['+bot0dest+'] =', JSON.stringify(TRACK[bot0dest]));
console.log('bot-1 dest track['+bot1dest+'] =', JSON.stringify(TRACK[bot1dest]));
