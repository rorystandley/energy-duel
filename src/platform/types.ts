import type { WavedashAdapter } from "./wavedash";

export interface GamePlatform extends WavedashAdapter {
  readonly storage?: Storage;
  gameplayStart(): void;
  gameplayStop(): void;
  /** Resolves even when an ad is blocked, unfilled, or the SDK fails. */
  requestMidgameAd(onAdPlaying: (playing: boolean) => void): Promise<void>;
  onMuteAudioChanged(listener: (muted: boolean) => void): () => void;
}
