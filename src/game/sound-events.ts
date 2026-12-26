export const SOUND_FOR_GAME_EVENT = {
  diceRoll: 'dice',
  tokenSelected: 'select',
  tokenMoved: 'move',
  tokenCaptured: 'capture',
  victory: 'win',
  defeat: 'lose',
} as const;

export type GameSoundEvent = keyof typeof SOUND_FOR_GAME_EVENT;
export type GameSoundName = (typeof SOUND_FOR_GAME_EVENT)[GameSoundEvent];

export function soundForGameEvent(event: GameSoundEvent): GameSoundName {
  return SOUND_FOR_GAME_EVENT[event];
}
