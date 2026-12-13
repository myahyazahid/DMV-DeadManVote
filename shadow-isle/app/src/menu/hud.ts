import { create } from "zustand";

// Immersive mode lasts for this play session so the next visit always has controls.
export const useHud = create(() => ({ immersive: false }));
export function toggleHud() {
  useHud.setState(s => ({ immersive: !s.immersive }));
}
