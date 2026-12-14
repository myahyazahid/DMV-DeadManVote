import { create } from "zustand";
import { PITCH } from "../menu/mode";

// Durations cover the filmed inserts. Gameplay and transaction waits run on their own clock.
export const reel = {
  leak: [1, 22, "A stolen election"],
  seal: [2, 18, "A secret the chain can use"],
  arrival: [3, 14, "The detective"],
  earth: [4, 12, "Under Old Ruby Mine"],
  standoff: [5, 8, "High noon"],
  compare: [5, 7, "Two hidden moves"],
  offer: [6, 11, "The price of a vote"],
  coins: [6, 5, "Confidential GOLD"],
  voters: [7, 7, "Election day"],
  tally: [7, 13, "Twenty-one ballots"],
  sunset: [8, 10, "The verdict"],
} as const;
export type Clip = keyof typeof reel;
export const chapters: Clip[] = ["leak","seal","arrival","earth","standoff","offer","voters","sunset"];
export const usePitch = create(() => ({
  film: PITCH, clip: "leak" as Clip, paused: true, controls: true, take: 0,
}));
export const clock = { time: 0 };
export function roll(clip: Clip) {
  if (document.pointerLockElement) document.exitPointerLock();
  clock.time = 0;
  usePitch.setState(s => ({ film: true, clip, paused: false, take: s.take + 1 }));
}
