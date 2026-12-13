import { useEffect, useState } from "react";
import { sfx } from "../audio/sound";
import { useGame } from "../game/store";
import { MAX_DIGS, Phase } from "../game/types";
import { book } from "../world/casebook";

function useMission(): [string, string] {
  const cs = useGame(s => s.cs);
  const count = useGame(s => s.evidence);
  const declined = useGame(s => s.known.bribeDeclined);
  switch (cs?.phase) {
    case Phase.Digging:
      if (cs.duelRound || cs.digsUsed >= MAX_DIGS || (count ?? 0) >= 3)
        return ["Chapter 02", "Meet Rusty at the sheriff’s office"];
      return ["Chapter 01", "Search Old Ruby Mine"];
    case Phase.Nights:
      return ["Chapter 03", cs.interrogations < cs.nightsDone ? "Question a suspect in Willow Valley"
        : cs.nightsDone < 3 ? "Visit Dr. Ada’s lab" : "Name the insider at the lab"];
    case Phase.Finale: return ["Election day", cs.bribeTaken || declined ? "Vote at Town Hall" : "Visit the saloon"];
    case Phase.Voted: return ["Results", "Return to Town Hall"];
    case Phase.Revealed: return ["Case closed", "Explore Shadow Isle"];
    default: return ["Shadow Isle", "Open your first case"];
  }
}

export function Tracker({ children }: {children: React.ReactNode}) {
  const [chapter, goal] = useMission();
  const cs = useGame(s => s.cs);
  const demo = useGame(s => s.api?.kind === "demo");
  const count = useGame(s => s.evidence);
  const [open, set] = useState(false);
  const [compact, fold] = useState(false);
  const digging = cs?.phase === Phase.Digging && !cs.duelRound;
  useEffect(() => {
    fold(false);
    const id = setTimeout(() => fold(true), 7500);
    return () => clearTimeout(id);
  }, [goal, count, cs?.digsUsed]);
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
  return <div className="mission chrome" data-compact={compact && !!cs?.phase && !open}
    >
    <button className="mission-toggle" aria-expanded={open} onClick={() => {set(!open); sfx("page");}}>
      <small>{chapter} · {demo ? "Demo" : "Sepolia"} <i>{open ? "−" : "+"}</i></small>
      <strong>{goal}</strong>
      {digging && <span className="evidence" key={count}>
        {[1,2,3].map(n => <i key={n} data-found={(count ?? 0)>=n}/>)}
        {count ?? "?"}/3 evidence
        <em>{MAX_DIGS-cs.digsUsed} digs left</em>
      </span>}
    </button>
    {open && <div className="mission-detail">{children}</div>}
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
