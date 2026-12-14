import { CASE_ADDRESS, isSet } from "../config";
import { Phase } from "../game/types";

const query = new URLSearchParams(location.search);
const pitch = query.get("pitch");
// Older automatic pitch links use the archived Sepolia replay.
export const FILM_VERSION = pitch && /^v[2-6]$/.test(pitch) ? "v9" : pitch;
export const READER_PITCH = FILM_VERSION === "v10";
export const CLEAN_PITCH = READER_PITCH && query.get("clean") === "1";
export const AUTO_PITCH = READER_PITCH || FILM_VERSION === "v9" || FILM_VERSION === "v8" || FILM_VERSION === "v7";
export const PITCH = query.has("pitch");
export const PRESENTATION = PITCH || query.has("presentation");
export const deployed = isSet(CASE_ADDRESS);
export const DEMO = AUTO_PITCH || !deployed || query.has("demo");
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
