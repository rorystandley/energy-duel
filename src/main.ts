import * as Phaser from "phaser";

import { GameScene } from "./GameScene";
import { platform } from "@platform";
import "./style.css";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#050814",
  scene: [GameScene],
  scale: {
    // The scene lays itself out for the real viewport size (desktop composition,
    // portrait phone or landscape phone), so the canvas tracks its container 1:1.
    mode: Phaser.Scale.RESIZE,
    width: "100%",
    height: "100%",
  },
};

// CrazyGames preloads account data during init. Create the scene only after that
// finishes so its first save read uses the platform Data module.
void platform.initialize().then(() => {
  const game = new Phaser.Game(config);
  if (import.meta.env.DEV) {
    (window as unknown as { __energyDuel?: Phaser.Game }).__energyDuel = game;
  }
});
