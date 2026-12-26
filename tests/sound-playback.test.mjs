import assert from 'node:assert/strict';
import test from 'node:test';

import { SoundPlaybackController } from '../src/game/sound-playback.ts';

class FakePlayer {
  isLoaded = true;
  playing = false;
  playCount = 0;
  pauseCount = 0;
  seekCount = 0;

  async seekTo() {
    this.seekCount += 1;
    this.isLoaded = true;
  }

  play() {
    this.playCount += 1;
    this.playing = true;
  }

  pause() {
    this.pauseCount += 1;
    this.playing = false;
  }
}

function createController() {
  const errors = [];
  const controller = new SoundPlaybackController((action, name, error) => {
    errors.push({ action, name, error });
  });
  return { controller, errors };
}

const finishStatus = { isLoaded: true, playing: false, didJustFinish: true };

test('replays five queued requests for the same effect sequentially', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  for (let index = 0; index < 5; index += 1) controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 1);

  for (const expectedPlayCount of [2, 3, 4, 5]) {
    player.playing = false;
    player.isLoaded = false;
    controller.handleStatus('dice', player, finishStatus);
    await new Promise(setImmediate);
    assert.equal(player.playCount, expectedPlayCount);
  }
});

test('replays two consecutive requests for the same effect', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  controller.play('dice', true);
  player.playing = false;
  controller.handleStatus('dice', player, finishStatus);
  await new Promise(setImmediate);

  assert.equal(player.playCount, 2);
  assert.equal(player.seekCount, 2);
});

test('restarts a completed Android player for a later request', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  player.playing = false;
  player.isLoaded = false;
  controller.handleStatus('dice', player, finishStatus);

  controller.play('dice', true);
  await new Promise(setImmediate);

  assert.equal(player.playCount, 2);
  assert.equal(player.seekCount, 2);
});

test('a stopped player does not leave its effect permanently locked', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('move', player);
  controller.setReady(true);

  controller.play('move', true);
  await new Promise(setImmediate);
  player.playing = false;
  controller.play('move', true);
  await new Promise(setImmediate);

  assert.equal(player.playCount, 2);
});

test('plays after a seek temporarily reports the player as buffering', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  player.playing = false;
  controller.handleStatus('dice', player, finishStatus);
  player.seekTo = async () => {
    player.seekCount += 1;
    player.isLoaded = false;
  };

  controller.play('dice', true);
  await new Promise(setImmediate);

  assert.equal(player.playCount, 2);
  assert.equal(player.seekCount, 2);
});

test('independent effects can start without a global playback lock', async () => {
  const { controller } = createController();
  const dice = new FakePlayer();
  const move = new FakePlayer();
  controller.registerPlayer('dice', dice);
  controller.registerPlayer('move', move);
  controller.setReady(true);

  controller.play('dice', true);
  controller.play('move', true);
  await new Promise(setImmediate);

  assert.equal(dice.playCount, 1);
  assert.equal(move.playCount, 1);
});

test('different effects play consecutively and each restarts after completion', async () => {
  const { controller } = createController();
  const dice = new FakePlayer();
  const move = new FakePlayer();
  controller.registerPlayer('dice', dice);
  controller.registerPlayer('move', move);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  dice.playing = false;
  controller.handleStatus('dice', dice, finishStatus);
  controller.play('move', true);
  await new Promise(setImmediate);

  assert.equal(dice.playCount, 1);
  assert.equal(move.playCount, 1);
});

test('a loaded false-playing status does not restart an active queued effect', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  controller.play('dice', true);
  player.playing = false;
  controller.handleStatus('dice', player, { isLoaded: true, playing: false, didJustFinish: false });
  await new Promise(setImmediate);

  assert.equal(player.playCount, 1);
  assert.equal(player.seekCount, 1);

  controller.handleStatus('dice', player, finishStatus);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 2);
  assert.equal(player.seekCount, 2);
});

