import { useEffect, useRef, useState } from "react";
import Extras from "../audio/Extras";
import { toggleNarration, useNarration } from "../audio/narration";
import { sfx, toggleSound, useSound } from "../audio/sound";
import { begin, openingSeen, useCutscene } from "../cutscene/store";
import { useGame } from "../game/store";
import { mineDone, Phase } from "../game/types";
import { chooseQuality, presets, useLightMode } from "../world/quality";
import { useReady } from "../world/warm";
import { changeMode, DEMO, deployed, pendingStart, PRESENTATION } from "./mode";
import { preferences } from "./preferences";
import "./title.css";

export function Settings() {
  const prefs = preferences();
  const quality = useLightMode(s => s.quality);
  const sound = useSound(s => s.on);
  const voice = useNarration(s => s.on);
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [error, setError] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  return <>
    <label>Sound<input type="checkbox" checked={sound} onChange={toggleSound}/></label>
    <label>English voices<input type="checkbox" checked={voice} onChange={toggleNarration}/></label>
    {([["master", "Master volume"], ["music", "Music"], ["effects", "Effects & ambience"], ["sensitivity", "Mouse sensitivity"]] as const).map(([key, label]) =>
      <label key={key}>{label}
        <input type="range" min={key === "sensitivity" ? 0.25 : 0} max={key === "sensitivity" ? 2 : 1}
          step={0.05} value={prefs[key]} onChange={e => preferences.setState({ [key]: e.target.valueAsNumber })}/>
        <output>{Math.round(prefs[key] * 100)}%</output>
      </label>)}
    {(["scale","opacity"] as const).map(key => <label key={key}>
      {key === "scale" ? "HUD size" : "HUD opacity"}
      <input type="range" min={key === "scale" ? .75 : .5} max={key === "scale" ? 1.3 : 1}
        step={.01} value={prefs[key]} onChange={e => preferences.setState({[key]:e.target.valueAsNumber})}/>
      <output>{Math.round(prefs[key]*100)}%</output>
    </label>)}
    <label>Graphics<select value={quality} onChange={e => chooseQuality(presets[e.target.selectedIndex])}>
      {presets.map(q => <option key={q}>{q}</option>)}
    </select></label>
    <label>Reduce camera motion<input type="checkbox" checked={prefs.reduced}
      onChange={e => preferences.setState({ reduced: e.target.checked })}/></label>
    {document.fullscreenEnabled && <label>Fullscreen<input type="checkbox" checked={full}
      onChange={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => setError(true))}/></label>}
    {error && <p role="alert">Your browser blocked fullscreen.</p>}
  </>;
}

export function Guide() {
  return <>
    <p>As Detective William, search Old Ruby Mine for 3 evidence boxes in 12 digs. Click the mission card for your checklist. Yellow marks the main lead, blue marks optional activities, and ✓ means completed.</p>
    <p>Finish three rounds with Rusty, interview one suspect per night in Willow Valley, then vote at Town Hall. Burned ballots are optional collectibles.</p>
    <dl>
      <dt>W A S D</dt><dd>Move. Hold Shift to sprint or X to walk.</dd>
      <dt>Mouse</dt><dd>Click to capture. Orbit freely, scroll to zoom.</dd>
      <dt>Right click</dt><dd>Hold to focus and strafe on foot.</dd>
      <dt>C / Middle</dt><dd>Center the camera behind you.</dd>
      <dt>H</dt><dd>Call, mount or leave Clover. W/S ride or brake, A/D steer.</dd>
      <dt>E</dt><dd>Talk, inspect or dig</dd>
      <dt>Q</dt><dd>Pause and menus. Esc releases the mouse.</dd>
      {PRESENTATION && <><dt>L</dt><dd>Toggle Zama captions</dd><dt>P / U</dt><dd>Orbit camera / toggle film title during orbit</dd></>}
      <dt>Z</dt><dd>Toggle immersive mode</dd>
      <dt>J</dt><dd>Judge's Eye / case privacy</dd>
      <dt>H / B</dt><dd>Call or mount Clover / feed on foot</dd>
      <dt>G / I</dt><dd>Street events / enter buildings</dd>
      <dt>P / O</dt><dd>Photo mode / save a photo</dd>
      <dt>M</dt><dd>Open the travel map</dd>
      <dt>N / V</dt><dd>Notes / detective lens</dd>
      <dt>Space</dt><dd>Jump. During a scene, advance or hold to skip.</dd>
    </dl>
    <h3>How privacy works</h3>
    <p>On Sepolia, Zama FHE lets the contract tally encrypted ballots. The result is public. Your individual vote stays sealed.</p>
    <p>Local Demo simulates the case without encryption or transactions. Progress lasts for this tab session.</p>
  </>;
}

