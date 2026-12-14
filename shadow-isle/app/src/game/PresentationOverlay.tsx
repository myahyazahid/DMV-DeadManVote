import { useEffect, useState } from "react";
import { useCutscene } from "../cutscene/store";
import { DEMO, PITCH } from "../menu/mode";
import { useHud } from "../menu/hud";
import { useWorld } from "../world/store";
import { useGame } from "./store";
import { shots, useShot, type Shot } from "./presentation";
import { mineDone, Phase } from "./types";
import "./presentation.css";

const short = (value: string) => value.slice(0, 8) + "…" + value.slice(-6);

export function Presentation() {
  const [visible, setVisible] = useState(true);
  const [title, setTitle] = useState(false);
  const scenic = useWorld(s => s.scenic);
  const blocked = useWorld(s => !!(s.mapOpen || s.arriving || s.trip));
  const nearby = useWorld(s => s.nearby?.id);
  const film = useCutscene(s => s.active?.id);
  const immersive = useHud(s => s.immersive);
  const { cs, panel, busy, error, judgeOpen, known, evidence, digProgress, checks, api } = useGame();
  const { shot, stage, active, hash } = useShot();

  useEffect(() => {
    if (!scenic) setTitle(false);
  }, [scenic]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat ||
          (e.target as Element)?.closest?.("input,textarea,select,dialog,[contenteditable]")) return;
      if (e.code === "KeyL" || (e.code === "KeyU" && scenic)) {
        e.stopImmediatePropagation();
        if (e.code === "KeyL") setVisible(v => !v);
        else setTitle(v => !v);
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [scenic]);

  const demo = DEMO || api?.kind === "demo";
  const marker = demo && <div className="dmv-rehearsal">Local rehearsal · No FHE</div>;
  if (film === "opening" || blocked || error || judgeOpen || panel === "pause" || panel === "book" || panel === "room")
    return marker || null;
  if (scenic) return <>
    {marker}
    <div className="dmv-orbit">
      {title && <div className="dmv-signature">
        <small>Shadow Isle &nbsp; ✦ &nbsp; A confidential mystery</small>
        <strong>Dead Men Vote</strong>
        <em>Count every vote. Read none of them.</em>
        <b>Powered by Zama</b>
      </div>}
    </div>
  </>;

  if (!visible || (!immersive && !busy && !panel) || (PITCH && !shot && !panel && !nearby) || (film && !active)) return marker || null;

  const phase = cs?.phase ?? Phase.None;
  const context: Shot | null =
    panel === "file" ? (checks ? "verify" : "reveal") :
    panel === "duel" ? "duel" : panel === "bribe" ? "bribe" :
    panel === "vote" ? (phase >= Phase.Voted ? "count" : "vote") :
    panel === "lab" ? (cs?.fundAnnounced ? "accuse" : cs?.nightsDone === 3 ? "fund" : "night") :
    nearby?.startsWith("npc-") && phase === Phase.Nights ? "question" :
    nearby === "saloon" && phase === Phase.Finale ? "bribe" :
    nearby === "townhall" && phase === Phase.Finale ? "vote" :
    nearby === "sheriff" && cs && phase === Phase.Digging && mineDone(cs, evidence) ? "duel" :
    nearby?.startsWith("dig") && phase === Phase.Digging ? "dig" : null;
  const current = active ? shot : panel ? context : shot ?? context;
  const h = cs?.handles;
  const handle = current === "dig" ? h?.lastHint : current === "duel" ? h?.npcMoves[0] :
    current === "bribe" ? known.goldHandle : current === "vote" || current === "count" ? known.voteHandle :
    current === "night" || current === "fund" ? h?.fund :
    current && !["verify","reveal"].includes(current) && !(active && current === "start") ? h?.moleIdx : undefined;
  const progress = demo ? "" : digProgress?.label || stage || busy;
  const confirmed = !demo && hash && (current === shot || (shot === "vote" && current === "count"));
  const passed = checks?.filter(c => c.state === "pass").length;
  return <>
    {marker}
    <aside className="dmv-tech" data-panel={!!panel && !film} data-film={!!film} aria-live="polite">
      <div className="dmv-stamp"><b>ZAMA</b>{demo ? "Simulation" : "FHEVM   /   Ethereum Sepolia"}</div>
      {current && <section key={current}>
        <strong>{shots[current][0]}</strong>
        <p>{shots[current][2]}</p>
        <code>{shots[current][1]}</code>
        {!demo && !active && handle && !/^0x0+$/.test(handle) &&
          <small>Handle &nbsp;{short(handle)}</small>}
        {confirmed && <small>Tx confirmed &nbsp;{short(hash)}</small>}
        {current === "verify" && !active && checks &&
          <small>{passed} of {checks.length} checks passed</small>}
        {active && progress && <footer>{progress}</footer>}
      </section>}
    </aside>
  </>;
}
