// Verify capture test: human-0 at step 5, bot-0 at step 33, roll 2
// human step 5 -> track index (13+5)%52 = 18
// human step 7 -> track index (13+7)%52 = 20
// bot step 33 -> track index (26+33)%52 = 59%52 = 7... wait
// Actually: human step 5+2=7 -> track index (13+7)%52 = 20
// bot step 33 -> track index (26+33)%52 = 59%52 = 7
// These are different! So no capture. Let me recalculate.

const TRACK = [
  [6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],
  [1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],
  [8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
  [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]
];

const START = { red: 13, blue: 26, green: 0, yellow: 39 };

function trackIdx(color, step) {
  if (step < 0 || step >= 52) return null;
  return (START[color] + step) % 52;
}

console.log('=== Capture test: human-0 at step 5, bot-0 at step 33, roll 2 ===');
const humanStep5 = trackIdx('red', 5);
const humanStep7 = trackIdx('red', 7);
const botStep33 = trackIdx('blue', 33);
console.log('human step 5 -> track index:', humanStep5, 'at', TRACK[humanStep5]);
console.log('human step 7 -> track index:', humanStep7, 'at', TRACK[humanStep7]);
console.log('bot step 33 -> track index:', botStep33, 'at', TRACK[botStep33]);
console.log('Capture happens if human step 7 == bot step 33:', humanStep7 === botStep33);

console.log('\n=== Need to find new step values for capture test ===');
// Find a human step X such that (13+X+2)%52 == (26+Y)%52 for some bot step Y
// i.e. (13+X+2) == (26+Y) mod 52
// i.e. Y = (13+X+2-26+52) % 52 = (X-11+52) % 52
for (let x = 0; x <= 50; x++) {
  const dest = (13+x+2) % 52;
  const botY = (dest - 26 + 52) % 52;
  if (botY >= 0 && botY < 52 && dest !== 13 && dest !== 26 && dest !== 0 && dest !== 39 &&
      ![0,8,13,21,26,34,39,47].includes(dest)) {
    console.log('human step '+x+' + roll 2 -> track['+dest+'] = '+JSON.stringify(TRACK[dest])+', bot step '+botY+' -> same track['+dest+']');
    if (x <= 10) break;
  }
}

console.log('\n=== Safe square test: human-0 at step 6, bot-0 at step 34, roll 2 ===');
// human step 6+2=8 -> track index (13+8)%52=21 -> safe? 
const humanStep8 = trackIdx('red', 8);
const botStep34 = trackIdx('blue', 34);
console.log('human step 8 -> track index:', humanStep8, 'SAFE?', [0,8,13,21,26,34,39,47].includes(humanStep8));
console.log('bot step 34 -> track index:', botStep34, 'at', TRACK[botStep34]);
console.log('Same square?', humanStep8 === botStep34);

console.log('\n=== Leaving safe square test: human-0 at step 8, bot-0 at step 34, bot-1 at step 35, roll 1 ===');
const humanStep9 = trackIdx('red', 9);
const botStep35 = trackIdx('blue', 35);
console.log('human step 9 -> track index:', humanStep9, 'SAFE?', [0,8,13,21,26,34,39,47].includes(humanStep9));
console.log('bot step 35 -> track index:', botStep35);
console.log('Same square?', humanStep9 === botStep35);

console.log('\n=== Capture bonus test: human-0 at step 4, bot-0 at step 36, roll 6 ===');
const humanStep10 = trackIdx('red', 10);
const botStep36 = trackIdx('blue', 36);
console.log('human step 4+6=10 -> track index:', humanStep10);
console.log('bot step 36 -> track index:', botStep36);
console.log('Same square?', humanStep10 === botStep36);

console.log('\n=== Bot capture test: bot-0 at step 5, bot-1 at step 20, human-0 at step 33, roll 2 ===');
const botStep5 = trackIdx('blue', 5);
const botStep7 = trackIdx('blue', 7);
const humanStep33 = trackIdx('red', 33);
console.log('bot step 5+2=7 -> track index:', botStep7);
console.log('human step 33 -> track index:', humanStep33);
console.log('Same square?', botStep7 === humanStep33);

console.log('\n=== Human/bot symmetry test: player-0 at step 5, other-0 at step 33, roll 2 ===');
// For human: (13+5+2)%52=20, for bot: (26+33)%52=7 -> NOT same
// For bot: (26+5+2)%52=7, for human: (13+33)%52=46 -> NOT same
// Need to find symmetric values
console.log('human step 5+2=7 -> track:', trackIdx('red',7), 'bot step 33 -> track:', trackIdx('blue',33));
console.log('bot step 5+2=7 -> track:', trackIdx('blue',7), 'human step 33 -> track:', trackIdx('red',33));

console.log('\n=== Find new values for human/bot symmetry test ===');
// For human: (13+X+2)%52 == (26+Y)%52 -> Y = (13+X+2-26+52)%52 = (X-11+52)%52
// For bot: (26+X+2)%52 == (13+Y)%52 -> Y = (26+X+2-13+52)%52 = (X+15)%52
// Need same X and Y for both
// (X-11+52)%52 == (X+15)%52 -> -11 == 15 mod 52 -> 41 == 15 -> NO
// So we need different X,Y pairs for each player
// Let's find X,Y where human(X+2)==bot(Y) AND bot(X+2)==human(Y)
// (13+X+2)%52 == (26+Y)%52 AND (26+X+2)%52 == (13+Y)%52
// From first: Y = (X-11+52)%52
// From second: Y = (X+15)%52
// (X-11+52)%52 == (X+15)%52 -> -11 == 15 mod 52 -> impossible
// So the symmetry test needs different step values for human vs bot
// The test uses same positions for both players - this won't work with asymmetric starts
// Let's check what the test actually does:
// stateWith(player, { [player+'-0']: 5, [other+'-0']: 33 })
// For human: human-0 at 5, bot-0 at 33. human rolls 2, moves to step 7.
//   human track idx = (13+7)%52=20, bot track idx = (26+33)%52=7. NOT same -> no capture!
// For bot: bot-0 at 5, human-0 at 33. bot rolls 2, moves to step 7.
//   bot track idx = (26+7)%52=33, human track idx = (13+33)%52=46. NOT same -> no capture!
// The test is broken with new mapping. Need to find new values.

// Find X,Y such that for human: (13+X+2)%52 == (26+Y)%52 AND for bot: (26+X+2)%52 == (13+Y)%52
// From human: Y_h = (X-11+52)%52
// From bot: Y_b = (X+15)%52
// We need Y_h == Y_b: (X-11)%52 == (X+15)%52 -> impossible
// So we need different (X,Y) for each player in the symmetry test.
// OR we can use a non-symmetric test.
// Let's find good values:
console.log('\nFinding capture positions for human (roll 2):');
for (let x = 1; x <= 20; x++) {
  const dest = (13+x+2) % 52;
  if ([0,8,13,21,26,34,39,47].includes(dest)) continue;
  const botY = (dest - 26 + 52) % 52;
  if (botY > 0 && botY < 52) {
    console.log('  human step '+x+' + 2 -> track['+dest+'], bot step '+botY+' -> same');
    break;
  }
}
console.log('Finding capture positions for bot (roll 2):');
for (let x = 1; x <= 20; x++) {
  const dest = (26+x+2) % 52;
  if ([0,8,13,21,26,34,39,47].includes(dest)) continue;
  const humanY = (dest - 13 + 52) % 52;
  if (humanY > 0 && humanY < 52) {
    console.log('  bot step '+x+' + 2 -> track['+dest+'], human step '+humanY+' -> same');
    break;
  }
}
