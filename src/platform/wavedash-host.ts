import { wavedash } from "./wavedash";
import type { GamePlatform } from "./types";

export const platform: GamePlatform = {
  ...wavedash,
  get status() { return wavedash.status; },
  get hostFullscreenAvailable() { return wavedash.hostFullscreenAvailable; },
  gameplayStart: () => {},
  gameplayStop: () => {},
  requestMidgameAd: async () => {},
  onMuteAudioChanged: () => () => {},
};
