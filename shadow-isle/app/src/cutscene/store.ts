import { PITCH } from "../menu/mode";
import type { Reaction } from "../audio/reactions";
import { create } from "zustand";
import { playerPos, useWorld } from "../world/store";
import { CUTSCENES, type Cutscene, type CutsceneId } from "./scripts";

export type Vars = Record<string, string> & { reaction?: Reaction };
type Active = {
  id: CutsceneId;
  shot: number;
  /** teks pengganti {nama} di dialog */
  vars: Vars;
  /** adegan tunggu (shot `hold`) boleh lanjut */
  released: boolean;
  /** pemain minta lewati, tapi transaksinya belum selesai */
  skipping: boolean;
  resolve: () => void;
};

/** Cutscene yang sedang diputar. Dunia 3D, HUD, dan kontrol pemain mengikuti state ini. */
export const useCutscene = create<{ active: Active | null }>(() => ({
  // game selalu dibuka dengan layar judul
  active: PITCH ? null : { id: "opening", shot: 0, vars: {}, released: true, skipping: false, resolve: () => undefined },
}));
const OPENING_SEEN = "shadowisle.opening.v2";
export const openingSeen = () => localStorage.getItem(OPENING_SEEN) !== null;
export const isPlaying = () => useCutscene.getState().active !== null || !!useWorld.getState().trip;
export const shotsOf = (id: CutsceneId): Cutscene["shots"] => CUTSCENES[id].shots;
const update = (p: Partial<Active>) => {
  const a = useCutscene.getState().active;
  if (a) useCutscene.setState({ active: { ...a, ...p } });
};

function start(id: CutsceneId, vars: Vars, released: boolean): Promise<void> {
  if (PITCH) return Promise.resolve();
  finish(); // cuma satu cutscene sekaligus
  return new Promise((resolve) => {
    // pemain kembali ke tempatnya berdiri setelah cutscene
    useWorld.setState({ scenic: false, arriving: false, spawn: [playerPos.x, playerPos.z], mapOpen: false, nearby: null, talk: null, yaw: playerPos.yaw });
    useCutscene.setState({ active: { id, shot: 0, vars, released, skipping: false, resolve } });
  });
}

/** Tutup cutscene yang sedang berjalan. */
export function finish() {
  const a = useCutscene.getState().active;
  if (!a) return;
  useCutscene.setState({ active: null });
  if (a.id === "opening" && !a.vars.resume) useWorld.setState({ scenic: true, arriving: true }); // kamera terbang ke kota
  a.resolve();
}

/** Tombol di layar judul: putar kisah pembuka, atau langsung masuk kota. */
export function begin(story = !openingSeen()) {
  localStorage.setItem(OPENING_SEEN, "1");
  if (story) update({ shot: 1 });
  else finish();
}

/** Shot berikutnya. Adegan tunggu tidak bisa dilewati sebelum transaksinya selesai. */
export function next() {
  const a = useCutscene.getState().active;
  if (!a) return;
  const shots = shotsOf(a.id);
  if (shots[a.shot].gate) return begin();
  if (shots[a.shot].hold && !a.released) return;
  if (a.shot + 1 >= shots.length) finish();
  else update({ shot: a.shot + 1 });
}

/** Lewati. Kalau transaksi masih berjalan, langsung ke adegan tunggunya. */
export function skip() {
  const a = useCutscene.getState().active;
  if (!a || shotsOf(a.id)[a.shot].gate) return;
  const hold = shotsOf(a.id).findIndex((s) => s.hold);
  if (a.released || hold < 0) finish();
  else update({ shot: Math.max(hold, a.shot), skipping: true });
}

export const play = (id: CutsceneId, vars: Vars = {}) => start(id, vars, true);

/**
 * Putar cutscene untuk menutup waktu tunggu transaksi FHE. Adegan `hold` berulang sampai `work`
 * selesai, lalu adegan hasil diputar. Kalau `work` gagal, cutscene langsung ditutup.
 */
export async function playDuring<T>(id: CutsceneId, work: Promise<T>, vars: (r: T) => Vars = () => ({})): Promise<T> {
  let ended = false;
  const done = start(id, {}, false).then(() => void (ended = true));
  try {
    const r = await work;
    if (!ended) {
      if (useCutscene.getState().active?.skipping) finish();
      else update({ released: true, vars: vars(r) });
    }
    await done;
    return r;
  } catch (e) {
    if (!ended) finish();
    throw e;
  }
}
