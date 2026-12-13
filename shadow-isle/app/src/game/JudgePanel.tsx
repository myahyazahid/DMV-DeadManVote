import { useWorld } from "../world/store";
import { useEffect } from "react";
import { zeroHash, type Hex } from "viem";
import { EXPLORER } from "../config";
import { isPlaying } from "../cutscene/store";
import { useGame, type Known } from "./store";
import { NPC_NAMES, Phase, type CaseFile, type CaseState } from "./types";

const short = (h: Hex) => `${h.slice(0, 8)}…${h.slice(-4)}`;
const CLUES = ["cold", "warm", "hot", "FOUND"];
const DUEL_RESULT = ["draw", "you won", "Rusty won"];
const MOVES = ["Shoot", "Dodge", "Reload"];

type Access = "sealed" | "you" | "public";
/** `why` = yang rusak kalau nilainya publik. `note` = penjelasan untuk nilai yang memang dibuka. */
type Row = { name: string; access: Access; you: string; handles: Hex[]; why?: string; note?: string };

const GROUPS: { access: Access; title: string; note: string }[] = [
  { access: "sealed", title: "Sealed", note: "Nobody can read these. Not you, not us, not the server." },
  { access: "you", title: "Only you", note: "Decrypted in your browser, with your key." },
  { access: "public", title: "Public", note: "Opened on purpose by the contract." },
];

/** Semua rahasia kasus ini: siapa yang bisa membacanya, dan apa yang rusak kalau terbuka. */
function rowsFor(cs: CaseState, known: Known, file: CaseFile | null, evidence: number | null): Row[] {
  const h = cs.handles;
  const open = cs.phase === Phase.Revealed;
  const hidden: Access = open ? "public" : "sealed";
  const see = (v: string | undefined) => (open ? (v ?? "Open the Case File to read it") : "Locked");
  const lastClue = Object.values(known.cells).at(-1);
  const lastDuel = known.duel.at(-1);
  const lastTalk = known.clues.at(-1);
  const rows: Row[] = [
    {
      name: "Where the evidence is buried",
      access: hidden,
      you: see(file?.evidenceSpots.map((e) => `(${e.x},${e.y})`).join(" ")),
      handles: [...h.evX, ...h.evY],
      why: "you would dig three times and be done.",
    },
    {
      name: "Rusty's three duel moves",
      access: hidden,
      you: see(file?.npcMoves.map((m) => MOVES[m]).join(", ")),
      handles: h.npcMoves,
      why: "you would counter every shot and never lose.",
    },
    {
      name: "Who the Insider is",
      access: hidden,
      you: see(file ? NPC_NAMES[file.mole] : undefined),
      handles: [h.moleIdx],
      why: "there would be no mystery to solve.",
    },
    {
      name: "The campaign fund",
      access: hidden,
      you: see(file ? String(file.fund) : undefined),
      handles: [h.fund],
      why: "each night's change would expose the thief.",
    },
    {
      name: "Your ballot",
      access: "sealed",
      you: known.votedMaize === undefined ? "Not cast yet" : "Only in your memory",
      handles: known.voteHandle ? [known.voteHandle] : [],
      why: "Fatwell could check who he paid, and buy the election.",
    },
    {
      name: "Last dig clue",
      access: "you",
      you: lastClue === undefined ? "Not saved here" : CLUES[lastClue],
      handles: [h.lastHint],
      why: "rivals could follow your clues for free.",
    },
    {
      name: "Last duel round",
      access: "you",
      you: lastDuel ? `${MOVES[lastDuel.move]}: ${DUEL_RESULT[lastDuel.result]}` : "Not saved here",
      handles: [h.lastDuelResult],
      why: "the result would give away Rusty's locked move.",
    },
    {
      name: "Last interrogation",
      access: "you",
      you: lastTalk ? `${NPC_NAMES[lastTalk.npc]} is ${lastTalk.nervous ? "nervous" : "calm"}` : "Not saved here",
      handles: [h.lastClue],
      why: "the Insider would know you are close.",
    },
    {
      name: "Was your accusation right?",
      access: "you",
      you: known.accused ? (known.accused.correct ? "Yes" : "No") : "Not saved here",
      handles: [h.accuseCorrect],
      why: "it would name the Insider before the case is closed.",
    },
    {
      name: "Evidence collected",
      access: open ? "public" : "you",
      you: evidence === null ? "Reading…" : String(evidence),
      handles: [h.evidence],
      why: "Fatwell would know how strong your case is.",
    },
    {
      name: "Your GOLD balance",
      access: "you",
      you: known.gold ? `${known.gold} GOLD` : "",
      handles: known.goldHandle ? [known.goldHandle] : [],
      why: "everyone could see who took the bribe money.",
    },
    {
      name: "Is the fund big enough?",
      access: "public",
      you: known.fundOk === undefined ? "Announced" : known.fundOk ? "Yes" : "No",
      handles: [h.fundOk],
      note: "One yes or no. The amount itself stays sealed.",
    },
    {
      name: "Election result",
      access: "public",
      you: cs.electionRecorded
        ? `Maize ${cs.maizeVotes}, Fatwell ${cs.fatwellVotes}`
        : known.tally
          ? `Maize ${known.tally.maize}, Fatwell ${known.tally.fatwell}`
          : "Counted, being opened",
      handles: [h.maizeVotes, h.fatwellVotes],
      note: "Only the totals are opened. No single ballot ever is.",
    },
  ];
  return rows.filter((r) => r.name === "Your ballot" || (r.handles.length > 0 && r.handles.some((x) => x !== zeroHash)));
}

