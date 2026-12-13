// Pemeriksaan mandiri setelah reveal: cocokkan rahasia yang dibuka dengan semua yang dialami pemain.
import type { Known } from "./store";
import { NPC_NAMES, type CaseFile, type CaseState } from "./types";

export type Check = { label: string; state: "pass" | "fail" | "skip"; detail: string };

/** Hasil pemeriksaan bukti dekripsi di KMSVerifier. null = mode simulasi. */
export type ProofCheck = { kmsValid: boolean | null };

/** Petunjuk gali menurut aturan kontrak, dihitung ulang dari lokasi bukti yang sudah dibuka. */
export function replayHints(spots: CaseFile["evidenceSpots"], digs: [number, number][]): number[] {
  const found = spots.map(() => false);
  return digs.map(([x, y]) => {
    let best = 255;
    spots.forEach((s, i) => {
      if (found[i]) return;
      const d = Math.max(Math.abs(s.x - x), Math.abs(s.y - y));
      if (d === 0) found[i] = true;
      best = Math.min(best, d);
    });
    return 3 - Math.min(best, 3);
  });
}

const tally = (label: string, ok: number, total: number, what: string): Check => ({
  label,
  state: total === 0 ? "skip" : ok === total ? "pass" : "fail",
  detail: total === 0 ? `No ${what} saved in this browser.` : `${ok} of ${total} ${what} match.`,
});

export function runChecks(cs: CaseState, known: Known, file: CaseFile, proof: ProofCheck): Check[] {
  const digs = Object.entries(known.cells);
  const replay = replayHints(
    file.evidenceSpots,
    digs.map(([k]) => k.split(",").map(Number) as [number, number]),
  );
  const now = [...cs.handles.evX, ...cs.handles.evY, ...cs.handles.npcMoves, cs.handles.moleIdx];
  const sealed = known.sealed ?? [];
  return [
    {
      label: "Secrets never changed",
      ...(sealed.length === now.length
        ? {
            state: now.every((h, i) => h === sealed[i]) ? ("pass" as const) : ("fail" as const),
            detail: `All ${now.length} sealed values still have the handle they had when the case opened.`,
          }
        : { state: "skip" as const, detail: "This browser was not here when the case opened." }),
    },
    {
      label: "Opened by the key network",
      state: proof.kmsValid === null ? "skip" : proof.kmsValid ? "pass" : "fail",
      detail:
        proof.kmsValid === null
          ? "Not available in the local simulation."
          : proof.kmsValid
            ? "The on-chain KMSVerifier accepted the signatures for these values."
            : "The on-chain KMSVerifier rejected the signatures.",
    },
    // galian yang hasilnya tidak sempat tersimpan membuat urutannya tidak bisa diputar ulang
    digs.length === cs.digsUsed
      ? tally("Dig clues were honest", digs.filter(([, h], i) => h === replay[i]).length, digs.length, "clues")
      : { label: "Dig clues were honest", state: "skip", detail: `Only ${digs.length} of ${cs.digsUsed} digs are saved in this browser.` },
    tally(
      "Rusty did not cheat",
      known.duel.filter((d) => (d.move + 3 - file.npcMoves[d.round - 1]) % 3 === d.result).length,
      known.duel.length,
      "duel rounds",
    ),
    known.accused
      ? {
          label: "The accusation was judged fairly",
          state: (known.accused.npc === file.mole) === known.accused.correct ? "pass" : "fail",
          detail: `You accused ${NPC_NAMES[known.accused.npc]}. The Insider was ${NPC_NAMES[file.mole]}.`,
        }
      : { label: "The accusation was judged fairly", state: "skip", detail: "No accusation saved in this browser." },
    {
      label: "The election is on record",
      state: cs.electionRecorded ? (cs.maizeVotes + cs.fatwellVotes === 21 ? "pass" : "fail") : "skip",
      detail: cs.electionRecorded
        ? `Maize ${cs.maizeVotes}, Fatwell ${cs.fatwellVotes}. 21 ballots cast, 21 counted.`
        : "The result has not been written to the contract yet.",
    },
  ];
}
