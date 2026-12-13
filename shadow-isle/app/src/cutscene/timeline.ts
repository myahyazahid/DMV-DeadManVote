// Gabungkan perubahan tiap shot jadi keadaan lengkap: shot cukup menulis apa yang berubah.
import type { Ambience, Music } from "../audio/sound";
import type { P2 } from "../world/toon/geo";
import { CUTSCENES, type ActorId, type Cutscene, type CutsceneId, type Pose } from "./scripts";
import type { SetId } from "./sets";

export type FullPose = { from: P2; to: P2; y: number; rot: number; mode: Pose["mode"]; carriedBy?: Pose["carriedBy"]; lit: number };
export type Frame = { set: SetId; actors: Partial<Record<ActorId, FullPose>> };

const cache = new Map<CutsceneId, Frame[]>();

export function timeline(id: CutsceneId): Frame[] {
  const hit = cache.get(id);
  if (hit) return hit;
  const scene: Cutscene = CUTSCENES[id];
  const state: Partial<Record<ActorId, Pose>> = {};
  let set = scene.set;
  const frames = scene.shots.map((shot): Frame => {
    set = shot.set ?? set;
    for (const [k, change] of Object.entries(shot.actors ?? {}) as [ActorId, Pose][]) {
      const merged: Pose = { ...state[k], ...change };
      if (change.at || change.carriedBy) merged.hidden = change.hidden ?? false;
      state[k] = merged;
    }
    const actors: Frame["actors"] = {};
    for (const [k, p] of Object.entries(state) as [ActorId, Pose][]) {
      if (p.hidden || (!p.at && !p.carriedBy)) continue;
      const from = p.at ?? [0, 0];
      const to = p.to ?? from;
      // saat berpindah, tokoh menghadap arah geraknya
      const rot = p.to ? Math.atan2(to[0] - from[0], to[1] - from[1]) : (p.rot ?? 0);
      actors[k] = { from, to, y: p.y ?? 0, rot, mode: p.mode, carriedBy: p.carriedBy, lit: p.lit ?? 0 };
      if (p.to) {
        // gerak cuma berlaku satu shot: setelahnya berdiri di tujuan
        const { to: _, mode, ...rest } = p;
        state[k] = { ...rest, at: to, rot: shot.actors?.[k]?.rot ?? rot, mode: mode === "walk" || mode === "run" ? "idle" : mode };
      }
    }
    return { set, actors };
  });
  cache.set(id, frames);
  return frames;
}

/** Musik dan suasana yang berlaku di satu shot: nilai terakhir yang disebut sampai shot itu. */
export function soundAt(id: CutsceneId, shot: number): { music: Music | null; amb: Ambience | null; rate: number } {
  const scene: Cutscene = CUTSCENES[id];
  const now = { music: scene.music, amb: scene.amb, rate: 1 };
  for (const s of scene.shots.slice(0, shot + 1)) {
    if (s.music !== undefined) now.music = s.music;
    if (s.amb !== undefined) now.amb = s.amb;
    now.rate = s.rate ?? now.rate;
  }
  return now;
}