/** Panel Mata Juri (tombol J): apa yang rahasia, siapa yang bisa baca, dan ciphertext aslinya. */
export function JudgePanel() {
  const { judgeOpen, setJudge, cs, known, file, evidence, api, lastTx } = useGame();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useWorld.getState().mapOpen || useWorld.getState().talk || useWorld.getState().scenic || useGame.getState().busy || useGame.getState().panel || e.code !== "KeyJ" || e.repeat || isPlaying()) return;
      if ((e.target as HTMLElement)?.closest?.("input,textarea")) return;
      setJudge(!useGame.getState().judgeOpen);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [setJudge]);

  if (!judgeOpen) return null;
  const rows = cs && cs.phase !== Phase.None ? rowsFor(cs, known, file, evidence) : [];
  return (
    <aside className="judge" aria-label="Judge's Eye">
      <div className="judge-head">
        <h2>Judge&apos;s Eye</h2>
        <button className="ghost" onClick={() => setJudge(false)}>
          Close (J)
        </button>
      </div>
      {api?.kind === "demo" && <p className="warn">Local simulation. These ciphertexts are made up, not on-chain.</p>}
      {rows.length === 0 && <p>Start a case first. Its secrets will show up here the moment they are created.</p>}
      {GROUPS.map((g) => {
        const list = rows.filter((r) => r.access === g.access);
        if (!list.length) return null;
        return (
          <div key={g.access} className={`judge-group ${g.access}`}>
            <h3>{g.title}</h3>
            <p className="note">{g.note}</p>
            {list.map((r) => (
              <div key={r.name} className="judge-row">
                <strong>{r.name}</strong>
                <dl>
                  <dt>You see</dt>
                  <dd className="you">{r.you}</dd>
                  <dt>The world sees</dt>
                  <dd className="cipher" title={r.handles.join("\n")}>
                    {r.handles.length === 0 ? "Nothing yet" : short(r.handles[0])}
                    {r.handles.length > 1 && ` +${r.handles.length - 1} more`}
                  </dd>
                </dl>
                <p className="why">{r.note ?? `If it had been public, ${r.why}`}</p>
              </div>
            ))}
          </div>
        );
      })}
      {api?.kind === "chain" && (
        <p className="judge-links">
          <a href={`${EXPLORER}/address/${api.caseContract}#events`} target="_blank" rel="noreferrer">
            Contract events
          </a>
          {lastTx && lastTx.seconds > 0 && (
            <a href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
              Latest transaction
            </a>
          )}
        </p>
      )}
    </aside>
  );
}
