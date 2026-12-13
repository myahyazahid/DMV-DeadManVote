import { readFileSync, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { voiceFile } from "../src/audio/voiceFile.ts";
import { porchLine } from "../src/world/routine.ts";
import { CUTSCENES, fill } from "../src/cutscene/scripts.ts";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const bank = JSON.parse(readFileSync("scripts/english.json", "utf8"));
const dir = "public/audio/en";
const missing = [];
const files = new Set();
for (const [who, { lines }] of Object.entries(bank)) {
  for (const text of lines) {
    const file = dir + "/" + voiceFile(who, text);
    if (files.has(file)) throw Error("Duplicate clip " + file);
    files.add(file);
    if (!existsSync(file) || statSync(file).size < 1000) missing.push({ who, text, file });
  }
}

function check(who, text) {
  if (!bank[who]?.lines.includes(text)) throw Error("Missing script for " + who + " / " + text);
}
for (const who of ["penny", "pete"]) {
  for (let second = 0; second < 24; second++) {
    const text = porchLine(who, second);
    if (text) check(who, text);
  }
}
for (const { shots } of Object.values(CUTSCENES)) {
  for (const { line } of shots) {
    if (!line || ["{result}", "{verdict}"].includes(line.text)) continue;
    const who = line.who ?? "narrator";
    if (!line.text.includes("{")) check(who, line.text);
    else for (let maize = 0; maize <= 21; maize++) {
      if (line.text.startsWith("{maize}") && maize < 11) continue;
      if (line.text.startsWith("{fatwell}") && maize > 10) continue;
      check(who, fill(line.text, { maize: String(maize), fatwell: String(21 - maize) }));
    }
  }
}
console.log(files.size - missing.length, "of", files.size, "clips ready for", Object.keys(bank).length, "speakers");
if (!missing.length) process.exit(0);
if (!process.argv.includes("--render")) {
  console.error(missing.slice(0, 5));
  process.exit(1);
}

// Generation is offline. Keep the model and renderer dependencies out of the game bundle.
const studio = new URL("../node_modules/.studio/", import.meta.url);
const { createRequire } = await import("node:module");
const requireStudio = createRequire(new URL("package.json", studio));
const { KokoroTTS } = requireStudio("kokoro-js");
const { StyleTextToSpeech2Model, AutoTokenizer } = requireStudio("@huggingface/transformers");
const model = fileURLToPath(new URL("model/", studio));
const tts = new KokoroTTS(
  await StyleTextToSpeech2Model.from_pretrained(model, { dtype: "q8", session_options: { intraOpNumThreads: 2 } }),
  await AutoTokenizer.from_pretrained(model),
);
mkdirSync(dir, { recursive: true });

function delivery(text) {
  // Speed, pitch and gain relative to the character's baseline.
  if (/Psst|Shhh|Keep it down|Shh\.|secret|whisper|in the dark/i.test(text)) return [.87, .96, -4];
  if (/Me\?|d-did|my papers|I was singing|One moment|I demand|Out of the way/.test(text)) return [1.14, 1.055, 1];
  if (/dead|burned|fire instead|my daughter|Twelve years|his hand|gone|slipped away|vanished|remember how|lost|debt|Nobody can|Democracy/.test(text)) return [.91, .965, -2];
  if (text.includes("!")) return [1.06, 1.045, 1];
  if (text.includes("?")) return [.99, 1.025, 0];
  return [1, 1, 0];
}
for (const { who, text, file } of missing) {
  if (process.env.VOICE_ROLE && process.env.VOICE_ROLE !== who) continue;
  const { voice, pace, pitch } = bank[who];
  const [tempo, tone, gain] = delivery(text);
  const spoken = text.replaceAll("GOLD", "gold").replaceAll("Dr.", "Doctor")
    .replaceAll("99.7", "ninety nine point seven").replaceAll("NERVOUS", "nervous")
    .replace("Psst. Detective.", "Psst... Detective...").replace("Me? I was...", "Me? ... I was...")
    .replace("Very, very quietly.", "Very... very quietly.");
  const audio = await tts.generate(spoken, { voice, speed: pace * tempo });
  const filter = [
    "asetrate=" + Math.round(24000 * pitch * tone), "aresample=24000",
    "atempo=" + 1 / (pitch * tone), "loudnorm=I=" + (-17 + gain) + ":TP=-2:LRA=9",
  ].join(",");
  const tmp = file + ".partial.mp3";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "f32le", "-ar", "24000", "-ac", "1",
    "-i", "pipe:0", "-af", filter, "-ar", "24000", "-b:a", "64k", tmp],
    { input: Buffer.from(audio.audio.buffer) });
  renameSync(tmp, file);
  console.log(file);
}
