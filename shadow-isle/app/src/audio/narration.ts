import { preferences } from "../menu/preferences";
import { create } from "zustand";
import { duckMusic, speak, useSound } from "./sound";
import type { Reaction } from "./reactions";

const KEY = "shadowisle.narration.v1";
const synth = window.speechSynthesis;
export const canNarrate = !!synth && typeof SpeechSynthesisUtterance !== "undefined";
export const useNarration = create(() => ({ on: canNarrate && localStorage.getItem(KEY) !== "off" }));
export function toggleNarration() {
  const on = !useNarration.getState().on;
  localStorage.setItem(KEY, on ? "on" : "off");
  useNarration.setState({ on });
}

if (canNarrate) synth.getVoices(); // mulai memuat daftar sebelum Play
function chooseVoice(who: string) {
  const female = who === "ada" || who === "maize" || who === "ruby";
  const preferred = female ? /aria|jenny|sonia|zira|samantha|hazel|susan|victoria|female/i
    : /guy|brian|ryan|david|mark|daniel|alex|george|\bmale\b/i;
  const rank = (v: SpeechSynthesisVoice) =>
    (/natural|enhanced|premium/i.test(v.name) ? 8 : 0) +
    (preferred.test(v.name) ? 4 : 0) + (/en[-_]US/i.test(v.lang) ? 2 : 0) + Number(v.default);
  return synth.getVoices().filter(v => /^en\b|^en_/i.test(v.lang)).sort((a, b) => rank(b) - rank(a))[0];
}

let active: SpeechSynthesisUtterance | undefined;
export const isNarrating = () => !!active;

/** Hanya naskah cutscene yang sudah tampil di layar. Jangan kirim data kasus ke mesin suara. */
export function narrate(text: string, who: string, fallback?: Reaction) {
  if (document.hidden || !useSound.getState().on) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = chooseVoice(who);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang || "en-US";
  utterance.volume = preferences.getState().master;
  utterance.rate = who === "narrator" ? 0.94 : 1;
  active = utterance;
  let cancelled = false;
  let started = false;
  let timer: number;
  let stopFallback: (() => void) | undefined;

  function finish(cancel: boolean, failed = false) {
    if (active !== utterance) return;
    active = undefined;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", hide);
    utterance.onstart = utterance.onend = utterance.onerror = null;
    if (cancel) synth.cancel();
    duckMusic(1);
    if (failed && !started && fallback) stopFallback = speak(fallback);
  }
  function hide() {
    if (document.hidden) finish(true);
  }
  document.addEventListener("visibilitychange", hide);
  utterance.onstart = () => {
    started = true;
    clearTimeout(timer);
    timer = window.setTimeout(() => finish(true), 5000 + text.length * 120);
  };
  utterance.onend = () => finish(false);
  utterance.onerror = () => finish(false, true);
  // Tunggu pemasangan komponen selesai agar StrictMode tidak membaca baris dua kali.
  queueMicrotask(() => {
    if (cancelled || active !== utterance) return;
    duckMusic(0.25);
    timer = window.setTimeout(() => finish(true, true), 3500);
    try {
      synth.speak(utterance);
    } catch {
      finish(false, true);
    }
  });
  return () => {
    cancelled = true;
    finish(true);
    stopFallback?.();
  };
}
