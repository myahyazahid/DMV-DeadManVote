// Semua suara game. Berkasnya di public/audio (sumber dan lisensi: credits.ts), diputar dengan howler.
// Nada petunjuk dan suara hewan dibuat langsung dari osilator, tanpa berkas.
import { Howl, Howler } from "howler";
import { create } from "zustand";
import { SYLLABLES, type Syllable } from "./syllables";

/** Volume dasar tiap berkas. Musik sudah disamakan kerasnya, jadi angkanya cukup menentukan lapisan. */
const MUSIC = { "music-theme": 0.5, "music-town": 0.4, "music-duel": 0.45, "music-chase": 0.42 };
const AMBIENCE = { "amb-wind": 0.35, "amb-cave": 0.6, "amb-crickets": 0.4, "amb-waves": 0.6 };
const SFX = {
  step1: 0.16, step2: 0.16, step3: 0.22, step4: 0.22, dig: 0.5, key: 0.75, crate: 0.6, coins: 0.7, page: 0.5, stamp: 0.6,
  door: 0.35, jump: 0.35, boom: 0.8, can: 0.6, knock: 0.6, cock: 0.7, click: 0.3, shot: 0.75, tick: 0.5, gull: 0.35, cheer: 0.5, fireworks: 0.5,
};
export type Music = keyof typeof MUSIC;
export type Ambience = keyof typeof AMBIENCE;
export type Sfx = keyof typeof SFX;

const FADE_MS = 900;
const src = (name: string) => [`${import.meta.env.BASE_URL}audio/${name}.mp3`];

// ---------------------------------------------------------------- nyala / mati
const KEY = "shadowisle.sound.v1";
export const useSound = create<{ on: boolean }>(() => ({ on: localStorage.getItem(KEY) !== "off" }));
/** Senyap kalau dimatikan pemain atau tabnya sedang tidak dilihat. */
const applyMute = () => void Howler.mute(!useSound.getState().on || document.hidden);
applyMute();
document.addEventListener("visibilitychange", applyMute);
export function toggleSound() {
  const on = !useSound.getState().on;
  localStorage.setItem(KEY, on ? "on" : "off");
  useSound.setState({ on });
  applyMute();
}

// ---------------------------------------------------------------- lapisan berulang (musik, suasana)
function layer<N extends string>(volumes: Record<N, number>) {
  const howls = new Map<N, Howl>();
  let now: N | null = null;
  let level = 1;
  const set = (name: N | null, rate = 1) => {
    if (name) howls.get(name)?.rate(rate);
    if (name === now) return;
    const old = now && howls.get(now);
    if (old) {
      old.off("fade");
      old.fade(old.volume(), 0, FADE_MS);
      old.once("fade", () => void old.pause());
    }
    now = name;
    if (!name) return;
    let h = howls.get(name);
    if (!h) howls.set(name, (h = new Howl({ src: src(name), loop: true, volume: 0 })));
    h.off("fade");
    h.rate(rate);
    if (!h.playing()) h.play();
    h.fade(h.volume(), volumes[name] * level, FADE_MS);
  };
  /** Kecilkan lapisan ini sementara (mis. saat tokoh bicara). 1 = normal. */
  const duck = (k: number) => {
    level = k;
    const h = now && howls.get(now);
    if (!h || !now) return;
    h.off("fade");
    h.fade(h.volume(), volumes[now] * k, 260);
  };
  return { set, duck };
}
const music = layer<Music>(MUSIC);
export const setMusic = music.set;
export const setAmbience = layer<Ambience>(AMBIENCE).set;

// ---------------------------------------------------------------- efek sekali bunyi
const effects = new Map<Sfx, Howl>();
function effect(name: Sfx): Howl {
  let h = effects.get(name);
  if (!h) effects.set(name, (h = new Howl({ src: src(name), volume: SFX[name] })));
  return h;
}
/** Efek kecil dan suara tokoh dimuat di awal supaya bunyi pertamanya tidak terlambat. */
export const preloadSfx = () => {
  (Object.keys(SFX) as Sfx[]).forEach(effect);
  (Object.keys(SYLLABLES) as Reader[]).forEach((n) => void reader(n).catch(() => undefined));
};
export function sfx(name: Sfx, rate = 1) {
  // sebelum ada klik/tombol, browser menahan suara. Jangan ditumpuk untuk nanti.
  if (Howler.ctx?.state !== "running") return;
  const h = effect(name);
  h.rate(rate, h.play());
}
/** Bunyi yang diulang sampai fungsi kembaliannya dipanggil. */
export function sfxLoop(name: Sfx, rate = 1): () => void {
  const h = effect(name);
  const id = h.play();
  h.loop(true, id);
  h.rate(rate, id);
  return () => void h.stop(id);
}
let foot = 0;
export const footstep = () => sfx((["step1", "step3", "step2", "step4"] as const)[foot++ % 4], 0.92 + Math.random() * 0.16);

