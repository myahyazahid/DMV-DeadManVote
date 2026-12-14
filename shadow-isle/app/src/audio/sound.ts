// Semua suara game. Berkasnya di public/audio (sumber dan lisensi: credits.ts), diputar dengan howler.
// Nada petunjuk dan suara hewan dibuat langsung dari osilator, tanpa berkas.
import { preferences } from "../menu/preferences";
import { PRESENTATION } from "../menu/mode";
import { Howl, Howler } from "howler";
import { create } from "zustand";
import { REACTIONS, type Reaction } from "./reactions";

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
function layer<N extends string>(volumes: Record<N, number>, channel: "music" | "effects") {
  const howls = new Map<N, Howl>();
  let now: N | null = null;
  const mix = PRESENTATION && channel === "music" ? .35 : 1;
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
    h.fade(h.volume(), volumes[name] * mix * level * preferences.getState()[channel], FADE_MS);
  };
  /** Kecilkan lapisan ini sementara (mis. saat tokoh bicara). 1 = normal. */
  const duck = (k: number) => {
    level = k;
    const h = now && howls.get(now);
    if (!h || !now) return;
    h.off("fade");
    h.fade(h.volume(), volumes[now] * mix * k * preferences.getState()[channel], 260);
  };
  preferences.subscribe((s, prev) => { if (s[channel] !== prev[channel]) duck(level); });
  return { set, duck };
}
const music = layer<Music>(MUSIC, "music");
export const setMusic = music.set;
export const duckMusic = music.duck;
export const setAmbience = layer<Ambience>(AMBIENCE, "effects").set;

// ---------------------------------------------------------------- efek sekali bunyi
const effects = new Map<Sfx, Howl>();
Howler.volume(preferences.getState().master);
// Howler can replace its AudioContext on the first user gesture.
let effectsBus: GainNode | undefined;
export function effectOutput(){
  if(effectsBus?.context!==Howler.ctx){
    effectsBus?.disconnect();
    effectsBus=Howler.ctx.createGain();
    effectsBus.connect(Howler.masterGain);
    effectsBus.gain.value=preferences.getState().effects;
  }
  return effectsBus!;
}
preferences.subscribe((s, prev) => {
  if (s.master !== prev.master) Howler.volume(s.master);
  if (s.effects === prev.effects) return;
  if (effectsBus) effectsBus.gain.value = s.effects;
  effects.forEach((h, name) => h.volume(SFX[name] * s.effects));
});
function effect(name: Sfx): Howl {
  let h = effects.get(name);
  if (!h) effects.set(name, (h = new Howl({ src: src(name), volume: SFX[name] * preferences.getState().effects })));
  return h;
}
/** Efek kecil dan suara tokoh dimuat di awal supaya bunyi pertamanya tidak terlambat. */
export const preloadSfx = () => {
  (Object.keys(SFX) as Sfx[]).forEach(effect);
  void loadReactions().catch(() => undefined);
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
export function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = "triangle", slideTo?: number, out?: AudioNode) {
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
  osc.connect(amp).connect(out ?? effectOutput());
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
/** Desis pendek: percikan air dan ledakan pasir. */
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
  src.connect(f).connect(amp).connect(out ?? effectOutput());
  src.start(t, Math.random() * 0.5, dur + 0.05);
}
export const splash = () => {
  noise(0, 0.5, 0.35, 900);
  noise(0.06, 0.7, 0.2, 2400);
};
/** Lonceng: beberapa nada tak selaras yang memudar lama. */
export const bell = () => [1, 2, 2.4, 3, 4.2].forEach((k, i) => tone(392 * k, 0, 2.6 - i * 0.4, 0.16 / (i + 1), "sine"));

// ---------------------------------------------------------------- reaksi suara manusia
export const TYPE_S = 0.034; // kecepatan teks saja, independen dari suara
let recording: Promise<AudioBuffer> | undefined;
function loadReactions() {
  return recording ??= fetch(src("reactions")[0])
    .then((r) => {
      if (!r.ok) throw new Error("Could not load voice recordings");
      return r.arrayBuffer();
    })
    .then((bytes) => new OfflineAudioContext(1, 1, 32000).decodeAudioData(bytes))
    .catch((error) => {
      recording = undefined; // coba lagi pada percakapan berikutnya
      throw error;
    });
}

export async function murmur(out:AudioNode){
 if(PRESENTATION)return;
 const ctx=ready();
 if(!ctx)return;
 const buffer=await loadReactions().catch(()=>null);
 if(!buffer||document.hidden||!useSound.getState().on)return;
 (["thinking","heyThere"] as const).forEach((name,i)=>{
 const [offset,duration]=REACTIONS[name];
 const voice=ctx.createBufferSource(), gain=ctx.createGain();
 gain.gain.value=.11;voice.buffer=buffer;voice.connect(gain).connect(out);
 voice.start(ctx.currentTime+i*.92,offset/1000,duration/1000);
 });
}
let currentVoice: AudioBufferSourceNode | undefined;

/** Putar satu rekaman pada kecepatan asli. Abaikan klip yang terlambat dimuat setelah dialog berganti. */
export function speak(clip: Reaction) {
  if (PRESENTATION) return;
  const ctx = Howler.ctx;
  if (!ctx || !useSound.getState().on || document.hidden) return;
  const [offset, duration] = REACTIONS[clip];
  let cancelled = false;
  let cancelPlayback: (() => void) | undefined;
  const requested = performance.now();
  void loadReactions().then((buffer) => {
    if (cancelled || document.hidden || !useSound.getState().on || performance.now() - requested > 900) return;
    const voice = ctx.createBufferSource();
    const volume = ctx.createGain();
    voice.buffer = buffer;
    voice.connect(volume).connect(Howler.masterGain);
    const start = ctx.currentTime + 0.035;
    const end = start + duration / 1000;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(1, start + 0.008);
    volume.gain.setValueAtTime(1, end - 0.024);
    volume.gain.linearRampToValueAtTime(0, end);
    voice.onended = () => {
      voice.disconnect();
      volume.disconnect();
      if (currentVoice === voice) {
        currentVoice = undefined;
        music.duck(1);
      }
    };
    voice.start(start, offset / 1000, duration / 1000);
    currentVoice = voice;
    music.duck(0.32);
    cancelPlayback = () => {
      if (currentVoice !== voice) return;
      const now = ctx.currentTime;
      const value = volume.gain.value;
      volume.gain.cancelScheduledValues(now);
      volume.gain.setValueAtTime(value, now);
      volume.gain.linearRampToValueAtTime(0, now + 0.025);
      voice.stop(now + 0.026);
    };
  }, () => { /* Teks dan musik tetap jalan saat berkas gagal dimuat. */ });
  return () => {
    cancelled = true;
    cancelPlayback?.();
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
  osc.connect(low).connect(amp).connect(effectOutput());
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
  if (falls?.context!==Howler.ctx) falls=undefined;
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
    src.connect(f).connect(falls).connect(effectOutput());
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
/** Dua nada peluit uap di jalur tambang. */
export const trainWhistle = () => [530, 664, 793].forEach((f) => cry([f * .89, f, f, f * .97], .9, .058, 1250));
export const anvil = () => [1, 2.76, 5.4].forEach((k, i) => tone(880 * k, 0, 0.9 - i * 0.2, 0.12 / (i + 1), "sine"));
