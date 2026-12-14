import { create } from "zustand";
import { PRESENTATION } from "../menu/mode";

export const shots = {
  start: ["The case is sealed", "FHE.randEuint8", "The contract draws the hiding spots, duel moves and insider in secret."],
  dig: ["Buried evidence", "FHE.min · userDecrypt", "The contract checks this square against hidden coordinates. Only the detective can read the clue."],
  duel: ["Rusty moves first", "FHE.fromExternal", "Rusty’s moves were sealed at the start. The contract compares your encrypted move with his."],
  night: ["Follow the money", "FHE.add", "The contract adds the suspects’ deposits without opening their amounts."],
  question: ["A nervous witness", "FHE.eq · userDecrypt", "The contract checks a suspect against the hidden insider. The witness can lie."],
  fund: ["Above the threshold?", "publicDecrypt", "The town learns whether the fund reached its target. The total stays sealed for now."],
  accuse: ["Name the insider", "FHE.eq", "Your accusation is public. The contract compares it with the hidden identity."],
  bribe: ["The price of loyalty", "ERC-7984", "The offer is public. Your GOLD balance is encrypted. You still choose how to vote."],
  vote: ["A secret ballot", "FHE.fromExternal", "Your encrypted ballot joins 20 townspeople’s votes. Only the totals are opened."],
  count: ["The signed count", "FHE.checkSignatures", "The contract checks the decryption proof before recording the totals."],
  reveal: ["Open the case file", "publicDecrypt", "Reveal the hiding spots, moves and insider. The individual ballot stays sealed."],
  verify: ["Check the evidence", "KMSVerifier", "Check the signatures on the revealed values and replay the clues saved in this browser."],
} as const;

export type Shot = keyof typeof shots;
export const useShot = create<{ shot: Shot | null; stage: string; active: boolean; hash?: string }>(() =>
  ({ shot: null, stage: "", active: false }));

let linger: number | undefined;
export function beginShot(shot: Shot) {
  if (!PRESENTATION) return;
  clearTimeout(linger);
  useShot.setState({ shot, stage: "", active: true, hash: undefined });
}

// Only public progress labels enter the recording layer. Never pass input values or proofs.
export function stage(label: string) {
  if (PRESENTATION && useShot.getState().active) useShot.setState({ stage: label });
}

export function endShot(hash?: string) {
  if (!PRESENTATION) return;
  useShot.setState({ active: false, stage: "", hash });
  linger = window.setTimeout(() => useShot.setState({ shot: null }), 8500);
}