// ---------------------------------------------------------------- nada dari osilator
function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = "triangle", slideTo?: number) {
  const ctx = Howler.ctx;
  if (ctx?.state !== "running") return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(Howler.masterGain);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}
/** Petunjuk gali: makin panas makin tinggi. Ketemu = tiga nada naik. */
export function hintTone(hint: number) {
  if (hint < 3) return tone([233, 349, 523][hint], 0, 0.5, 0.22);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.45, 0.2));
}
export const errorTone = () => tone(196, 0, 0.4, 0.18, "sawtooth", 98);

const ready = () => (Howler.ctx?.state === "running" ? Howler.ctx : null);
let noiseBuf: AudioBuffer | undefined;
/** Desis pendek: percikan air, ledakan pasir, huruf S. */
export function noise(at: number, dur: number, gain: number, freq: number, q = 0.8, out?: AudioNode) {
  const ctx = ready();
  if (!ctx) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(amp).connect(out ?? Howler.masterGain);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}
export const splash = () => {
  noise(0, 0.5, 0.35, 900);
  noise(0.06, 0.7, 0.2, 2400);
};
/** Lonceng: beberapa nada tak selaras yang memudar lama. */
export const bell = () => [1, 2, 2.4, 3, 4.2].forEach((k, i) => tone(392 * k, 0, 2.6 - i * 0.4, 0.16 / (i + 1), "sine"));

// ---------------------------------------------------------------- suara tokoh
/**
 * Ocehan tokoh dari suara manusia asli: suku kata dipotong dari pembaca LibriVox (domain publik, bukan AI),
 * lalu dirangkai acak mengikuti lagu kalimat. `from` pembacanya, `rate` kecepatan putar (lebih dari 1 = lebih tinggi dan kecil).
 */
type Reader = keyof typeof SYLLABLES;
const VOICES: Record<string, { from: Reader; rate: number }> = {
  fatwell: { from: "vendetti", rate: 1.04 }, jack: { from: "bobr", rate: 0.9 }, rusty: { from: "wales", rate: 1.04 },
  petugas: { from: "kilmer", rate: 1.1 }, mandor: { from: "melin", rate: 0.92 }, tibbs: { from: "penn", rate: 1.16 },
  maize: { from: "sue", rate: 0.96 }, ada: { from: "michelle", rate: 1.04 }, ruby: { from: "laurie", rate: 1 }, pebble: { from: "like", rate: 1.24 },
  penny: { from: "laura", rate: 1.12 }, annie: { from: "rowdy", rate: 0.94 }, pete: { from: "barkley", rate: 1.06 },
  moss: { from: "wilcox", rate: 0.9 }, button: { from: "mary", rate: 1.5 }, nugget: { from: "kilmer", rate: 1.22 }, barley: { from: "wilcox", rate: 1.02 },
  flint: { from: "melin", rate: 1.14 }, coral: { from: "mary", rate: 1.02 },
  sol: { from: "rowdy", rate: 1.08 }, digby: { from: "barkley", rate: 0.93 }, birch: { from: "wales", rate: 0.92 }, marina: { from: "like", rate: 0.98 },
  brine: { from: "vendetti", rate: 0.92 }, narrator: { from: "penn", rate: 0.96 },
};
const readers = new Map<Reader, Promise<AudioBuffer>>();
function reader(name: Reader) {
  let r = readers.get(name);
  if (!r) {
    // dekode tanpa menunggu klik pertama; kalau gagal, dicoba lagi saat tokoh itu bicara
    r = fetch(src(`voice-${name}`)[0]).then((x) => x.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b));
    r.catch(() => readers.delete(name));
    readers.set(name, r);
  }
  return r;
}
/** Kecepatan teks mengetik (detik per huruf). Suaranya dijadwalkan dengan laju yang sama. */
export const TYPE_S = 0.034;

