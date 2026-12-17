import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const targets = ["standalone", "wavedash", "itch", "crazygames"];
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

for (const target of targets) {
  const root = join("dist", target);
  const output = files(root);
  const bytes = output.reduce((total, path) => total + statSync(path).size, 0);
  if (!output.includes(join(root, "index.html"))) throw new Error(`${target}: index.html missing`);
  if (target === "crazygames") {
    if (output.length > 1500 || bytes > 50_000_000) throw new Error("CrazyGames size/count limit exceeded");
    if (output.some((path) => path.endsWith("background.mp3"))) throw new Error("Unverified music in CrazyGames build");
    const code = output.filter((path) => path.endsWith(".js"))
      .map((path) => readFileSync(path, "utf8")).join("\n");
    if (!code.includes("crazygames-sdk-v3.js")) throw new Error("CrazyGames SDK missing");
    if (/wvdsh|sdk-js|api\.wavedash|window\.Wavedash/i.test(code)) {
      throw new Error("Wavedash code in CrazyGames build");
    }
  }
  console.log(`${target}: ${output.length} files, ${(bytes / 1_000_000).toFixed(2)} MB`);
}

for (const [name, width, height] of [
  ["square", 800, 800], ["portrait", 800, 1200], ["landscape", 1920, 1080],
]) {
  const png = readFileSync(`release/crazygames/cover-${name}.png`);
  if (png.subarray(1, 4).toString() !== "PNG" ||
      png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
    throw new Error(`Invalid ${name} cover`);
  }
}
console.log("CrazyGames cover dimensions: valid");

for (const [name, width, height] of [
  ["landscape", 1920, 1080], ["portrait", 1080, 1620],
]) {
  const path = `release/crazygames/preview-${name}.mp4`;
  if (statSync(path).size > 50_000_000) throw new Error(`${name} video exceeds 50 MB`);
  const probe = JSON.parse(execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "stream=codec_type,width,height",
    "-show_entries", "format=duration", "-of", "json", path,
  ], { encoding: "utf8" }));
  const video = probe.streams.find((stream) => stream.codec_type === "video");
  const duration = Number(probe.format.duration);
  if (video?.width !== width || video?.height !== height ||
      probe.streams.some((stream) => stream.codec_type === "audio") ||
      duration < 15 || duration > 20) {
    throw new Error(`Invalid ${name} preview video`);
  }
}
console.log("CrazyGames preview videos: dimensions, length, silence and size valid");
