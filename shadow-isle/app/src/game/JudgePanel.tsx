import { useWorld } from "../world/store";
import { Toolkit } from "../menu/Toolkit";
import { sfx } from "../audio/sound";
import { useEffect, useState } from "react";
import { zeroHash, type Hex } from "viem";
import { EXPLORER } from "../config";
import { isPlaying } from "../cutscene/store";
import { useGame, type Known } from "./store";
import { duelScore } from "./mission";
import { NPC_NAMES, Phase, type CaseFile, type CaseState } from "./types";

const CLUES = ["cold", "warm", "hot", "FOUND"];
const DUEL_RESULT = ["draw", "you won", "Rusty won"];
const MOVES = ["Shoot", "Dodge", "Reload"];

type Access = "sealed" | "you" | "public";
/** `why` = yang rusak kalau nilainya publik. `note` = penjelasan untuk nilai yang memang dibuka. */
type Row = { name: string; access: Access; you: string; handles: Hex[]; why?: string; note?: string };

const GROUPS: { access: Access; title: string; note: string }[] = [
  { access: "sealed", title: "Sealed", note: "The case contract can compute with these values without publishing them." },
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
      name: "Duel outcome", access:"you", handles:[h.duelWon],
      you:known.duelWon === undefined ? "Not saved here" : duelScore(known.duel, known.duelWon).outcome,
      why:"everyone could see your result.",
    },
    {
      name: "Your ballot",
      access: "sealed",
      you: cs.phase < Phase.Voted ? "Not cast yet" : "Cast. Choice hidden",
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
      note: "Only the threshold is announced before the case opens.",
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
  return rows.filter((r) => (r.name === "Your ballot" && cs.phase >= Phase.Voted) || (r.handles.length > 0 && r.handles.some((x) => x !== zeroHash)));
}

/** Panel Mata Juri (tombol J): apa yang rahasia, siapa yang bisa baca, dan ciphertext aslinya. */
export function JudgePanel() {
  const { judgeOpen, setJudge } = useGame();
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
  return <Toolkit kind="cipher" close={()=>setJudge(false)}><Cipher/></Toolkit>;
}

function Handle({value}:{value:string}) {
  const [label,set]=useState("Copy");
  return <div className="cipher-id"><code>{value}</code><button onClick={async()=>{
    try {await navigator.clipboard.writeText(value);set("Copied")} catch {set("Select manually")}
  }}>{label}</button></div>;
}

