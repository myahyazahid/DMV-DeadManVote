import { PRESENTATION } from "../menu/mode";
import { voiceFile } from "./voiceFile";
import offsets from "./voiceOffsets.json";
import { Howl } from "howler";
import { useLayoutEffect } from "react";
import { create } from "zustand";
import { preferences } from "../menu/preferences";
import { duckMusic, speak, useSound } from "./sound";
import type { Reaction } from "./reactions";

const KEY = "shadowisle.narration.v1";
export const useNarration = create(() => ({ on: !PRESENTATION && localStorage.getItem(KEY) !== "off" }));
export function toggleNarration() {
  const on = !useNarration.getState().on;
  if (!PRESENTATION) localStorage.setItem(KEY, on ? "on" : "off");
  useNarration.setState({ on });
}

let stopActive: (() => void) | undefined;
export const isNarrating = () => !!stopActive;

function narrate(text: string, who: string, fallback?: Reaction, done?: () => void, started?: () => void) {
  if (document.hidden) return;
  stopActive?.();
  let clip: Howl | undefined;
  let utterance: SpeechSynthesisUtterance | undefined;
  let timer: number;
  let stopReaction: (() => void) | undefined;

  function stop() {
    if (stopActive !== stop) return;
    stopActive = undefined;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", hide);
    clip?.unload();
    if (utterance) {
      utterance.onstart = utterance.onend = utterance.onerror = null;
      window.speechSynthesis.cancel();
    }
    duckMusic(1);
  }
  function complete() {
    if (stopActive !== stop) return;
    stop();
    done?.();
  }
  function hide() {
    if (document.hidden) stop();
  }
  function failed() {
    if (stopActive !== stop) return;
    complete();
    if (fallback) stopReaction = speak(fallback);
  }
  function localSpeech() {
    if (stopActive !== stop || !clip) return;
    const old = clip;
    clip = undefined;
    old.unload();
    clearTimeout(timer);
    // Never pass case dialogue to a remote speech service.
    const synth = window.speechSynthesis;
    const english = synth?.getVoices().filter(v => v.localService && /^en[-_]/i.test(v.lang));
    if (!english?.length) return failed();
    const female = /^(ada|maize|ruby|penny|annie|coral|marina|sol|button|pip)$/.test(who);
    const preferred = english.filter(v => /zira|aria|samantha|jenny|hazel|susan|female/i.test(v.name) === female);
    const pool = preferred.length ? preferred : english;
    const id = [...who].reduce((n, c) => n * 31 + c.charCodeAt(0), 0);
    utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = pool[id % pool.length];
    utterance.lang = utterance.voice.lang;
    utterance.volume = preferences.getState().master;
    utterance.pitch = .85 + (id % 31) / 100;
    utterance.rate = (text.includes("!") ? 1.04 : .9) + (id % 12) / 100;
    utterance.onstart = () => { if (stopActive === stop) started?.(); };
    utterance.onend = complete;
    utterance.onerror = failed;
    timer = window.setTimeout(complete, 5000 + text.length * 120);
    try { synth.speak(utterance); } catch { failed(); }
  }

  stopActive = stop;
  document.addEventListener("visibilitychange", hide);
  // Wait for StrictMode cleanup before loading the line.
  queueMicrotask(() => {
    if (stopActive !== stop) return;
    duckMusic(.25);
    timer = window.setTimeout(localSpeech, 5000);
    const file = voiceFile(who, text);
    const lead = (offsets as Record<string, number>)[file] / 1000;
    clip = new Howl({
      src: [import.meta.env.BASE_URL + "audio/en/" + file],
      onload() {
        if (!clip || stopActive !== stop) return;
        if (lead > 0 && lead < clip.duration()) clip.seek(lead);
        clip.play();
      },
      onloaderror: localSpeech,
      onplayerror: localSpeech,
      onplay() {
        if (!clip || stopActive !== stop) return;
        clearTimeout(timer);
        started?.();
        timer = window.setTimeout(complete, clip.duration() * 1000 + 2000);
      },
      onend: complete,
    });
  });
  return () => { stop(); stopReaction?.(); };
}

export function useDialogue(text?: string, speaker?: string, reaction?: Reaction, question?: string, started?: () => void) {
  const read = useNarration(s => s.on);
  const sound = useSound(s => s.on);
  useLayoutEffect(() => {
    if (!sound || !text) return;
    if (speaker && read) {
      if (!question) return narrate(text, speaker, reaction, undefined, started);
      let stopReply: (() => void) | undefined;
      const stopQuestion = narrate(question, "william", undefined, () => {
        stopReply = narrate(text, speaker, reaction);
      });
      return () => { stopQuestion?.(); stopReply?.(); };
    }
    if (reaction && !PRESENTATION) return speak(reaction);
  }, [text, speaker, reaction, question, sound, read, started]);
  return !!(sound && read && speaker && text);
}
