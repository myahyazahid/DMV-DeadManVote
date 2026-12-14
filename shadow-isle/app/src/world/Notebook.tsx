import { Board } from "../menu/Board";
import { sfx } from "../audio/sound";
import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ALIBIS, objective, useGame } from "../game/store";
import {Souvenirs} from "./Keepsakes";
import { HINTS, mineDone } from "../game/types";
import { duelScore } from "../game/mission";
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
  const [zoom,enlarge]=useState(1);
  const [angle, set] = useState(0);
  return (
    <div className="exhibit">
      <div style={{ height: 155 }}>
        <Canvas dpr={1} camera={{ position: [0, 0, 1.22], fov: 41 }}>
          <ambientLight intensity={1.7} />
          <directionalLight position={[2, 3, 4]} intensity={2} />
          <primitive object={paper} scale={zoom} rotation={[0.1, angle * 0.01745, 0]} dispose={null} />
        </Canvas>
      </div>
      <label>
        Zoom <input type="range" min=".65" max="2" step=".05" value={zoom} onChange={e=>enlarge(+e.target.value)}/>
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
  const [page, setPage] = useState(0),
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
  const [selected,inspect]=useState("");
  const item=papers.find(p=>p.id===selected)??papers[0];
  const [photos]=useState<string[]>(()=>{
    try {
      const album=JSON.parse(localStorage.getItem("dmv.album")??"[]");
      return Array.isArray(album)?album.filter(src=>typeof src==="string" && src.startsWith("data:image/jpeg;base64,")).slice(0,6):[];
    } catch {return []}
  });
  const flip=(next:number)=>{setPage(next);sfx("page");document.querySelector(".spread")?.scrollTo(0,0)};
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.target as HTMLElement)?.closest?.("textarea,input,select"))return;
      if(e.key==="ArrowRight")flip((page+1)%6);
      if(e.key==="ArrowLeft")flip((page+5)%6);
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[page]);
  const titles = ["Journal", "Witnesses", "Evidence", "Board", "Registry", "Collection"];
  return (
    <div className="notebook">
      <header>
        FIELD NOTES · {cs?.caseNumber ? "Case " + cs.caseNumber : "Shadow Isle"}
        <h2>William’s notebook</h2>
      </header>
      <nav>
        {titles.map((v, i) => (
          <button key={v} aria-pressed={i===page} className={i === page ? "" : "ghost"} onClick={() => flip(i)}>
            {v}
          </button>
        ))}
      </nav>
      <div className="spread">
      <aside className="folio" key={"leaf"+page}>
        <small>SHADOW ISLE / 0{page+1}</small>
        <h2>{titles[page]}</h2>
        {page===0 && <>
          <Portrait who="william" size={106}/>
          <h3>Case timeline</h3>
          {["Old Ruby Mine","Sheriff's Office","Willow Valley","Election day","Case closed"].map((name,i)=>{
            const progress=cs?.phase===1 ? Number(mineDone(cs, evidence)) : cs?.phase===5 && cs.electionRecorded ? 4 : Math.min(cs?.phase??0,3);
            return <p key={name} className={i===progress?"current":""}>{i<progress?"✓":i===progress?"◆":"○"} {name}</p>;
          })}
          {cs?.phase===5&&<b className="stamp">Completed</b>}
        </>}
        {page===1 && <><h3>Interviews</h3><p>{known.clues.length} nightly interviews</p><p>Mark a suspect to save a theory. Make your accusation at the lab.</p>
          {n.suspect>=0 && <b className="stamp">{NPCS[n.suspect].name}</b>}</>}
        {page===2 && <><h3>Exhibit viewer</h3>{item?<><Exhibit/><blockquote>{item.text}</blockquote>
          <b>{LOCATIONS[Object.keys(BALLOTS).find(id=>BALLOTS[id as LocationId].some(b=>b.id===item.id)) as LocationId].name}</b>
          <button onClick={()=>flip(3)}>Open board</button></>:<p>Collect a burned ballot to rotate and inspect it here.</p>}</>}
        {page===3 && <><p>Drag photos and notes. Click a witness to tie or remove a thread for the selected finding.</p><h3>Working theory</h3>
          <textarea aria-label="My theory" placeholder="Write a theory..." value={n.memo} onChange={e=>writeNotes({memo:e.target.value})}/>
          <p>{n.links.length} {n.links.length===1?"thread":"threads"} pinned</p></>}
        {page===4 && <><h3>Records office</h3><p>Match a recovered signature with the date on the headstone.</p>
          <b className="stamp">{n.leads.some(x=>x.startsWith("Registry matched"))?"Matched":"Disputed"}</b></>}
        {page===5 && <><h3>Island album</h3><p>{places.length} landmarks / {papers.length} papers</p>
          <p>Wildlife encountered</p>
          {Array.from(new Set(Object.values(LOCATION_DEFS).flatMap(d=>d.pets.map(p=>p.kind)))).map(kind=>
            <span key={kind} className="wildlife">{localStorage.getItem("dmv.wildlife."+kind)?kind:"?"}</span>)}
          <p>Use P then O to save a photo. Your six most recent snapshots appear here.</p>
          {photos.map((src,i)=><img className="snapshot" key={i} src={src} alt="Island snapshot"/>)}</>}
      </aside>
      <section key={page}>
        {page===5&&<><Souvenirs/><h3>Field guide</h3>{Object.entries(LOCATIONS).map(([id,l])=>
          <p key={id}>{l.name} / {LOCATION_DEFS[id as LocationId].landmarks.filter(m=>places.includes(m.id)).length} of {LOCATION_DEFS[id as LocationId].landmarks.length} landmarks</p>)}</>}
        {page === 0 && (
          <>
            <h3>Next lead</h3>
            <p>{objective(cs, evidence)}</p>
            {cs && <ol>
              <li>Ruby Mine · {cs.digsUsed} digs</li>
              <li>Sheriff’s Office · {known.duelWon===undefined?cs.duelRound+" rounds":duelScore(known.duel, known.duelWon).outcome}</li>
              <li>Willow Valley · {cs.nightsDone}/3 nights · {cs.interrogations}/3 interviews</li>
              <li>Town Hall · {cs.electionRecorded?"Count complete":cs.phase>=4?"Vote cast · Record result":"Voting ahead"}</li>
            </ol>}
            <p>
              {evidence ?? "?"} case evidence · Optional collections · {papers.length}/12 burned ballots · {places.length} landmarks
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
            <textarea aria-label="Field notes" placeholder="Leave yourself a note..." value={n.memo} onChange={e=>writeNotes({memo:e.target.value})}/>
            {n.leads.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </>
        )}
        {page === 1 &&
          NPCS.map((p, i) => (
            <article key={p.name}>
              {n.talks?.[p.who]?.length || known.clues.some(c=>c.npc===i) ? <Portrait who={p.who} size={72}/> : <span className="unknown">?</span>}
              <div>
                <b>{p.name}</b> · {bio[i]}
                <p>{known.clues.some(c=>c.npc===i)?"Questioned":"Awaiting interview"}</p>
                {n.talks?.[p.who]?.map(line=><blockquote key={line}>{line}</blockquote>)}
                {n.links.filter(l=>l.startsWith(i+"|")).map(l=><p key={l}>Linked / {l.slice(2)}</p>)}
                <button aria-pressed={n.suspect===i} onClick={()=>writeNotes({suspect:n.suspect===i?-1:i})}>{n.suspect===i?"Unmark suspect":"Mark suspect"}</button>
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
            <h3>Optional · Burned ballots</h3>
            <p>Collect all 12 for a golden hat. They do not add case evidence or change the vote.</p>
            {!papers.length && <p>Find a burned ballot to inspect it here.</p>}
            {Object.entries(BALLOTS).map(([id, list]) =>
              list
                .filter((b) => found.includes(b.id))
                .map((b) => (
                  <button key={b.id} aria-pressed={item===b} onClick={()=>{inspect(b.id);sfx("page")}}>
                    <b>{LOCATIONS[id as LocationId].name}</b> · {b.text}
                  </button>
                )),
            )}
          </>
        )}
        {page === 3 && (
          <>
            <Board pins={pins}/>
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
          </>
        )}
        {page === 4 && (
          <>
            <h3>Boot Hill · disputed vote</h3>
            {!found.includes("d2") || !n.leads.includes(ezra) ? (
              <p>Recover the signed paper near the graves and read Ezra’s headstone.</p>
            ) : (
              <>
                <table><thead><tr><th>Voter</th><th>Roll</th><th>Status</th></tr></thead><tbody>
                  {[1874,1878,1882].map(year=><tr key={year}><td>Ezra Pike</td><td>{year}</td><td>Disputed</td></tr>)}
                </tbody></table>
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
      <footer><button onClick={()=>flip((page+5)%6)}>Previous</button> {page+1} / 6 <button onClick={()=>flip((page+1)%6)}>Next</button></footer>
    </div>
  );
}
