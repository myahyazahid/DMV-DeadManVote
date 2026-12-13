import { useEffect, useRef, useState } from "react";
import Extras from "../audio/Extras";
import { isPlaying, play } from "../cutscene/store";
import { useGame } from "../game/store";
import { mineDone, Phase } from "../game/types";
import { useWorld } from "../world/store";
import { useLook } from "../world/look";
import { weather } from "../world/Weather";
import { toggleHud, useHud } from "./hud";
import { Guide, Settings } from "./Title";
import { preferences } from "./preferences";
import "./hud.css";

function Pause() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState<"Paused" | "Settings" | "How to play">("Paused");
  const immersive = useHud(s => s.immersive);
  const { setPanel } = useGame.getState();
  const resume = () => setPanel(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} className="title-dialog pause-panel" aria-labelledby="pause-heading"
    onKeyDown={e => {
      if (page !== "Paused" || e.repeat || e.ctrlKey || e.metaKey || e.altKey ||
          document.querySelector(".credits[open]")) return;
      if (!["KeyN","KeyM","KeyZ"].includes(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "KeyN") return setPanel("book");
      if (e.code === "KeyM") useWorld.getState().setMapOpen(true);
      else toggleHud();
      resume();
    }}
    onCancel={e => {
      e.preventDefault();
      if (page === "Paused") resume();
      else setPage("Paused");
    }}>
    <h2 id="pause-heading">{page}</h2>
    {page === "Paused" ? <div className="pause-links">
      <button onClick={resume}>Resume <kbd>Q</kbd></button>
      <button onClick={() => setPanel("book")}>Case journal <kbd>N</kbd></button>
      <button onClick={() => { useWorld.getState().setMapOpen(true); resume(); }}>World map <kbd>M</kbd></button>
      <button onClick={() => { toggleHud(); resume(); }}>{immersive ? "Show HUD" : "Immersive mode"} <kbd>Z</kbd></button>
      <button onClick={() => setPage("How to play")}>How to play</button>
      <button onClick={() => setPage("Settings")}>Settings</button>
      <Extras creditsOnly/>
      <button onClick={() => {
        useHud.setState({immersive:false});
        void play("opening", {resume:"1"});
        resume();
      }}>Main menu</button>
    </div> : <>
      {page === "Settings" ? <Settings/> : <Guide/>}
      <button onClick={() => setPage("Paused")}>Back</button>
    </>}
  </dialog>;
}

export function MenuButton({ time }: { time: string }) {
  const paused = useGame(s => s.panel === "pause");
  const busy = useGame(s => !!s.busy);
  const sky = weather(s => s.sky);
  const setPanel = useGame(s => s.setPanel);
  const locked = useLook(s => s.locked);
  const [hint, setHint] = useState(true);
  const here = useWorld(s => s.location);
  const mineTip = useGame(s => s.cs?.phase !== Phase.Digging ? "M to travel" :
    mineDone(s.cs, s.evidence) ? "M for Dusty Hollow · Meet Rusty" : "E to dig · N to review clues");
  const tip = {
    dusty: "WASD move · Click to look · C recenter",
    mine: mineTip,
    pier: "E to interact · M to travel",
    valley: "V for detective lens · N for notes",
  }[here];
  useEffect(() => {
    setHint(true);
    const id = setTimeout(() => setHint(false), 5500);
    return () => clearTimeout(id);
  }, [locked, here]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(), g = useGame.getState();
      if (g.panel === "pause") {
        if (e.code === "KeyQ" && !e.repeat && !e.ctrlKey && !e.metaKey && !document.querySelector(".credits[open]")) {
          setPanel(null);
          e.stopImmediatePropagation();
        }
        return;
      }
      if (!["KeyQ","KeyZ"].includes(e.code) || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
          (e.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable]") ||
          isPlaying() || w.scenic || w.talk || w.mapOpen || w.digging || g.panel || g.judgeOpen || g.busy || g.error) return;
      if (e.code === "KeyQ") setPanel("pause");
      else toggleHud();
    };
    window.addEventListener("keydown",key,true);
    return () => window.removeEventListener("keydown",key,true);
  }, [setPanel]);
  return <>
    <div className="hud-corner chrome">
      <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={time === "night"
        ? "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"
        : "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"}/></svg>
        {time}{sky !== "clear" && " · " + sky}
      </span>
      <button aria-label="Pause game (Q)" aria-keyshortcuts="Q" title="Pause (Q)" disabled={busy} onClick={() => setPanel("pause")}>
        <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>
    {hint && <div className="hud-coach chrome">{locked ? "Esc releases mouse" : tip} · Q pause · Z hide HUD</div>}
    {paused && <Pause/>}
  </>;
}

export function HudFrame({ children }: { children: React.ReactNode }) {
  const immersive = useHud(s => s.immersive);
  const { scale, opacity, reduced } = preferences();
  const [state, set] = useState("active");
  useEffect(() => {
    let timer = 0, last = 0, running = false;
    const wake = (e?: Event) => {
      const now = performance.now();
      if (e?.type === "mousemove" && now-last < 350) return;
      last = now;
      if (e instanceof KeyboardEvent && e.code.startsWith("Shift")) running = e.type === "keydown";
      if (e?.type === "blur") running = false;
      set(running ? "running" : "active");
      clearTimeout(timer);
      timer = window.setTimeout(() => set(running ? "running" : "idle"), 6500);
    };
    const events = ["mousemove","pointerdown","keydown","keyup","blur"];
    events.forEach(type => window.addEventListener(type,wake));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach(type => window.removeEventListener(type,wake));
    };
  }, []);
  return <div className="hud-frame" data-mode={immersive ? "immersive" : state} data-reduced={reduced}
    style={{"--hud-size":scale,"--hud-alpha":opacity} as React.CSSProperties}>{children}</div>;
}
