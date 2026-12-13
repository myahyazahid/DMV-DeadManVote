import { CASE_ADDRESS, isSet } from "../config";
import { Phase } from "../game/types";

export const deployed = isSet(CASE_ADDRESS);
export const DEMO = !deployed || new URLSearchParams(location.search).has("demo");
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
