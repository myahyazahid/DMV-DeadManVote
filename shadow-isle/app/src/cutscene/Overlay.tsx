import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Reaction } from "../audio/reactions";
import { narrate, useNarration } from "../audio/narration";
import { speak, TYPE_S, useSound } from "../audio/sound";
import { Portrait } from "../world/portrait";
import { useReady } from "../world/warm";
import { fill } from "./scripts";
import { begin, next, openingSeen, shotsOf, skip, useCutscene } from "./store";

const NAMES: Record<string, string> = {
  maize: "Granny Maize",
  jack: "Cinder Jack",
  fatwell: "Governor Fatwell",
  petugas: "Old poll clerk",
  rusty: "Sheriff Rusty",
  ada: "Dr. Ada Quill",
  tibbs: "Clerk Tibbs",
};
const HOLD_MS = 600;

/** Teks mengetik huruf per huruf. Langsung penuh kalau pengguna meminta gerakan dikurangi. */
export function Typed({ text, voice, speaker }: { text: string; voice?: Reaction; speaker?: string }) {
  const read = useNarration((s) => s.on);
  const sound = useSound((s) => s.on);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(text.length);
    setN(0);
    const id = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(id), k) : k + 1)), TYPE_S * 1000);
    return () => clearInterval(id);
  }, [text]);
  useLayoutEffect(() => {
    if (!sound) return;
    if (speaker && read) return narrate(text, speaker, voice);
    if (voice) return speak(voice);
  }, [text, speaker, voice, sound, read]);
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

/** Layar judul. Klik pertama di sini juga membuka izin suara browser. */
function Title({ name, tagline }: { name: string; tagline: string }) {
  const seen = openingSeen();
  const [short, long] = name.split(": ");
  const loaded = useReady((s) => s.stage && s.town);
  const [late, setLate] = useState(false); // jangan pernah menahan pemain terlalu lama
  useEffect(() => {
    const id = setTimeout(() => setLate(true), 20000);
    return () => clearTimeout(id);
  }, []);
  const ready = loaded || late;
  return (
    <div className="cut gate">
      <div className="cut-title">
        <h2 className="logo" aria-label={name}>
          <b>{short}</b>
          <i>{long}</i>
        </h2>
        <span>{tagline}</span>
        <div className="gate-buttons">
          <button disabled={!ready} onClick={() => begin()}>
            {ready ? "Play" : "Loading the island…"}
          </button>
          {seen && ready && (
            <button className="second" onClick={() => begin(true)}>
              Watch the story
            </button>
          )}
        </div>
      </div>
    </div>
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
      // tombol yang sedang difokus ditekan seperti biasa
      if (gate && (e.target as HTMLElement | null)?.closest?.("button, a, dialog")) return;
      if (gate && !useReady.getState().town) return;
      if (gate && e.code === "Enter") return begin();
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
    <div className="cut" onClick={() => next()}>
      <div className="cut-bar top" />
      <div className="cut-bar bottom" />
      {shot.fx === "flash" && <div key={`f${active.shot}`} className="cut-flash" />}
      {shot.big && (
        <div key={`b${active.shot}`} className="cut-big">
          {fill(shot.big, active.vars)}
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
