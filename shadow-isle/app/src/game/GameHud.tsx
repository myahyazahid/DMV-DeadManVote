import { Tracker, Tools } from "../menu/CaseTools";
import {foundTone} from "../audio/sound";
import {play} from "../cutscene/store";
import { useEffect,useRef,useState } from "react";
import { DIG_TIMEOUT } from "./dig";
import { EXPLORER } from "../config";
import { useWorld } from "../world/store";
import {bindCase,book,nextTownClue} from "../world/casebook";
import { isPlaying } from "../cutscene/store";
import { JudgePanel } from "./JudgePanel";
import { GamePanels } from "./Panels";
import { objective, useGame } from "./store";
import { MAX_DIGS, Phase } from "./types";
import { mission } from "./mission";

function DigStatus({ step, label, since }: { step: number; label: string; since: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <>
    <small>{step}/5 · {label}</small>
    <div className="dig-meter" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < step ? "lit" : ""} />)}
      <span aria-live="off">{Math.max(0, Math.floor((now - since) / 1000))} / {DIG_TIMEOUT / 1000}s</span>
    </div>
  </>;
}

function LensHint() {
  const location = useWorld(s => s.location);
  const nearby = useWorld(s => s.nearby?.id);
  const clue = book(s => nextTownClue(s.notes.leads));
  const tail = book(s => s.tail);
  const canFollow = useGame(s => s.cs?.phase === Phase.Nights && s.cs.nightsDone > 0);
  let hint = "No active trail here · N for notes";
  if (location === "dusty") hint = clue ? "Optional · " + clue.hint : "Town clues logged · N for notes";
  if (location === "valley" && canFollow) {
    hint = tail !== null ? "Stay within 11 m of the suspect" :
      nearby?.startsWith("npc-") ? "T · Follow this suspect" : "Optional · Approach a suspect to follow them";
  }
  return <div className="lens-hint chrome" role="status">
    <small>Detective lens · V to close</small>{hint}
  </div>;
}

/** HUD kasus di atas dunia 3D: tujuan, bukti, tombol Mulai Kasus, status transaksi, panel bab. */
export function GameHud({ onStart, canStart, note }: { onStart: () => void; canStart: boolean; note?: string }) {
  const { api, cs, evidence, busy, lastTx, known, setPanel, file, reveal, error, retry, dismissError } = useGame();

  const lens=book(s=>s.lens);
  useEffect(()=>{bindCase(["dmv.notes",api?.kind,api?.address,cs?.caseNumber??0].join("."))},[api,cs?.caseNumber]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      const w=useWorld.getState(),g=useGame.getState();
      if(e.code!=="KeyN"||e.repeat||w.mapOpen||w.scenic||w.talk||g.busy||g.judgeOpen||isPlaying()|| (e.target as HTMLElement)?.closest?.("textarea,input,select"))return;
      if(!g.panel||g.panel==="book")g.setPanel(g.panel?null:"book");
    };
    addEventListener("keydown",key);return()=>removeEventListener("keydown",key);
  },[]);
  const digging = useWorld((s) => s.digging);
  const progress = useGame(s => s.digProgress);
  const pending = api?.pendingDig?.();

  // warna grid tambang ikut hasil dekripsi petunjuk
  useEffect(() => {
    useWorld.setState({ cellHints: known.cells,dugCells:Object.fromEntries(Object.keys(known.cells).map(k=>[k,true])) });
  }, [known.cells]);
  // Esc menutup panel game
  useEffect(() => {
    useWorld.setState({ onEscape: () => useGame.getState().setPanel(null) });
    return () => useWorld.setState({ onEscape: undefined });
  }, []);

  const phase = cs?.phase ?? Phase.None;
  const task = mission(cs, evidence, known.bribeDeclined);
  const prev = useRef({ chapter: task.chapter, id: cs?.caseNumber });
  useEffect(() => {
    if (busy) return;
    const old = prev.current;
    prev.current = { chapter: task.chapter, id: cs?.caseNumber };
    if (!cs || old.id !== cs.caseNumber || old.chapter === task.chapter) return;
    foundTone();
    // The duel and election panels show the next step alongside the score.
    if (phase === Phase.Finale) {
      useWorld.getState().showToast(`${known.accused?.correct ? "Correct · +2 evidence" : "Evidence unchanged"} · Chapter complete · M for Dusty Hollow`);
    } else if (phase === Phase.Revealed) {
      useWorld.getState().showToast("Case closed · Free roam");
    }
  }, [busy, cs, phase, task.chapter, known.accused]);
  return (
    <>
      <Tools />
      {lens && <LensHint />}
      <Tracker>
        <div className="objective">{objective(cs, evidence)}</div>
        {cs && phase !== Phase.None && (
          <div className="stats">
            Case #{cs.caseNumber} · Evidence {evidence ?? "?"} · Digs {cs.digsUsed}/{MAX_DIGS}
            {known.gold && ` · GOLD ${known.gold}`}
          </div>
        )}
        <div className="row">
          {(phase === Phase.None || phase === Phase.Revealed) && (
            <button disabled={!!busy || !canStart} onClick={onStart}>
              {phase === Phase.None ? "Start Case" : "New case"}
            </button>
          )}
          {cs?.electionRecorded&&<button disabled={!!busy} onClick={()=>void play("farewell")}>Sail away · Credits</button>}
          {phase >= Phase.Voted && !cs?.electionRecorded && (
            <button disabled={!!busy} onClick={() => void useGame.getState().finishElection()}>Record result</button>
          )}
          {cs?.electionRecorded && (
            <button className="ghost" disabled={!!busy} onClick={() => (file ? setPanel("file") : reveal())}>
              {phase === Phase.Revealed ? "Case File" : "Open the Case File"}
            </button>
          )}
        </div>
        {cs?.electionRecorded && phase === Phase.Voted && <div className="handle">Opening the file makes the case secrets public.</div>}
        {note && <div className="handle">{note}</div>}
        {lastTx && api?.kind === "chain" && lastTx.seconds > 0 && (
          <a className="handle" href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
            Last transaction · {lastTx.seconds.toFixed(1)} s
          </a>
        )}
      </Tracker>
      {busy && (
        <div className={`hud-busy${digging ? " low" : ""}`} role="status">
          <div className="spinner" />
          <div>
            {busy}
            {progress ? <DigStatus {...progress} /> :
              <small>{api?.kind==="demo"?"Local rehearsal · No transaction": "William is waiting for the sealed reply."}</small>}
          </div>
        </div>
      )}
      {error && !busy && (
        <div className="hud-error" role="alert">
          <strong>{pending ? `Checking square (${pending.x},${pending.y})` : cs && phase >= Phase.Voted && !cs.electionRecorded ? "Vote saved · Count pending" : "That did not go through"}</strong>
          <p>{error}</p>
          {pending?.hash && <p><a href={`${EXPLORER}/tx/${pending.hash}`} target="_blank" rel="noreferrer">View transaction ↗</a></p>}
          {retry && <button onClick={retry}>{pending ? "Check result" : "Try again"}</button>}
          <button className="ghost" onClick={dismissError}>
            Dismiss
          </button>
        </div>
      )}
      <GamePanels />
      <JudgePanel />
    </>
  );
}
