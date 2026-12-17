import type { GamePlatform } from "./types";

export const guest: GamePlatform = {
  status: "guest",
  initialize: async () => "guest",
  getIdentity: () => ({ signedIn: false, userId: null, username: null }),
  commitProgress: async () => ({ status: "unavailable", reason: "guest" }),
  submitLeaderboardScore: async () => ({ status: "unavailable", reason: "guest" }),
  readCloudFile: async () => ({ status: "unavailable", reason: "guest" }),
  writeCloudFile: async () => ({ status: "unavailable", reason: "guest" }),
  hostFullscreenAvailable: false,
  isHostFullscreen: () => false,
  requestHostFullscreen: async () => ({ status: "unavailable" }),
  onHostFullscreenChanged: () => () => {},
  gameplayStart: () => {},
  gameplayStop: () => {},
  requestMidgameAd: async () => {},
  onMuteAudioChanged: () => () => {},
};
