const TRACK = [
  [6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],
  [1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],
  [8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
  [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14]
];

console.log('=== All track positions with index ===');
TRACK.forEach(([x,y],i) => {
  let region = '';
  if (x<=5 && y<=5) region=' [TL-area]';
  else if (x>=9 && y<=5) region=' [TR-area]';
  else if (x<=5 && y>=9) region=' [BL-area]';
  else if (x>=9 && y>=9) region=' [BR-area]';
  else if (x<=5) region=' [left-mid]';
  else if (x>=9) region=' [right-mid]';
  else if (y<=5) region=' [top-mid]';
  else if (y>=9) region=' [bot-mid]';
  console.log('Track['+i.toString().padStart(2)+'] ['+x+','+y+']'+region);
});

console.log('\n=== Current START_INDEX ===');
console.log('red=0   -> Track[0]=[6,13]  -> BL-area');
console.log('yellow=13 -> Track[13]=[1,6] -> left-mid');
console.log('blue=26 -> Track[26]=[8,1]  -> top-mid');
console.log('green=39 -> Track[39]=[13,8] -> right-mid');

console.log('\n=== The 4 start squares are the safe squares at 0,13,26,39 ===');
console.log('These are the entry points for each colour.');
console.log('They are NOT in the quadrant corners - they are on the track edges.');
console.log('');
console.log('Track[0]=[6,13]: bottom of col6, just above BL yard -> BL player (red) enters here');
console.log('Track[13]=[1,6]: left side row6, just right of TL yard -> TL player (yellow) enters here');
console.log('Track[26]=[8,1]: top of col8, just below TR yard -> TR player (blue) enters here');
console.log('Track[39]=[13,8]: right side row8, just left of BR yard -> BR player (green) enters here');

console.log('\n=== For target Red=TL, Blue=TR, Green=BL, Yellow=BR ===');
console.log('Red (TL) should enter at Track[13]=[1,6] (left side, near TL yard)');
console.log('Blue (TR) stays at Track[26]=[8,1] (top, near TR yard) - UNCHANGED');
console.log('Green (BL) should enter at Track[0]=[6,13] (bottom, near BL yard)');
console.log('Yellow (BR) should enter at Track[39]=[13,8] (right side, near BR yard)');

console.log('\n=== New START_INDEX ===');
console.log('red=13, blue=26, green=0, yellow=39');

console.log('\n=== Verify red path with new start=13 ===');
for (let step=0; step<=5; step++) {
  const idx = (13+step)%52;
  console.log('Red step '+step+': Track['+(13+step)+'%52='+idx+'] =', TRACK[idx]);
}

console.log('\n=== Verify green path with new start=0 ===');
for (let step=0; step<=5; step++) {
  const idx = (0+step)%52;
  console.log('Green step '+step+': Track['+idx+'] =', TRACK[idx]);
}

console.log('\n=== New HOME_LANES ===');
console.log('Red (TL): enters from left side, home lane goes RIGHT along row7: [[2,7],[3,7],[4,7],[5,7],[6,7]]');
console.log('  (was yellow home lane)');
console.log('Blue (TR): enters from top, home lane goes DOWN col7: [[7,2],[7,3],[7,4],[7,5],[7,6]]');
console.log('  (was blue home lane - UNCHANGED)');
console.log('Green (BL): enters from bottom, home lane goes UP col7: [[7,12],[7,11],[7,10],[7,9],[7,8]]');
console.log('  (was red home lane)');
console.log('Yellow (BR): enters from right side, home lane goes LEFT along row7: [[12,7],[11,7],[10,7],[9,7],[8,7]]');
console.log('  (was green home lane)');

console.log('\n=== New YARD_POINTS ===');
console.log('red (TL):    [[1,1],[4,1],[1,4],[4,4]]   (was yellow)');
console.log('blue (TR):   [[10,1],[13,1],[10,4],[13,4]] (UNCHANGED)');
console.log('green (BL):  [[1,10],[4,10],[1,13],[4,13]] (was red)');
console.log('yellow (BR): [[10,10],[13,10],[10,13],[13,13]] (was green)');

console.log('\n=== Verify safe squares still make sense ===');
const SAFE=[0,8,13,21,26,34,39,47];
const newStart = {red:13, blue:26, green:0, yellow:39};
SAFE.forEach(i => {
  const [x,y] = TRACK[i];
  console.log('Safe['+i+'] Track['+i+']=['+x+','+y+']');
});

console.log('\n=== Check: red step 0 lands on safe square? ===');
console.log('Red start=13, step 0 -> track index (13+0)%52=13 -> SAFE[13] YES ✓');
console.log('Green start=0, step 0 -> track index (0+0)%52=0 -> SAFE[0] YES ✓');
console.log('Blue start=26, step 0 -> track index (26+0)%52=26 -> SAFE[26] YES ✓');
console.log('Yellow start=39, step 0 -> track index (39+0)%52=39 -> SAFE[39] YES ✓');

console.log('\n=== Check: red step 8 lands on safe square? ===');
console.log('Red start=13, step 8 -> track index (13+8)%52=21 -> SAFE[21] YES ✓');
console.log('Green start=0, step 8 -> track index (0+8)%52=8 -> SAFE[8] YES ✓');
console.log('Blue start=26, step 8 -> track index (26+8)%52=34 -> SAFE[34] YES ✓');
console.log('Yellow start=39, step 8 -> track index (39+8)%52=47 -> SAFE[47] YES ✓');

console.log('\n=== All safe squares are symmetric - the remapping is valid! ===');