const VOICE_GAIN = 1.15;
type Cue = { at: number; from: number; dur: number; rate: number };
/** Susun suku kata untuk satu kalimat: nada melandai per anak kalimat, naik di akhir pertanyaan, jeda di tanda baca. */
export function phrase(who: string, text: string): Cue[] {
  const v = VOICES[who] ?? VOICES.narrator;
  const pool: Syllable[] = SYLLABLES[v.from];
  const used: Syllable[] = [];
  const cues: Cue[] = [];
  for (const m of text.matchAll(/[^.,!?;:]*[a-z0-9][^.,!?;:]*[.,!?;:]*/gi)) {
    const start = m.index * TYPE_S;
    const end = start + m[0].length * TYPE_S;
    const asks = /\?/.test(m[0]);
    const lift = /!/.test(m[0]) ? 0.1 : 0;
    let t = Math.max(start, cues.length ? cues[cues.length - 1].at + 0.2 : 0);
    let beat = Math.random() < 0.5 ? 1 : 0;
    do {
      const u = Math.min(1, (t - start) / Math.max(0.2, end - start - 0.2)); // 0 awal, 1 akhir anak kalimat
      const aim = 1.1 + lift - 0.2 * u + (beat % 3 === 0 ? 0.09 : -0.03) + (asks && u > 0.7 ? 0.34 : 0);
      const want = text.slice(Math.floor(t / TYPE_S)).match(/[aeiou]/i)?.[0].toLowerCase();
      let best = pool[0];
      let low = Infinity;
      for (const q of pool) {
        const cost = Math.abs(Math.log(q[2] / aim)) * 5 + (q[3] === want ? 0 : 0.35) + (used.includes(q) ? 2 : 0) + Math.abs(q[1] - (u > 0.8 ? 0.27 : beat % 3 ? 0.19 : 0.23)) * 5 + Math.random() * 0.3;
        if (cost < low) [best, low] = [q, cost];
      }
      used.push(best);
      if (used.length > 14) used.shift();
      const rate = v.rate * Math.min(1.06, Math.max(0.95, aim / best[2]));
      const dur = best[1] / rate;
      cues.push({ at: t, from: best[0], dur: best[1], rate });
      // suku kata dalam satu kata saling menempel, antar kata ada celah kecil
      t += dur - 0.035 + (++beat % 3 === 0 ? 0.035 : 0);
    } while (t < end - 0.16);
  }
  return cues;
}

let speech = 0;
/** Ucapkan satu kalimat, selaras dengan teks yang sedang mengetik. Mengembalikan fungsi untuk berhenti. */
export function speak(who: string, text: string): () => void {
  const ctx = ready();
  if (!ctx) return () => undefined;
  const out = ctx.createGain();
  out.gain.value = VOICE_GAIN;
  out.connect(Howler.masterGain);
  const t0 = ctx.currentTime + 0.03;
  // musik mengalah selama ada yang bicara
  const id = ++speech;
  music.duck(0.4);
  const rest = () => void (id === speech && music.duck(1));
  let stopped = false;
  const cues = phrase(who, text);
  reader((VOICES[who] ?? VOICES.narrator).from).then((buffer) => {
    if (stopped) return;
    let last: AudioBufferSourceNode | undefined;
    for (const c of cues) {
      if (t0 + c.at < ctx.currentTime) continue; // berkasnya baru selesai dimuat: susul dari tengah kalimat
      const n = ctx.createBufferSource();
      n.buffer = buffer;
      n.playbackRate.value = c.rate;
      n.connect(out);
      n.start(t0 + c.at, c.from, c.dur);
      last = n;
    }
    const done = () => {
      out.disconnect();
      rest();
    };
    if (last) last.onended = done;
    else done();
  }, rest);
  return () => {
    stopped = true;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => {
      out.disconnect();
      rest(); // kalau baris berikutnya langsung menyusul, musik tetap pelan
    }, 350);
  };
}

