import "./tour.css";
import { preferences } from "../menu/preferences";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Reaction } from "../audio/reactions";
import { useDialogue } from "../audio/narration";
import { TYPE_S } from "../audio/sound";
import { Portrait } from "../world/portrait";
import { Title } from "../menu/Title";
import { fill } from "./scripts";
import { next, shotsOf, skip, useCutscene } from "./store";

function Count({score}:{score:string}){
 const [step,set]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>set(n=>Math.min(21,n+1)),70);return ()=>clearInterval(timer)},[]);
 const [a,b]=score.split(" : ").map(Number);
 const left=Math.round(step*a/(a+b));
 return <>{step===21?score:left+" : "+(step-left)}</>
}
const NAMES: Record<string, string> = {
  william: "Detective William",
  maize: "Granny Maize",
  jack: "Cinder Jack",
  fatwell: "Governor Fatwell",
  petugas: "Old poll clerk",
  rusty: "Sheriff Rusty",
  ada: "Dr. Ada Quill",
  tibbs: "Clerk Tibbs",
};
const HOLD_MS = 600;

/** Tampilkan satu baris saat suara mulai. Efek ketik hanya untuk dialog tanpa suara. */
export function Typed({ text, voice, speaker }: { text: string; voice?: Reaction; speaker?: string }) {
  const [n, setN] = useState(0);
  const reveal = useCallback(() => setN(text.length), [text]);
  const voiced = useDialogue(text, speaker, voice, undefined, reveal);
  useEffect(() => {
    if (preferences.getState().reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal();
    if (voiced) {
      // Keep subtitles readable even when loading stalls or local speech is unavailable.
      const timeout = window.setTimeout(reveal, 200);
      return () => clearTimeout(timeout);
    }
    setN(0);
    const id = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(id), k) : k + 1)), TYPE_S * 1000);
    return () => clearInterval(id);
  }, [text, voiced, reveal]);
  // sisa huruf tetap ada tapi transparan, supaya kotak dialog tidak berubah ukuran
  return (
    <p aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span aria-hidden className="ghosted">
        {text.slice(n)}
      </span>
    </p>
  );
}

/** Kamera terbang dari atas bukit ke belakang pemain, lalu game dimulai. */
export function Arrival() {
  return (
    <div className="cut arrival">
      <div className="cut-bar top" />
      <div className="cut-bar bottom" />
      <div className="cut-line narrator">
        <Typed speaker="narrator" voice="welcome" text="Welcome to Dusty Hollow. The count begins with you." />
      </div>
    </div>
  );
}

/** Lapisan 2D cutscene: letterbox, dialog, teks besar, dan tombol lewati. */
export function Overlay() {
  const active = useCutscene((s) => s.active);
  const reduced = preferences(s => s.reduced);
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const on = active !== null;

  // ketuk Spasi = lanjut, tahan Spasi = lewati
  useEffect(() => {
    if (!on) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    const stop = () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      setHolding(false);
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") return skip();
      const a = useCutscene.getState().active;
      const gate = a && shotsOf(a.id)[a.shot].gate;
      if (gate) return;
      if (e.code !== "Space") return;
      e.preventDefault();
      if (e.repeat || timer.current) return;
      setHolding(true);
      timer.current = setTimeout(() => {
        stop();
        skip();
      }, HOLD_MS);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code !== "Space" || !timer.current) return;
      stop();
      next();
    };
    addEventListener("keydown", onDown);
    addEventListener("keyup", onUp);
    return () => {
      stop();
      removeEventListener("keydown", onDown);
      removeEventListener("keyup", onUp);
    };
  }, [on]);

  if (!active) return null;
  const shot = shotsOf(active.id)[active.shot];
  if (shot.gate) return <Title name={shot.title!.name} tagline={shot.title!.tagline} />;
  const text = shot.line && fill(shot.line.text, active.vars);
  const waiting = shot.hold && !active.released;
  return (
    <div className="cut" data-tour={shot.tour?.id} data-reduced={reduced} onClick={() => next()}>
      {shot.tour?.id === "roll" && <aside className="case-paper">
        <b>Town Hall　 /　 1882</b><h2>Voter register</h2>
        {["R. Nails", "Ezra Pike", "D. Crane"].map(name =>
          <div key={name} data-mark={name === "Ezra Pike"}>{name}<strong>VOTED</strong></div>)}
      </aside>}
      {shot.tour?.id === "william" && <aside className="case-paper notes">
        <b>Detective William</b><h2>The dead voters</h2>
        <div>Who voted for Ezra?</div><div>Where’s the evidence?</div><div>Who can I trust?</div>
      </aside>}
      {shot.tour?.id === "sunset" && <aside className="case-paper">
        <b>Detective William　 /　 Final report</b><h2>The dead voters</h2>
        <div>Ezra Pike<strong>{active.vars.registry}</strong></div>
        <div>Boxes recovered<strong>{active.vars.boxes} / 3</strong></div>
        <div>Insider<strong>{active.vars.insider}</strong></div>
      </aside>}
      {shot.tour?.id === "clerk" && active.shot === shotsOf(active.id).length - 1 &&
        <div className="mine-lead">Investigate Old Ruby Mine</div>}
      <div className="cut-bar top" />
      <div className="cut-bar bottom" />
      {active.id === "fiveKeepers" && !shot.big &&
        <div className="zama-stage">ZAMA FHE · {active.shot === 0 ? "Sealed ballots" : "Adding encrypted votes"}</div>}
      {(active.id === "endingMaize" || active.id === "endingFatwell") && shot.fx === "fireworks" &&
        <div className="zama-finale"><b>Zama FHE</b>Every vote counted. Every choice private.</div>}
      {shot.fx==="fireworks"&&!reduced&&<div className="confetti" aria-hidden>{Array.from({length:18},(_,i)=><i key={i} style={{left:(i*37%100)+"%",background:["#ecc078","#3f9583","#db8356","#fff4c0"][i%4],animationDelay:(i%8)*.19+"s"}}/>)}</div>}
      {shot.fx === "flash" && <div key={`f${active.shot}`} className="cut-flash" />}
      {shot.big && (
        <div key={`b${active.shot}`} className="cut-big">
          {active.id==="fiveKeepers"?<Count score={fill(shot.big,active.vars)}/>:fill(shot.big, active.vars)}
        </div>
      )}
      {shot.title && (
        <div className="cut-title">
          <strong>{shot.title.name}</strong>
          <span>{shot.title.tagline}</span>
        </div>
      )}
      {text && (
        <div className={`cut-line${shot.line?.who ? "" : " narrator"}`} aria-live="polite">
          {shot.line?.who && <Portrait who={shot.line.who} size={76} />}
          <div>
            {shot.line?.who && <strong>{NAMES[shot.line.who] ?? shot.line.who}</strong>}
            <Typed key={active.shot} text={text} speaker={shot.line?.who ?? "narrator"} voice={shot.line?.voice === "outcome" ? active.vars.reaction : shot.line?.voice} />
          </div>
        </div>
      )}
      {waiting && (
        <div className="cut-wait" role="status">
          <span className="spinner" />
          {shot.hold!.wait}
        </div>
      )}
      <button
        className={`cut-skip${holding ? " holding" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        {active.skipping ? (
          "Finishing the transaction"
        ) : (
          <>
            Skip scene <kbd>hold Space</kbd>
          </>
        )}
      </button>
    </div>
  );
}
