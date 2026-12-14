import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Run after rendering voices. Keep a short lead-in for quiet consonants.
const dir = new URL("../public/audio/en/", import.meta.url);
const offsets = {};
for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith(".mp3")) continue;
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", fileURLToPath(new URL(file, dir)),
    "-t", "0.8", "-ar", "16000", "-ac", "1", "-f", "s16le", "pipe:1"]);
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  const first = samples.findIndex(s => Math.abs(s) >= 100);
  const ms = Math.floor(first / 16) - 55;
  if (ms > 0) offsets[file] = ms;
}
writeFileSync(new URL("../src/audio/voiceOffsets.json", import.meta.url), JSON.stringify(offsets, null, 2) + "\n");
