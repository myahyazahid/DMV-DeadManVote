import { CASE_ADDRESS, isSet } from "../config";
import { Phase } from "../game/types";

export const STORY_PITCH = new URLSearchParams(location.search).get("pitch") === "v3";
export const MACHINE_PITCH = new URLSearchParams(location.search).get("pitch") === "v4";
export const MYSTERY_PITCH = new URLSearchParams(location.search).get("pitch") === "v5";
export const CASE_PITCH = new URLSearchParams(location.search).get("pitch") === "v6";
export const PRODUCT_PITCH = new URLSearchParams(location.search).get("pitch") === "v7";
export const ISLAND_PITCH = new URLSearchParams(location.search).get("pitch") === "v8";
export const TOUR_PITCH = new URLSearchParams(location.search).get("pitch") === "v9";
export const READER_PITCH = new URLSearchParams(location.search).get("pitch") === "v10";
export const CLEAN_PITCH = READER_PITCH && new URLSearchParams(location.search).get("clean") === "1";
export const AUTO_PITCH = READER_PITCH || TOUR_PITCH || ISLAND_PITCH || PRODUCT_PITCH || CASE_PITCH || MYSTERY_PITCH || MACHINE_PITCH || STORY_PITCH || new URLSearchParams(location.search).get("pitch") === "v2";
export const PITCH = new URLSearchParams(location.search).has("pitch");
export const PRESENTATION = PITCH || new URLSearchParams(location.search).has("presentation");
export const deployed = isSet(CASE_ADDRESS);
export const DEMO = AUTO_PITCH || !deployed || new URLSearchParams(location.search).has("demo");
export const pendingStart = { current: false };
export function changeMode(demo: boolean) {
  const url = new URL(location.href);
  if (demo) url.searchParams.set("demo", "");
  else url.searchParams.delete("demo");
  location.assign(url);
}

export function backdrop(phase = Phase.None) {
  if (phase === Phase.None) return "pier";
  return phase === Phase.Revealed ? "town" : "office";
}