test('disabling sound pauses playback and cancels queued requests', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  controller.play('dice', true);
  controller.setEnabled(false);
  controller.handleStatus('dice', player, finishStatus);
  await new Promise(setImmediate);
  assert.equal(player.pauseCount, 1);
  assert.equal(player.playCount, 1);

  controller.play('dice', true);
  controller.setEnabled(true);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 2);
});

test('disabling sound during an asynchronous seek cancels the pending start', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  let finishSeek;
  player.seekTo = () => new Promise((resolve) => { finishSeek = resolve; });
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  controller.setEnabled(false);
  finishSeek();
  await new Promise(setImmediate);

  assert.equal(player.playCount, 0);
});

test('stale status updates from released players are ignored', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.reset();

  controller.handleStatus('dice', player, finishStatus);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 0);
});

test('a new player can be registered after cleanup and play normally', async () => {
  const { controller } = createController();
  const firstPlayer = new FakePlayer();
  controller.registerPlayer('dice', firstPlayer);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  controller.reset();

  const replacement = new FakePlayer();
  controller.registerPlayer('dice', replacement);
  controller.setReady(true);
  controller.play('dice', true);
  await new Promise(setImmediate);

  assert.equal(firstPlayer.playCount, 1);
  assert.equal(replacement.playCount, 1);
});

test('a synchronous seek failure is reported and a later request recovers', async () => {
  const { controller, errors } = createController();
  const player = new FakePlayer();
  player.seekTo = () => {
    throw new Error('released player');
  };
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].action, 'seek');

  player.seekTo = FakePlayer.prototype.seekTo.bind(player);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 1);
});

test('an asynchronous seek failure does not prevent later playback', async () => {
  const { controller, errors } = createController();
  const player = new FakePlayer();
  player.seekTo = async () => {
    player.seekCount += 1;
    throw new Error('temporary native seek failure');
  };
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].action, 'seek');

  player.seekTo = FakePlayer.prototype.seekTo.bind(player);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 1);
});

test('a playback status error is reported and a later request recovers', async () => {
  const { controller, errors } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  player.playing = false;
  controller.handleStatus('dice', player, { isLoaded: true, playing: false, didJustFinish: false, error: 'decoder failed' });
  assert.equal(errors.length, 1);

  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 2);
});

test('does not play when disabled, then plays after re-enabling', async () => {
  const { controller } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.setEnabled(false);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 0);

  controller.setEnabled(true);
  controller.play('dice', true);
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 1);
});

test('a play failure on a finished unloaded Android player still allows recovery', async () => {
  const { controller, errors } = createController();
  const player = new FakePlayer();
  controller.registerPlayer('dice', player);
  controller.setReady(true);

  controller.play('dice', true);
  await new Promise(setImmediate);
  player.playing = false;
  player.isLoaded = false;
  controller.handleStatus('dice', player, { isLoaded: false, playing: false, didJustFinish: true });

  player.seekTo = async () => {
    player.seekCount += 1;
    player.isLoaded = false;
  };
  const originalPlay = FakePlayer.prototype.play.bind(player);
  player.play = () => {
    throw new Error('temporary native play failure');
  };

  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].action, 'play');

  player.play = originalPlay;
  controller.play('dice', true);
  await new Promise(setImmediate);
  assert.equal(player.playCount, 2);
  assert.equal(player.seekCount, 3);
});

test('reports queued, play command issued, and completed events in order', async () => {
  const events = [];
  const controller = new SoundPlaybackController(
    () => {},
    (event, name, queuedCount) => events.push({ event, name, queuedCount }),
  );
  const player = new FakePlayer();
  controller.registerPlayer('capture', player);
  controller.setReady(true);

  controller.play('capture', true);
  await new Promise(setImmediate);
  player.playing = false;
  controller.handleStatus('capture', player, finishStatus);

  assert.deepEqual(events, [
    { event: 'queued', name: 'capture', queuedCount: 1 },
    { event: 'play command issued', name: 'capture', queuedCount: 0 },
    { event: 'completed', name: 'capture', queuedCount: 0 },
  ]);
});
