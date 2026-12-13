import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ALIBIS, objective, useGame } from "../game/store";
import {Souvenirs} from "./Keepsakes";
import { HINTS } from "../game/types";
import { book, ezra, lead, writeNotes } from "./casebook";
import { BALLOTS, useBallots } from "./ballots";
import { usePlaces } from "./discover";
import { LOCATION_DEFS, NPCS } from "./locations";
import { Portrait } from "./portrait";
import { ballot } from "./toon/things";
import { LOCATIONS, type LocationId } from "./store";
import "./notebook.css";

function Exhibit() {
  const paper = useMemo(ballot, []);
  const [angle, set] = useState(0);
  return (
    <div className="exhibit">
      <div style={{ height: 155 }}>
        <Canvas dpr={1} camera={{ position: [0, 0, 1.22], fov: 41 }}>
          <ambientLight intensity={1.7} />
          <directionalLight position={[2, 3, 4]} intensity={2} />
          <primitive object={paper} rotation={[0.1, angle * 0.01745, 0]} dispose={null} />
        </Canvas>
      </div>
      <label>
        Rotate recovered paper <input type="range" min="-180" max="180" value={angle} onChange={(e) => set(+e.target.value)} />
      </label>
    </div>
  );
}
function toggle<T>(arr: T[], x: T) {
  return arr.includes(x) ? arr.filter((k) => k !== x) : [...arr, x];
}
const bio = [
  "Sheriff · His daughter farms outside town.",
  "Singer · Once worked the polls.",
  "Bootblack · Shares shoes with his brother.",
  "Clerk · Keeps a copy of every form.",
];
export function Notebook() {
  const { cs, known, evidence } = useGame();
  const n = book((s) => s.notes);
  const found = useBallots((s) => s.found),
    places = usePlaces((s) => s.found);
  const [page, flip] = useState(0),
    [message, say] = useState("");
  const papers = Object.values(BALLOTS)
    .flat()
    .filter((b) => found.includes(b.id));
  const pins = [
    ...n.leads,
    ...papers.map((b) => b.text),
    ...Object.entries(known.cells)
      .filter(([, h]) => h === 3)
      .map(([k]) => "Recovered box · " + k),
  ];
  const [pin, select] = useState("");
  const chosen = pins.includes(pin) ? pin : pins[0];
  const titles = ["Journal", "Witnesses", "Evidence", "Board", "Registry", "Collection"];
  return (
    <div className="notebook">
      <header>
        FIELD NOTES · {cs?.caseNumber ? "Case " + cs.caseNumber : "Shadow Isle"}
        <h2>Kotak’s notebook</h2>
      </header>
      <nav>
        {titles.map((v, i) => (
          <button key={v} className={i === page ? "" : "ghost"} onClick={() => flip(i)}>
            {v}
          </button>
        ))}
      </nav>
      <section key={page}>
        {page===5&&<Souvenirs/>}
        {page === 0 && (
          <>
            <h3>Next lead</h3>
            <p>{objective(cs)}</p>
            {cs && <ol>
              <li>Ruby Mine · {cs.digsUsed} digs</li>
              <li>Sheriff’s Office · {known.duelWon===undefined?cs.duelRound+" rounds":known.duelWon?"Won":"Lost"}</li>
              <li>Willow Valley · {cs.nightsDone}/3 nights</li>
              <li>Town Hall · {cs.electionRecorded?"Count complete":"Awaiting results"}</li>
            </ol>}
            <p>
              {evidence ?? 0} official evidence · {papers.length}/12 burned ballots · {places.length} landmarks
            </p>
            <p>
              Press V outside to look for ink, footprints and cart tracks. Follow the tracks south from Town Hall. Look for Ezra’s
              grave by the chapel.
            </p>
            {Object.values(LOCATION_DEFS).flatMap((d, i) =>
              d.landmarks
                .filter((l) => places.includes(l.id))
                .map((l) => (
                  <div key={l.id}>
                    {Object.values(LOCATIONS)[i].name} · {l.name}
                  </div>
                )),
            )}
            <h3>Field observations</h3>
            {n.leads.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </>
        )}
        {page === 1 &&
          NPCS.map((p, i) => (
            <article key={p.name}>
              <Portrait who={p.who} size={64} />
              <div>
                <b>{p.name}</b> · {bio[i]}
                {known.clues
                  .filter((c) => c.npc === i)
                  .map((c) => (
                    <p key={c.night}>
                      Night {c.night} · {c.nervous ? "Nervous" : "Calm"} — {ALIBIS[i][Number(c.nervous)]}
                    </p>
                  ))}
              </div>
            </article>
          ))}
        {page === 2 && (
          <>
            <h3>Old Ruby Mine</h3>
            <p>
              Hot means one square away, even diagonally. Warm means two. Cold means three or more. Hints describe the moment you
              dug.
            </p>
            <div className="diglog">
              {Array.from({ length: 36 }, (_, i) => {
                const k = (i % 6) + "," + Math.floor(i / 6);
                return <span key={k}>{HINTS[known.cells[k]] ?? "·"}</span>;
              })}
            </div>
            <h3>Recovered papers</h3>
            {papers.length > 0 ? <Exhibit /> : <p>Find a burned ballot to inspect it here.</p>}
            {Object.entries(BALLOTS).map(([id, list]) =>
              list
                .filter((b) => found.includes(b.id))
                .map((b) => (
                  <p key={b.id}>
                    <b>{LOCATIONS[id as LocationId].name}</b> · {b.text}
                  </p>
                )),
            )}
          </>
        )}
        {page === 3 && (
          <>
            <p>Select a finding, then a portrait to tie or remove a thread. These are your theories, not proof.</p>
            {chosen ? (
              <select aria-label="Finding" value={chosen} onChange={(e) => select(e.target.value)}>
                {pins.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ) : (
              <p>Collect a paper or speak to a witness first.</p>
            )}
            <div className="threadboard">
              <strong>{chosen ?? "No pins yet"}</strong>
              <svg viewBox="0 0 400 50" preserveAspectRatio="none">
                {NPCS.map(
                  (p, i) =>
                    n.links.includes(i + "|" + chosen) && (
                      <line key={p.name} x1="200" y1="0" x2={50 + i * 100} y2="50" stroke="#b42924" strokeWidth="3" />
                    ),
                )}
              </svg>
              <div>
                {NPCS.map((p, i) => (
                  <button
                    key={p.name}
                    disabled={!chosen}
                    onClick={() => writeNotes({ links: toggle(n.links, i + "|" + chosen) })}
                  >
                    <Portrait who={p.who} size={48} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            {known.clues.map((c) => (
              <label key={c.night}>
                <input
                  type="checkbox"
                  checked={n.marked.includes(c.night)}
                  onChange={() => writeNotes({ marked: toggle(n.marked, c.night) })}
                />{" "}
                Contradiction? Night {c.night} · {NPCS[c.npc].name} — {ALIBIS[c.npc][Number(c.nervous)]}
              </label>
            ))}
            <label>
              My suspect{" "}
              <select value={n.suspect} onChange={(e) => writeNotes({ suspect: +e.target.value })}>
                <option value={-1}>Undecided</option>
                {NPCS.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              aria-label="My theory"
              placeholder="My working theory · saved on this device"
              value={n.memo}
              onChange={(e) => writeNotes({ memo: e.target.value })}
            />
          </>
        )}
        {page === 4 && (
          <>
            <h3>Boot Hill · disputed vote</h3>
            {!found.includes("d2") || !n.leads.includes(ezra) ? (
              <p>Recover the signed paper near the graves and read Ezra’s headstone.</p>
            ) : (
              <>
                <p>Ezra Pike appears on the rolls of 1874, 1878 and 1882. Which year did he die?</p>
                {[1869, 1871, 1878].map((year) => (
                  <button
                    key={year}
                    onClick={() => {
                      if (year === 1871) {
                        lead("Registry matched · Ezra voted three times after his death.");
                        say("Matched. Three impossible votes logged.");
                      } else say("Check the inscription again.");
                    }}
                  >
                    {year}
                  </button>
                ))}
                <p>{message}</p>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