// ---------------------------------------------------------------- suara hewan
/** Satu bunyi dari nada-nada `path` yang disambung halus, diredam di `cutoff` supaya tidak tajam. */
function cry(path: number[], dur: number, gain: number, cutoff: number, { at = 0, wave = "sawtooth" as OscillatorType, shake = 0 } = {}) {
  const ctx = ready();
  if (!ctx || gain < 0.004) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const low = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  osc.type = wave;
  low.frequency.value = cutoff;
  low.Q.value = 3;
  path.forEach((f, i) => (i ? osc.frequency.linearRampToValueAtTime(f, t + (dur * i) / (path.length - 1)) : osc.frequency.setValueAtTime(f, t)));
  if (shake) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = shake;
    depth.gain.value = path[0] * 0.07;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur);
  }
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + Math.min(0.06, dur * 0.25));
  amp.gain.setValueAtTime(gain, t + dur * 0.6);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(low).connect(amp).connect(Howler.masterGain);
  osc.start(t);
  osc.stop(t + dur);
}
/** Panggilan tiap jenis hewan. `v` = keras 0..1 menurut jarak. */
export const CALLS = {
  horse: (v: number) => cry([760, 980, 860, 700, 480, 360], 0.95, 0.2 * v, 1900, { shake: 13 }),
  donkey: (v: number) => [0, 0.5].forEach((at) => (cry([620, 700], 0.2, 0.16 * v, 1500, { at }), cry([300, 240], 0.28, 0.2 * v, 1100, { at: at + 0.21 }))),
  cow: (v: number) => cry([118, 150, 146, 104], 1.25, 0.34 * v, 620),
  sheep: (v: number) => cry([390, 410, 360], 0.65, 0.26 * v, 1500, { shake: 11 }),
  pig: (v: number) => [0, 0.17].forEach((at) => cry([190, 250, 150], 0.13, 0.36 * v, 900, { at, shake: 34 })),
  dog: (v: number) => [0, 0.24].forEach((at) => (cry([420, 520, 260], 0.13, 0.4 * v, 1300, { at }), noise(at, 0.05, 0.1 * v, 1200))),
  cat: (v: number) => cry([540, 820, 760, 500], 0.6, 0.22 * v, 2000, { wave: "triangle" }),
  chicken: (v: number) => [0, 0.16, 0.32].forEach((at, i) => cry(i === 2 ? [640, 980, 700] : [600, 520], i === 2 ? 0.22 : 0.08, 0.2 * v, 2300, { at })),
  duck: (v: number) => [0, 0.2, 0.38].forEach((at) => cry([360, 300, 250], 0.14, 0.28 * v, 1700, { at, shake: 45 })),
  crow: (v: number) => [0, 0.32].forEach((at) => cry([520, 470, 400], 0.24, 0.22 * v, 1900, { at, shake: 55 })),
  bird: (v: number) => [0, 0.11, 0.25].forEach((at, i) => cry([2600 + i * 250, 3300, 2700], 0.08, 0.1 * v, 6000, { at, wave: "sine" })),
  gull: (v: number) => void (v > 0.25 && sfx("gull", 0.95 + Math.random() * 0.15)),
  bat: (v: number) => [0, 0.07, 0.14].forEach((at) => cry([4200, 3500], 0.04, 0.03 * v, 7000, { at, wave: "sine" })),
  seal: (v: number) => [0, 0.3, 0.6].forEach((at) => cry([250, 310, 230], 0.22, 0.22 * v, 1200, { at, shake: 28 })),
  crab: (v: number) => [0, 0.06].forEach((at) => tone(1900, at, 0.03, 0.05 * v, "square")),
};
export type Call = keyof typeof CALLS;

/** Piano tua di teras saloon: tangga nada pentatonik, jadi apa pun yang keluar tetap enak. */
export function piano() {
  const scale = [262, 294, 330, 392, 440, 523, 587, 659, 784];
  let k = Math.floor(Math.random() * 4);
  for (let i = 0; i < 12; i++) {
    k = Math.max(0, Math.min(scale.length - 1, k + Math.floor(Math.random() * 5) - 2));
    const at = i * 0.16 + (i % 2) * 0.03;
    tone(scale[k], at, 0.5, 0.12);
    tone(scale[k] * 1.005, at, 0.45, 0.07, "square");
    if (i % 4 === 0) tone(scale[k % 3] / 2, at, 0.7, 0.14);
  }
}
/** Gemuruh air terjun: desis yang terus mengalir, `v` 0..1 menurut jarak pemain. */
let falls: GainNode | undefined;
export function brook(v: number) {
  if (!falls) {
    const ctx = v > 0.01 ? ready() : undefined;
    if (!ctx) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 900;
    falls = ctx.createGain();
    falls.gain.value = 0;
    src.connect(f).connect(falls).connect(Howler.masterGain);
    src.start();
  }
  falls.gain.setTargetAtTime(v * 0.16, falls.context.currentTime, 0.3);
}
/** Nyanyian paus: dua nada panjang yang melengkung. */
export const whaleSong = () => (cry([180, 260, 210, 330], 2.4, 0.2, 700), cry([330, 240, 290], 1.8, 0.14, 800, { at: 2.5 }));
/** Temuan tempat baru: tiga nada naik. */
export const foundTone = () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.13, 0.7, 0.13));
/** Terompet kabut mercusuar. */
export const foghorn = () => [98, 147].forEach((f, i) => cry([f, f], 2.2, i ? 0.12 : 0.26, 420));
export const anvil = () => [1, 2.76, 5.4].forEach((k, i) => tone(880 * k, 0, 0.9 - i * 0.2, 0.12 / (i + 1), "sine"));