export function Title({ name, tagline }: { name: string; tagline: string }) {
  const [short, long] = name.split(": ");
  const [panel, setPanel] = useState<"Settings" | "How to play" | "New game">("Settings");
  const dialog = useRef<HTMLDialogElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const loaded = useReady(s => s.stage && s.town);
  const [late, setLate] = useState(false);
  const cs = useGame(s => s.cs);
  const api = useGame(s => s.api);
  const reduced = preferences(s => s.reduced);
  const restoring = !cs && (DEMO || !!api || !!localStorage.getItem("shadowisle.burner.v1"));
  const phase = cs?.phase ?? Phase.None;
  const saved = phase !== Phase.None;
  const evidence = useGame(s => s.evidence);
  const chapter = cs?.phase === Phase.Digging && mineDone(cs, evidence) ? "Sheriff's office"
    : cs?.phase === Phase.Voted && cs.electionRecorded ? "Case File"
    : ["", "Old Ruby Mine", "Investigation", "Election day", "Ballots cast", "Free roam"][phase];
  const seen = openingSeen();
  const resume = useCutscene(s => !!s.active?.vars.resume);
  const ready = (loaded || late) && !restoring;

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 20000);
    const key = (e: KeyboardEvent) => {
      if (e.repeat || document.querySelector("dialog[open]")) return;
      if (resume && e.code === "Escape") return begin(false);
      if (e.target !== document.body) return;
      if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        primary.current?.click();
      }
    };
    window.addEventListener("keydown", key);
    return () => { clearTimeout(timer); window.removeEventListener("keydown", key); };
  }, [resume]);

  function show(next: typeof panel) {
    setPanel(next);
    dialog.current?.showModal();
  }
  function enter(fresh: boolean, replay = false) {
    pendingStart.current = fresh;
    begin(replay || (fresh && !seen));
  }
  return <div className="cut gate title-screen" data-reduced={reduced}
    onClick={e => { if ((e.target as Element).closest("button")) sfx("stamp"); }}
    onPointerOver={e => { if ((e.target as Element).matches("button")) sfx("click"); }}>
    <div className="title-layout">
      <div className="title-brand">
        <h2 aria-label={name}><b>{short}</b><span>{long}</span></h2>
        <p>{tagline}</p>
        <div className="zama-credit"><strong>ZAMA FHE</strong></div>
      </div>
      <nav aria-label="Main menu">
        {saved && <small>Case #{cs?.caseNumber} · {chapter}</small>}
        <button ref={primary} className="title-primary" disabled={!ready}
          onClick={() => enter(!saved && !resume)}>
          {!ready ? restoring ? "Checking case…" : "Loading the island…" : resume ? "Resume" : saved ? "Continue" : DEMO ? "New game" : "Start on Sepolia"}
        </button>
        {resume && !saved && <button onClick={() => enter(true)}>{DEMO ? "New game" : "Start on Sepolia"}</button>}
        {phase === Phase.Revealed && <button disabled={!ready} onClick={() => show("New game")}>New game</button>}
        <button onClick={() => show("How to play")}>How to play</button>
        <button onClick={() => show("Settings")}>Settings</button>
        {seen && <button disabled={!ready} onClick={() => enter(false, true)}>Replay story</button>}
        <Extras creditsOnly/>
      </nav>
      <footer>
        <select aria-label="Game mode" value={DEMO ? "demo" : "chain"} onChange={e => changeMode(e.target.value === "demo")}>
          <option value="demo">Local Demo</option>
          <option disabled={!deployed} value="chain">Sepolia{!deployed && " (unavailable)"}</option>
        </select>
        <span>{PRESENTATION && "Presentation · "}{DEMO ? "No FHE · This tab only" : "Zama FHE · Testnet"}</span>
        {restoring && late && <button onClick={() => location.reload()}>Retry connection</button>}
        <p className="testnet-disclaimer">This project is not audited, endorsed or operated by Zama. Use at your own risk.</p>
      </footer>
    </div>
    <dialog ref={dialog} aria-labelledby="menu-panel" className="title-dialog">
      <h2 id="menu-panel">{panel}</h2>
      {panel === "Settings" ? <Settings/> : panel === "How to play" ? <Guide/> : <>
        <p>Leave free roam and start a new case{DEMO ? " in this tab" : " on Sepolia"}?</p>
        <button onClick={() => enter(true)}>Start new case</button>
      </>}
      <button onClick={() => dialog.current?.close()}>Back</button>
    </dialog>
  </div>;
}
