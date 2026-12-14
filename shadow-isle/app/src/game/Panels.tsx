import { useDialogue } from "../audio/narration";
import {Room} from "../world/Rooms";
import { Toolkit } from "../menu/Toolkit";
import { Notebook } from "../world/Notebook";
import { useState, type ReactNode } from "react";
import { EXPLORER } from "../config";
import { NPCS } from "../world/locations";
import { Portrait } from "../world/portrait";
import type { CastId } from "../world/toon/cast";
import { useGame } from "./store";
import { DUEL_MOVES, NPC_NAMES, Phase } from "./types";
import { duelScore } from "./mission";

const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

function Head({ who, children }: { who: CastId; children: ReactNode }) {
  return (
    <div className="panel-head">
      <Portrait who={who} size={84} />
      <h2>{children}</h2>
    </div>
  );
}

export function GamePanels() {
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  if (!panel || panel === "pause") return null;
  if (panel === "book") return <Toolkit kind="journal" close={()=>setPanel(null)}><Notebook/></Toolkit>;
  return (
    <div className="hud-map" onClick={() => setPanel(null)}>
      <div className="map-card game-card" onClick={(e) => e.stopPropagation()}>
        {panel==="room"&&<Room/>}
        {panel === "duel" && <DuelPanel />}
        {panel === "lab" && <LabPanel />}
        {panel === "bribe" && <BribePanel />}
        {panel === "vote" && <VotePanel />}
        {panel === "file" && <FilePanel />}
        <button className="ghost close" onClick={() => setPanel(null)}>
          Close (Esc)
        </button>
      </div>
    </div>
  );
}

function ConfirmChoice({ title, children, confirm, cancel }: {
  title: string; children: ReactNode; confirm: () => void; cancel: () => void;
}) {
  const busy = useGame(s => s.busy);
  return <section className="decision" aria-live="polite">
    <h3>{title}</h3>
    <p>{children}</p>
    <button className="ghost" disabled={!!busy} onClick={cancel}>Go back</button>
    <button disabled={!!busy} onClick={confirm}>Confirm</button>
  </section>;
}

function DuelPanel() {
  const { cs, known, busy, duel, evidence, setPanel } = useGame();
  const score = duelScore(known.duel, known.duelWon);
  const round = (cs?.duelRound ?? 0) + 1;
  const done = (cs?.phase ?? 0) > Phase.Digging;
  return (
    <>
      <Head who="rusty">Chapter 2 · Duel with Sheriff Rusty</Head>
      <p className="handle">
        Rusty&apos;s moves have been locked and encrypted since the case opened. Yours is sent encrypted too. Shoot beats
        Reload, Reload beats Dodge, Dodge beats Shoot. Play all 3 rounds. More wins than Rusty earns 1 evidence,
        even with two draws. Fewer wins costs 1 evidence, down to zero. A tied score changes nothing.
      </p>
      {cs?.duelRound === 0 && <p className="warn">Round one closes the dig site in Old Ruby Mine.</p>}
      {known.duel.length === cs?.duelRound && <strong>You {score.player} · Rusty {score.rusty}</strong>}
      <ul className="list">
        {known.duel.map((d) => (
          <li key={d.round}>
            Round {d.round}: {DUEL_MOVES[d.move]}, {["a draw", "you WON", "you lost"][d.result]}
          </li>
        ))}
      </ul>
      {!done ? (
        <>
          <div>Round {round} of 3</div>
          {DUEL_MOVES.map((m, i) => (
            <button key={m} disabled={!!busy} onClick={() => duel(i)}>
              {m}
            </button>
          ))}
        </>
      ) : (
        <div role="status">
          <p><strong>{score.outcome}</strong> · Evidence {known.beforeDuel ?? "?"} → {evidence ?? "?"}</p>
          <p>Chapter complete · Press M to travel to Willow Valley and visit Dr. Ada’s lab.</p>
          <button onClick={() => setPanel(null)}>Continue</button>
        </div>
      )}
    </>
  );
}

