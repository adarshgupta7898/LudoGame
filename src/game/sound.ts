import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { SoundPlaybackController } from './sound-playback.ts';

// Asset requires must be static (no computed paths).
const SOURCES = {
  dice: require('../../assets/sounds/Dice_Throwing.mp3') as number,
  move: require('../../assets/sounds/Moving_Sound.mp3') as number,
  select: require('../../assets/sounds/Token_Select.wav') as number,
  capture: require('../../assets/sounds/Capture_Coin.mp3') as number,
  win: require('../../assets/sounds/Winning_Sound.wav') as number,
  lose: require('../../assets/sounds/Losing_Sound.wav') as number,
} as const;

export type SoundName = keyof typeof SOURCES;

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let subscriptions: Partial<Record<SoundName, () => void>> = {};
let loaded = false;
let loadGeneration = 0;
let audioModeReady = false;
let audioModePendingGeneration: number | null = null;

function reportAudioError(action: string, name: SoundName | 'mode', error: unknown): void {
  if (__DEV__) console.warn(`[sound] Unable to ${action} ${name}:`, error);
}

function reportAudioEvent(event: string, name: SoundName | 'mode' | 'settings', detail?: unknown): void {
  if (__DEV__) console.info(`[sound] ${event}: ${name}`, detail ?? '');
}

const playback = new SoundPlaybackController<SoundName>(
  reportAudioError,
  (event, name, queuedCount) => reportAudioEvent(event, name, { queuedCount }),
);

function configureAudioMode(generation: number): void {
  if (audioModeReady || audioModePendingGeneration === generation) return;
  audioModePendingGeneration = generation;
  void setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'mixWithOthers',
  }).then(() => {
    if (!loaded || generation !== loadGeneration) return;
    audioModeReady = true;
    playback.setReady(true);
    reportAudioEvent('audio mode configured', 'mode');
  }).catch((error: unknown) => {
    if (!loaded || generation !== loadGeneration) return;
    audioModeReady = false;
    playback.setReady(false);
    reportAudioError('configure', 'mode', error);
  }).finally(() => {
    if (audioModePendingGeneration === generation) audioModePendingGeneration = null;
  });
}

/** Call once on mount. Safe to call multiple times (idempotent). */
export function loadSounds(): void {
  if (!loaded) {
    loaded = true;
    loadGeneration += 1;
  }
  const generation = loadGeneration;

  for (const key of Object.keys(SOURCES) as SoundName[]) {
    if (players[key]) continue;
    try {
      const player = createAudioPlayer(SOURCES[key]);
      players[key] = player;
      playback.registerPlayer(key, player);
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        playback.handleStatus(key, player, status);
      });
      subscriptions[key] = () => subscription.remove();
      reportAudioEvent('player created', key);
    } catch (error) {
      reportAudioError('load', key, error);
    }
  }

  configureAudioMode(generation);
}

/** Keep in-flight and queued playback consistent with the persisted preference. */
export function setSoundEnabled(enabled: boolean): void {
  reportAudioEvent(enabled ? 'sound enabled' : 'sound disabled', 'settings');
  playback.setEnabled(enabled);
}

/** Call on unmount to free native resources. */
export function unloadSounds(): void {
  if (!loaded) return;
  loaded = false;
  loadGeneration += 1;
  audioModeReady = false;
  audioModePendingGeneration = null;
  playback.reset();
  for (const key of Object.keys(subscriptions) as SoundName[]) {
    try {
      subscriptions[key]?.();
    } catch (error) {
      reportAudioError('remove listener for', key, error);
    }
  }
  subscriptions = {};
  for (const key of Object.keys(players) as SoundName[]) {
    try {
      players[key]?.remove();
      reportAudioEvent('player released', key);
    } catch (error) {
      reportAudioError('release', key, error);
    }
  }
  players = {};
}

/**
 * Play a named sound effect.
 * - Respects the persisted sound preference.
 * - Waits for audio mode and the player source to be ready.
 * - Queues same-effect retriggers so one player never overlaps itself.
 */
export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  if (!loaded || !players[name]) loadSounds();
  if (!playback.hasPlayer(name)) {
    reportAudioError('play; player unavailable for', name, 'Player was not created');
    return;
  }
  if (!audioModeReady) configureAudioMode(loadGeneration);
  reportAudioEvent('play requested', name);
  playback.play(name, enabled);
}