function Cipher(){
  const {cs,known,file,evidence,api,lastTx,checks,busy,verify}=useGame();
  const [page,go]=useState("Records");
  const [chosen,pick]=useState("");
  const [technical,toggle]=useState(false);

  const rows = cs && cs.phase !== Phase.None ? rowsFor(cs, known, file, evidence) : [];
  const demo=api?.kind==="demo";
  const selected=rows.find(r=>r.name===chosen)??rows[0];
  const events=cs?.phase ? [
    "Case #"+cs.caseNumber+" opened · locations and insider sealed",
    cs.digsUsed>0 && cs.digsUsed+" digs recorded",
    Object.keys(known.cells).length>0 && "Private dig clues received",
    known.duel.length>0 && known.duel.length+" private duel results received",
    cs.nightsDone>0 && cs.nightsDone+" nightly deposits processed",
    known.clues.length>0 && known.clues.length+" interrogation clues received",
    cs.fundAnnounced && "Fund threshold released",
    known.accused && "Accusation result received",
    cs.phase>=Phase.Voted && "Ballot submitted · totals released for decryption",
    cs.electionRecorded && "Election tally recorded",
    cs.phase===Phase.Revealed && "Case file released",
  ].filter(Boolean):[];
  const result=cs?.electionRecorded ? [cs.maizeVotes,cs.fatwellVotes] : known.tally ? [known.tally.maize,known.tally.fatwell] : null;
  return <>
    <header><div className="iris" aria-hidden="true"><i/></div>
      <div><small>SHADOW INK  /  {demo?"LOCAL SIMULATION":"SEPOLIA"}</small><h2>Judge’s Eye</h2></div>
    </header>
    {demo && <p className="sim">Demo records are simulated. No encryption or blockchain transactions.</p>}
    <nav>{["Records","How it works","Activity","Compare"].map(p=><button key={p} aria-pressed={p===page} onClick={()=>{go(p);sfx("click")}}>{p}</button>)}</nav>
    <div className="machine" key={page}>
      {page==="Records" && <>
        <div className="vaults">{GROUPS.map(g=>{
          const list=rows.filter(r=>r.access===g.access);
          return <button key={g.access} disabled={!list.length} data-access={g.access} aria-pressed={selected?.access===g.access}
            onClick={()=>{pick(list[0].name);sfx("key")}}>{g.title} <b>{list.length}</b></button>;
        })}</div>
        {!selected ? <p>Start a case to see its records.</p> :
        <div className="cipher-grid">
          <div>{rows.filter(r=>r.access===selected.access).map(r=>
            <button key={r.name} aria-pressed={selected===r} onClick={()=>{pick(r.name);sfx("click")}}>{r.name}</button>)}</div>
          <article key={selected.name}>
            <button className="view-switch" onClick={()=>toggle(!technical)}>{technical?"Player view":"Technical view"}</button>
            <small>{GROUPS.find(g=>g.access===selected.access)?.title}</small>
            <h3>{selected.name}</h3><strong>{selected.you || "Unavailable"}</strong>
            <p>{GROUPS.find(g=>g.access===selected.access)?.note}</p>
            <p>{selected.note ?? (selected.access==="public" ? "Released when the case closed." : "If this were public, "+selected.why)}</p>
            {technical && <>
              <h4>{demo?"Simulated handles":"Ciphertext handles"}</h4>
              {selected.handles.filter(v=>v!==zeroHash).map((v,i)=><Handle key={v+i} value={v}/>)}
              {!selected.handles.length && <p>No handle saved on this device.</p>}
              {api && !demo && <><h4>Case contract</h4><Handle value={api.caseContract}/>
                <a target="_blank" rel="noreferrer" href={EXPLORER+"/address/"+api.caseContract+"#events"}>Contract events ↗</a>
                {lastTx && lastTx.hash!==zeroHash && <><Handle value={lastTx.hash}/><a target="_blank" rel="noreferrer" href={EXPLORER+"/tx/"+lastTx.hash}>Latest transaction ↗</a></>}</>}
              <h4>Case file checks</h4>
              {file && <button disabled={!!busy} onClick={()=>void verify()}>Verify this case</button>}
              {busy && <p role="status">{busy}</p>}
              {checks?.map(c=><p key={c.label}><b>{c.state.toUpperCase()} · {c.label}</b> {c.detail}</p>) ?? <p>No verification run. Open the revealed Case File first.</p>}
            </>}
          </article>
        </div>}
      </>}
      {page==="How it works" && <div className="flow">
        <h3>How the island counts votes</h3>
        <div>Individual ballots <b>▣　▣　▣　▣</b></div>
        <i>↓</i><div>Encrypted tally <b>Zama FHE</b></div><i>↓</i>
        <div>Public totals <b>{result?"Maize "+result[0]+" · Fatwell "+result[1]:"Awaiting results"}</b></div>
        <p>The contract adds encrypted votes. The totals can be decrypted together while each ballot stays sealed.</p>
      </div>}
      {page==="Activity" && <><h3>Case milestones</h3><p>Reconstructed from this case and locally saved results.</p>
        <ol>{events.map((v,i)=><li key={i}>{v}</li>)}</ol>{!events.length && <p>No case yet.</p>}</>}
      {page==="Compare" && <table><thead><tr><th>Record</th><th>Public plaintext</th><th>Case access now</th></tr></thead>
        <tbody>{rows.map(r=><tr key={r.name}><td>{r.name}</td><td>Visible</td><td data-access={r.access}>{GROUPS.find(g=>g.access===r.access)?.title}</td></tr>)}</tbody></table>}
    </div>
  </>;
}
