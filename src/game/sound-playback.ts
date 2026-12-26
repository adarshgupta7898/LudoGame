export interface SoundPlaybackPlayer {
  readonly isLoaded: boolean;
  readonly playing: boolean;
  seekTo(seconds: number): Promise<void>;
  play(): void;
  pause(): void;
}

export interface SoundPlaybackStatus {
  isLoaded: boolean;
  playing: boolean;
  didJustFinish: boolean;
  error?: string | null;
}

export type SoundPlaybackEvent = 'queued' | 'play command issued' | 'completed';

export class SoundPlaybackController<SoundName extends string> {
  private readonly players = new Map<SoundName, SoundPlaybackPlayer>();
  private readonly queued = new Map<SoundName, number>();
  private readonly active = new Set<SoundName>();
  private readonly finished = new Set<SoundName>();
  private readonly pending = new Map<SoundName, number>();
  private nextRequestId = 0;
  private ready = false;
  private enabled = true;
  private readonly reportError: (action: string, name: SoundName, error: unknown) => void;
  private readonly reportEvent: (event: SoundPlaybackEvent, name: SoundName, queuedCount: number) => void;

  constructor(
    reportError: (action: string, name: SoundName, error: unknown) => void,
    reportEvent: (event: SoundPlaybackEvent, name: SoundName, queuedCount: number) => void = () => {},
  ) {
    this.reportError = reportError;
    this.reportEvent = reportEvent;
  }

  registerPlayer(name: SoundName, player: SoundPlaybackPlayer): void {
    this.players.set(name, player);
    this.finished.delete(name);
    this.start(name, player);
  }

  hasPlayer(name: SoundName): boolean {
    return this.players.has(name);
  }

  setReady(ready: boolean): void {
    this.ready = ready;
    if (!ready) return;
    for (const [name, player] of this.players) this.start(name, player);
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (enabled) return;

    this.queued.clear();
    this.active.clear();
    this.pending.clear();
    for (const [name, player] of this.players) {
      try {
        player.pause();
      } catch (error) {
        this.reportError('pause', name, error);
      }
    }
  }

  play(name: SoundName, allowed: boolean): void {
    if (!allowed || !this.enabled) return;
    const player = this.players.get(name);
    if (!player) return;

    const queuedCount = (this.queued.get(name) ?? 0) + 1;
    this.queued.set(name, queuedCount);
    this.reportEvent('queued', name, queuedCount);
    this.start(name, player);
  }

  handleStatus(name: SoundName, player: SoundPlaybackPlayer, status: SoundPlaybackStatus): void {
    if (this.players.get(name) !== player) return;
    if (status.error) {
      this.queued.delete(name);
      this.active.delete(name);
      this.finished.delete(name);
      this.pending.delete(name);
      this.reportError('play', name, status.error);
      return;
    }

    if (status.didJustFinish) {
      this.active.delete(name);
      this.finished.add(name);
      this.reportEvent('completed', name, this.queued.get(name) ?? 0);
      this.start(name, player);
      return;
    }

    if (status.playing) {
      this.finished.delete(name);
      this.active.add(name);
      return;
    }

    // A loaded-but-stopped status is not proof that playback finished. Keep an
    // active request locked until the explicit completion event arrives.
    if (!this.active.has(name) && status.isLoaded) this.start(name, player);
  }

  reset(): void {
    this.ready = false;
    this.queued.clear();
    this.active.clear();
    this.finished.clear();
    this.pending.clear();
    this.players.clear();
  }

  private start(name: SoundName, player: SoundPlaybackPlayer): void {
    if (
      !this.ready ||
      !this.enabled ||
      (!player.isLoaded && !this.finished.has(name)) ||
      this.players.get(name) !== player ||
      this.pending.has(name)
    ) {
      return;
    }

    if (this.active.has(name)) {
      if (player.playing) return;
      this.active.delete(name);
    }
    if (player.playing) {
      this.active.add(name);
      return;
    }

    const queuedCount = this.queued.get(name) ?? 0;
    if (queuedCount === 0) return;
    if (queuedCount === 1) this.queued.delete(name);
    else this.queued.set(name, queuedCount - 1);

    const requestId = ++this.nextRequestId;
    this.pending.set(name, requestId);
    this.active.add(name);
    let seek: Promise<void>;
    try {
      seek = player.seekTo(0);
    } catch (error) {
      this.pending.delete(name);
      this.active.delete(name);
      this.queued.delete(name);
      this.reportError('seek', name, error);
      return;
    }

    void seek.then(() => {
      if (this.pending.get(name) !== requestId) return;
      if (!this.ready || !this.enabled || this.players.get(name) !== player) {
        this.pending.delete(name);
        this.active.delete(name);
        return;
      }

      this.pending.delete(name);
      try {
        // A native seek may briefly report the player as unloaded while buffering.
        // Expo Audio queues play intent during that transition.
        player.play();
        this.finished.delete(name);
        this.reportEvent('play command issued', name, this.queued.get(name) ?? 0);
      } catch (error) {
        this.active.delete(name);
        this.queued.delete(name);
        this.reportError('play', name, error);
      }
    }).catch((error: unknown) => {
      if (this.pending.get(name) !== requestId) return;
      this.pending.delete(name);
      this.active.delete(name);
      this.queued.delete(name);
      this.reportError('seek', name, error);
    });
  }
}
