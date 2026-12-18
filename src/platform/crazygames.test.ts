import { describe, expect, it, vi } from "vitest";
import { createCrazyGamesPlatform, type CrazySdk } from "./crazygames";

function sdk() {
  let callbacks: Parameters<CrazySdk["ad"]["requestAd"]>[1] | undefined;
  const instance = {
    environment: "local",
    init: vi.fn(async () => {}),
    game: {
      settings: { muteAudio: true },
      addSettingsChangeListener: vi.fn(),
      removeSettingsChangeListener: vi.fn(),
      gameplayStart: vi.fn(),
      gameplayStop: vi.fn(),
    },
    ad: { requestAd: vi.fn((_type, value) => { callbacks = value; }) },
    data: {} as Storage,
  } satisfies CrazySdk;
  return { instance, callbacks: () => callbacks };
}

describe("CrazyGames adapter", () => {
  it("initializes once and forwards lifecycle and mute setting", async () => {
    const mock = sdk();
    const platform = createCrazyGamesPlatform(async () => mock.instance);
    expect(await platform.initialize()).toBe("crazygames");
    await platform.initialize();
    expect(mock.instance.init).toHaveBeenCalledTimes(1);
    const mute = vi.fn();
    platform.onMuteAudioChanged(mute);
    expect(mute).toHaveBeenCalledWith(true);
    platform.gameplayStart();
    platform.gameplayStop();
    expect(mock.instance.game.gameplayStart).toHaveBeenCalledTimes(1);
    expect(mock.instance.game.gameplayStop).toHaveBeenCalledTimes(1);
    expect(platform.storage).toBe(mock.instance.data);
  });

  it("keeps basic launch ad free", async () => {
    const mock = sdk();
    const platform = createCrazyGamesPlatform(async () => mock.instance, false);
    await platform.initialize();
    await platform.requestMidgameAd(vi.fn());
    expect(mock.instance.ad.requestAd).not.toHaveBeenCalled();
  });

  it("restores audio after finished and unfilled full-launch ads", async () => {
    const mock = sdk();
    const platform = createCrazyGamesPlatform(async () => mock.instance, true);
    await platform.initialize();
    const playing = vi.fn();
    const first = platform.requestMidgameAd(playing);
    mock.callbacks()?.adStarted();
    mock.callbacks()?.adFinished();
    await first;
    expect(playing.mock.calls).toEqual([[true], [false]]);
    playing.mockClear();
    const second = platform.requestMidgameAd(playing);
    mock.callbacks()?.adError({ code: "unfilled" });
    await second;
    expect(playing).not.toHaveBeenCalled();
  });

  it("allows local play when SDK loading fails", async () => {
    const platform = createCrazyGamesPlatform(async () => { throw new Error("blocked"); });
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await platform.initialize()).toBe("error");
    platform.gameplayStart();
    await platform.requestMidgameAd(vi.fn());
    warning.mockRestore();
  });
});
