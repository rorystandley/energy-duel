import { defineConfig } from "vite";
import { rmSync } from "node:fs";

const target = process.env.GAME_PLATFORM || "standalone";
const adapter = target === "wavedash" ? "wavedash-host" : target;
if (!["standalone", "wavedash", "itch", "crazygames"].includes(target)) {
  throw new Error(`Unknown GAME_PLATFORM: ${target}`);
}

export default defineConfig({
  base: "./",
  define: { __GAME_PLATFORM__: JSON.stringify(target) },
  resolve: {
    alias: {
      "@platform": new URL(`./src/platform/${adapter}.ts`, import.meta.url).pathname,
    },
  },
  build: { outDir: `dist/${target}`, emptyOutDir: true },
  plugins: target === "crazygames" ? [{
    name: "exclude-unverified-music",
    writeBundle() { rmSync("dist/crazygames/audio/background.mp3", { force: true }); },
  }] : [],
});
