import { guest } from "./guest";
import type { GamePlatform } from "./types";
import type { PlatformStatus } from "./wavedash";

const SDK_URL = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
const INIT_TIMEOUT_MS = 12000;

export interface CrazySdk {
  environment: string;
  init(): Promise<void>;
  game: {
    settings: { muteAudio?: boolean };
    addSettingsChangeListener(listener: (settings: { muteAudio?: boolean }) => void): void;
    removeSettingsChangeListener(listener: (settings: { muteAudio?: boolean }) => void): void;
    gameplayStart(): void;
    gameplayStop(): void;
  };
  ad: {
    requestAd(type: "midgame", callbacks: {
      adStarted(): void;
      adFinished(): void;
      adError(error: unknown): void;
    }): void;
  };
  data: Storage;
}

declare global {
  interface Window { CrazyGames?: { SDK: CrazySdk } }
}

export function createCrazyGamesPlatform(
  loadSdk = loadOfficialSdk,
  fullLaunch = import.meta.env.VITE_CRAZYGAMES_LAUNCH === "full",
): GamePlatform {
  let sdk: CrazySdk | null = null;
  let status: PlatformStatus = "pending";
  let starting: Promise<PlatformStatus> | undefined;

  async function start(): Promise<PlatformStatus> {
    try {
      const loaded = await withTimeout(loadSdk(), "SDK load timed out");
      await withTimeout(loaded.init(), "SDK init timed out");
      if (loaded.environment === "disabled") throw new Error("SDK disabled on this origin");
      sdk = loaded;
      status = "crazygames";
    } catch (error) {
      console.warn("CrazyGames SDK unavailable; local play continues", error);
      status = "error";
    }
    return status;
  }

  function safeEvent(method: "gameplayStart" | "gameplayStop"): void {
    try { sdk?.game[method](); } catch (error) { console.warn(`CrazyGames ${method} failed`, error); }
  }

  return {
    ...guest,
    get status() { return status; },
    get storage() { return sdk?.data; },
    initialize() { starting ??= start(); return starting; },
    gameplayStart() { safeEvent("gameplayStart"); },
    gameplayStop() { safeEvent("gameplayStop"); },
    onMuteAudioChanged(listener) {
      if (!sdk) return () => {};
      const game = sdk.game;
      const handler = (settings: { muteAudio?: boolean }) => listener(Boolean(settings.muteAudio));
      listener(Boolean(game.settings.muteAudio));
      try { game.addSettingsChangeListener(handler); } catch { return () => {}; }
      return () => { try { game.removeSettingsChangeListener(handler); } catch { /* SDK gone */ } };
    },
    requestMidgameAd(onAdPlaying) {
      if (!sdk || !fullLaunch) return Promise.resolve();
      const activeSdk = sdk;
      return new Promise<void>((resolve) => {
        let finished = false;
        let playing = false;
        const done = () => {
          if (finished) return;
          finished = true;
          if (playing) onAdPlaying(false);
          resolve();
        };
        // A failed SDK callback must not hold the game indefinitely.
        const timer = setTimeout(done, 30000);
        const finish = () => { clearTimeout(timer); done(); };
        try {
          activeSdk.ad.requestAd("midgame", {
            adStarted: () => { if (!finished) { playing = true; onAdPlaying(true); } },
            adFinished: finish,
            adError: finish,
          });
        } catch (error) { console.warn("CrazyGames ad unavailable", error); finish(); }
      });
    },
  };
}

function withTimeout<T>(promise: Promise<T>, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), INIT_TIMEOUT_MS);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

function loadOfficialSdk(): Promise<CrazySdk> {
  if (window.CrazyGames?.SDK) return Promise.resolve(window.CrazyGames.SDK);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => window.CrazyGames?.SDK ? resolve(window.CrazyGames.SDK) : reject(new Error("SDK global missing"));
    script.onerror = () => reject(new Error("SDK script failed to load"));
    document.head.appendChild(script);
  });
}

export const platform = createCrazyGamesPlatform();
