import { MAX_DIGS, mineDone, mineNext, Phase, type CaseState } from "./types";

type Mission = {
  chapter: string;
  goal: string;
  progress: string;
  tip: string;
  steps: string[];
  current: number;
  area?: "mine" | "dusty" | "valley";
  target?: "field" | "lab" | "suspects" | "sheriff" | "townhall";
  optional?: string;
};

export function mission(cs: CaseState | null, evidence: number | null, declined = false): Mission {
  if (!cs || cs.phase === Phase.None) return {
    chapter: "Shadow Isle", goal: "Open your first case", tip: "Expand this card and choose Start Case.",
    progress: "", steps: ["Start Case", "Travel to Old Ruby Mine"], current: 0,
  };
  const { duelRound, digsUsed, nightsDone, interrogations } = cs;
  if (cs.phase === Phase.Digging) {
    if (!mineDone(cs, evidence)) return {
      chapter: "Chapter 01", area: "mine", target: "field",
      goal: evidence ? mineNext(evidence) : "Find 3 evidence boxes",
      progress: `${evidence ?? "?"}/3 evidence · ${MAX_DIGS - digsUsed} digs left`,
      tip: "E · Dig a brown tile. Green ✓ means collected.",
      steps: ["Search the brown tiles", "Collect 3 boxes or use all 12 digs", "Meet Rusty in Dusty Hollow"],
      current: digsUsed ? 1 : 0,
    };
    return {
      chapter: "Chapter 02", area: "dusty", target: "sheriff",
      goal: duelRound ? `Play round ${duelRound + 1} against Rusty` : "Meet Rusty at the Sheriff’s Office",
      progress: `${duelRound}/3 rounds · ${evidence ?? "?"} evidence`,
      tip: "E · Enter the Sheriff’s Office. Win more rounds than Rusty for +1 evidence.",
      steps: [digsUsed >= MAX_DIGS && (evidence ?? 0) < 3 ? "All digs used" : "Dig site closed",
        "Play round 1", "Play round 2", "Play round 3", "Visit Dr. Ada in Willow Valley"],
      current: duelRound + 1,
    };
  }
  if (cs.phase === Phase.Nights) {
    const question = interrogations < nightsDone;
    const accuse = interrogations >= 3;
    return {
      chapter: "Chapter 03", area: "valley", target: question ? "suspects" : "lab",
      goal: question ? "Question one suspect" : accuse ? "Name the Insider at the lab" :
        nightsDone ? "Return to Dr. Ada’s lab" : "Visit Dr. Ada’s lab",
      progress: `${nightsDone}/3 nights · ${interrogations}/3 interviews`,
      tip: question ? "E · Choose any suspect. You can question someone again." :
        accuse ? "N · Review clues, then press E at the lab." : `E · Choose Pass night ${nightsDone + 1} at the lab.`,
      steps: [1, 2, 3].flatMap(n => [`Pass night ${n} at the lab`, `Interview one suspect · Night ${n}`]).concat("Accuse the Insider at the lab"),
      current: nightsDone + interrogations,
      optional: accuse && !cs.fundAnnounced ? "Announce the fund before accusing" : undefined,
    };
  }
  const steps = ["Cast your vote", "Record the result", "Open the Case File"];
  if (cs.phase === Phase.Finale) return {
    chapter: "Election day", area: "dusty", target: "townhall", goal: "Vote at Town Hall",
    progress: `${evidence ?? "?"} evidence · Vote pending`, tip: "E · Choose a candidate and confirm your vote.",
    optional: cs.bribeTaken || declined ? undefined : "Visit the Saloon before voting",
    steps, current: 0,
  };
  if (!cs.electionRecorded) return {
    chapter: "Results", goal: "Record the election result", progress: "✓ Vote cast · Count pending",
    tip: "Expand this card and choose Record result. Your vote is already in.", steps, current: 1,
  };
  if (cs.phase === Phase.Voted) return {
    chapter: "Results", goal: "Open the Case File", progress: `Maize ${cs.maizeVotes} · Fatwell ${cs.fatwellVotes}`,
    tip: "Expand this card to reveal the case and close it.", steps, current: 2,
  };
  return {
    chapter: "Case closed", goal: "Explore Shadow Isle", progress: "✓ All chapters complete",
    tip: "Expand this card for credits, case details or a new case.", steps, current: steps.length,
  };
}

export function duelScore(rounds: { result: number }[], won?: boolean) {
  const player = rounds.filter(r => r.result === 1).length;
  const rusty = rounds.filter(r => r.result === 2).length;
  // The contract's boolean alone cannot distinguish a draw from a loss.
  const complete = rounds.length === 3;
  const outcome = complete ? (player > rusty ? "Won" : player < rusty ? "Lost" : "Draw")
    : won === true ? "Won" : won === false ? "Draw or loss" : "Incomplete";
  return { player, rusty, outcome, complete };
}
