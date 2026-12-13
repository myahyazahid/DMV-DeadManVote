import { useEffect, useState } from "react";
import { sfx } from "../audio/sound";
import { useGame } from "../game/store";
import { mission } from "../game/mission";
import { LOCATIONS, useWorld } from "../world/store";
import { book } from "../world/casebook";

export function Tracker({ children }: {children: React.ReactNode}) {
  const cs = useGame(s => s.cs);
  const demo = useGame(s => s.api?.kind === "demo");
  const count = useGame(s => s.evidence);
  const [open, set] = useState(false);
  const here = useWorld(s => s.location);
  const declined = useGame(s => s.known.bribeDeclined);
  const task = mission(cs, count, declined);
  const away = task.area && here !== task.area ? LOCATIONS[task.area].name : null;
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") set(false); };
    const outside = (e: Event) => {
      if (!(e.target as Element)?.closest?.(".mission")) set(false);
    };
    addEventListener("pointerdown", outside);
    addEventListener("keydown",close);
    return () => {removeEventListener("keydown",close); removeEventListener("pointerdown", outside);};
  }, [open]);
  return <div className="mission chrome">
    <button className="mission-toggle" aria-expanded={open} onClick={() => {set(!open); sfx("page");}}>
      <small>{task.chapter} · {demo ? "Demo" : "Sepolia"} <i>{open ? "−" : "+"}</i></small>
      <strong aria-live="polite">{away ? "M · Travel to " + away : task.goal}</strong>
      {task.progress && <span className="evidence">{task.progress}</span>}
      <span className="mission-tip">{away ? task.goal : task.tip}</span>
      {task.optional && <span className="side-goal">◆ Optional · {task.optional}</span>}
    </button>
    {open && <div className="mission-detail">
      <ol className="mission-steps">
        {task.steps.map((step, i) => <li key={step} aria-current={i === task.current ? "step" : undefined}>
          <span aria-hidden="true">{i < task.current ? "✓" : i === task.current ? "➜" : "🔒"}</span>{step}
        </li>)}
      </ol>
      {children}
    </div>}
  </div>;
}

const tools = [
  ["N", "Case journal", "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1"],
  ["V", "Detective lens", "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10q0-3 3-3"],
  ["J", "Judge’s Eye", "M2 12Q12-3 22 12 12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0"],
] as const;

export function Tools() {
  const lens = book(s => s.lens);
  const leads = book(s => s.notes.leads.length);
  const panel = useGame(s => s.panel);
  const active = useGame(s => !!s.cs?.phase);
  const [read, setRead] = useState(leads);
  useEffect(() => { if (panel === "book" || leads < read) setRead(leads); }, [panel,leads,read]);
  function trigger(key: string) {
    const g = useGame.getState();
    if (g.busy) return;
    sfx("click");
    if (key === "N") g.setPanel("book");
    if (key === "V") book.setState({ lens: !lens, tail: null });
    if (key === "J") g.setJudge(true);
  }
  return <nav className="quick-tools chrome" aria-label="Case tools">
    {tools.map(([key,label,d]) => key === "J" && !active ? null :
      <button key={key} aria-label={label} aria-keyshortcuts={key} title={label + " ("+key+")"}
        aria-pressed={key === "V" ? lens : undefined} onClick={() => trigger(key)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d}/></svg>
        <kbd>{key}</kbd>{key === "N" && leads > read && <i aria-label="New notes"/>}
      </button>)}
  </nav>;
}
