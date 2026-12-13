import { create } from "zustand";
import { persist } from "zustand/middleware";

export const preferences = create(persist(() => ({
  scale: 1,
  opacity: .92,
  master: 1,
  music: 1,
  effects: 1,
  sensitivity: 1,
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
}), { name: "dmv.preferences.v1" }));