function LabPanel() {
  const { cs, known, busy, nightDeposit, announceFund, accuse } = useGame();
  const [suspect, choose] = useState<number | null>(null);
  if (!cs) return null;
  const allNights = cs.nightsDone >= 3;
  return (
    <>
      <Head who="ada">Chapter 3 · Dr. Ada&apos;s lab · The Insider</Head>
      <p className="handle">
        One of Rusty, Ruby, Pebble, and Tibbs is the Insider, picked at random and encrypted on-chain. Every night all
        four pay into the Honest Campaign Fund, and the Insider quietly steals from it. Question one suspect per night.
        Each clue is right 75% of the time.
      </p>
      <div>
        Nights: {cs.nightsDone}/3 · Questioned: {cs.interrogations}/{cs.nightsDone}
      </div>
      <ul className="list">
        {known.clues.map((c, i) => (
          <li key={i}>
            Night {c.night}: {NPC_NAMES[c.npc]} looked {c.nervous ? "NERVOUS" : "calm"}
          </li>
        ))}
        {known.fundOk !== undefined && <li>Public news: the fund is {known.fundOk ? "full" : "SHORT"}</li>}
      </ul>
      {cs.interrogations < cs.nightsDone ? <>
        <p>Leave the lab and press E beside any suspect. The arrow suggests someone you haven’t interviewed.</p>
        <button disabled={!!busy} onClick={() => useGame.getState().setPanel(null)}>Go to the suspects</button>
      </> : !allNights ? (
        <button disabled={!!busy} onClick={nightDeposit}>Pass night {cs.nightsDone + 1}</button>
      ) : suspect !== null ? (
        <ConfirmChoice title={`Accuse ${NPC_NAMES[suspect]}?`} cancel={() => choose(null)}
          confirm={() => accuse(suspect)}>
          This ends the investigation. A correct accusation adds 2 evidence. You cannot change your choice.
        </ConfirmChoice>
      ) : (
        <>
          {!cs.fundAnnounced && (
            <button className="ghost" disabled={!!busy} onClick={announceFund}>
              Optional · Announce the fund publicly
            </button>
          )}
          <div>Accuse the Insider:</div>
          <div className="choices">
            {NPC_NAMES.map((n, i) => (
              <button key={n} className="choice" disabled={!!busy} onClick={() => choose(i)}>
                <Portrait who={NPCS[i].who} size={92} />
                {n}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function BribePanel() {
  const [exchange, ask] = useState<{ question: string; reply: string }>();
  const offer = "Governor Fatwell sends 50 GOLD. Vote the right way tomorrow, detective.";
  useDialogue(exchange?.reply ?? offer, "jack", undefined, exchange?.question);
  const { busy, acceptBribe, declineBribe } = useGame();
  return (
    <>
      <Head who="jack">Optional · An offer at the Saloon</Head>
      <p>You can leave and vote directly at Town Hall.</p>
      <p>“{offer}”</p>
      <p className="handle">
        The GOLD lands as an encrypted balance (ERC-7984). Your vote stays secret either way: there is no receipt you
        could show the man who paid you.
      </p>
      <button className="ghost" disabled={!!busy} onClick={()=>ask({ question: "Double it?", reply: "A hundred? He barely paid me for the walk here. Fifty, take it or leave it." })}>Double it?</button>
      <button className="ghost" disabled={!!busy} onClick={()=>ask({ question: "How would he know?", reply: "Proof? He can count the votes, but he can’t tell which was yours. Don’t tell him I said that." })}>How would he know?</button>
      <p aria-live="polite">{exchange && <><b>William</b> · {exchange.question}<br/><b>Jack</b> · {exchange.reply}</>}</p>
      <button disabled={!!busy} onClick={acceptBribe}>
        Take the 50 GOLD
      </button>
      <button className="ghost" disabled={!!busy} onClick={declineBribe}>
        Refuse
      </button>
    </>
  );
}

function VotePanel() {
  const { cs, known, busy, vote, reveal, finishElection, setPanel, file } = useGame();
  const [candidate, choose] = useState<boolean | null>(null);
  if (!cs) return null;
  const tally = cs.electionRecorded ? { maize: cs.maizeVotes, fatwell: cs.fatwellVotes } : known.tally;
  return (
    <>
      <h2>Finale · Election at Town Hall</h2>
      {cs.phase === Phase.Finale && candidate !== null ? (
        <ConfirmChoice title={`Vote for ${candidate ? "Granny Maize" : "Governor Fatwell"}?`}
          cancel={() => choose(null)} confirm={() => vote(candidate)}>
          Your encrypted vote is final. You cannot switch candidates.
          {!cs.bribeTaken && !known.bribeDeclined && " Voting also skips the optional Saloon offer."}
        </ConfirmChoice>
      ) : cs.phase === Phase.Finale ? (
        <>
          <p className="handle">
            Your vote is encrypted in your browser. 20 townsfolk vote too, and the more evidence you have, the more of
            them dare to pick Maize. Only the totals are ever opened.
          </p>
          <div className="choices two">
            <button className="choice" disabled={!!busy} onClick={() => choose(true)}>
              <Portrait who="maize" size={132} />
              Granny Maize
            </button>
            <button className="choice" disabled={!!busy} onClick={() => choose(false)}>
              <Portrait who="fatwell" size={132} />
              Governor Fatwell
            </button>
          </div>
        </>
      ) : !cs.electionRecorded ? (
        <>
          <p>Your vote is in, but the contract has not recorded the result yet.</p>
          <button disabled={!!busy} onClick={finishElection}>
            Record result
          </button>
        </>
      ) : (
        tally && (
          <>
            <div className="tally">
              <Portrait who={tally.maize > tally.fatwell ? "maize" : "fatwell"} size={84} />
              Maize <span className="val">{tally.maize}</span> · Fatwell <span className="val">{tally.fatwell}</span>
            </div>
            <p className={tally.maize > tally.fatwell ? "ok" : "warn"}>
              {tally.maize > tally.fatwell
                ? "Granny Maize wins! For the first time in 28 years, every vote was counted honestly."
                : "Fatwell wins, and this time honestly. It turns out people really did vote for him."}
            </p>
            {cs.electionRecorded && <p className="handle">✓ Result recorded · Voting complete</p>}
            {cs.phase !== Phase.Revealed && <p>Opening the file makes the case secrets public and closes this case.</p>}
            <button disabled={!!busy} onClick={() => (file ? setPanel("file") : reveal())}>
              Open the Case File
            </button>
          </>
        )
      )}
    </>
  );
}

const MARK = { pass: "Match", fail: "Mismatch", skip: "Not checked" } as const;

function FilePanel() {
  const { file, known, api, lastTx, checks, busy, verify } = useGame();
  if (!file) return <p>Not opened yet.</p>;
  const failed = checks?.filter((c) => c.state === "fail").length ?? 0;
  const passed = checks?.filter((c) => c.state === "pass").length ?? 0;
  return (
    <>
      <h2>Case File</h2>
      <p className="handle">The evidence, duel moves and insider are now public. Your ballot stays sealed.</p>
      <table className="file">
        <tbody>
          <tr>
            <th>Evidence was at</th>
            <td>{file.evidenceSpots.map((e) => `(${e.x},${e.y})`).join("  ")}</td>
          </tr>
          <tr>
            <th>Rusty&apos;s duel moves</th>
            <td>
              {file.npcMoves
                .map((m, i) => {
                  const mine = known.duel.find((d) => d.round === i + 1);
                  return mine ? `${DUEL_MOVES[m]} (you: ${DUEL_MOVES[mine.move]})` : DUEL_MOVES[m];
                })
                .join(", ")}
            </td>
          </tr>
          <tr>
            <th>The Insider</th>
            <td>
              {NPC_NAMES[file.mole]}
              {known.accused && `. You accused ${NPC_NAMES[known.accused.npc]}.`}
            </td>
          </tr>
          <tr>
            <th>Evidence at the election</th>
            <td>{file.evidence}</td>
          </tr>
          <tr>
            <th>Campaign fund</th>
            <td>{file.fund} of 120 needed</td>
          </tr>
          <tr>
            <th>Your ballot</th>
            <td>Still sealed. It is never opened.</td>
          </tr>
        </tbody>
      </table>

      {!checks ? (
        <div className="verify">
          <p>Do not take our word for it. Replay the whole case against what you saw while playing.</p>
          <button disabled={!!busy} onClick={verify}>
            Verify this case
          </button>
        </div>
      ) : (
        <div className="verify" role="status">
          <strong className={failed ? "err" : "ok"}>
            {failed ? `${failed} checks did not match.` : `${passed} checks passed. Nothing was changed behind your back.`}
          </strong>
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.label} className={c.state}>
                <b>{MARK[c.state]}</b>
                <span>
                  {c.label}
                  <small>{c.detail}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {file.handles.length > 0 && (
        <details>
          <summary>All {file.handles.length} ciphertext handles</summary>
          <ul className="list handle">
            {file.handles.map((h) => (
              <li key={h.handle}>
                {h.label}: {short(h.handle)} = {h.value}
              </li>
            ))}
          </ul>
        </details>
      )}
      {api?.kind === "chain" && (
        <p className="handle">
          <a href={`${EXPLORER}/address/${api.caseContract}#events`} target="_blank" rel="noreferrer">
            Contract events
          </a>
          {lastTx && lastTx.seconds > 0 && (
            <>
              {" · "}
              <a href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
                Latest transaction
              </a>
            </>
          )}
        </p>
      )}
    </>
  );
}
