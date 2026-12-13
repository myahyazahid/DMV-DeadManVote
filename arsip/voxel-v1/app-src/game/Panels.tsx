import { EXPLORER } from "../config";
import { useGame } from "./store";
import { DUEL_MOVES, HINTS, NPC_NAMES, Phase } from "./types";

const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

export function GamePanels() {
  const panel = useGame((s) => s.panel);
  const setPanel = useGame((s) => s.setPanel);
  if (!panel) return null;
  return (
    <div className="hud-map" onClick={() => setPanel(null)}>
      <div className="map-card game-card" onClick={(e) => e.stopPropagation()}>
        {panel === "duel" && <DuelPanel />}
        {panel === "lab" && <LabPanel />}
        {panel === "bribe" && <BribePanel />}
        {panel === "vote" && <VotePanel />}
        {panel === "file" && <FilePanel />}
        <button className="ghost close" onClick={() => setPanel(null)}>
          Tutup (Esc)
        </button>
      </div>
    </div>
  );
}

function DuelPanel() {
  const { cs, known, busy, duel } = useGame();
  const round = (cs?.duelRound ?? 0) + 1;
  const done = (cs?.phase ?? 0) > Phase.Digging;
  return (
    <>
      <h2>Bab 2 · Duel dengan Sheriff Rusty</h2>
      <p className="handle">
        Pilihan Rusty sudah dikunci terenkripsi sejak kasus dibuka. Pilihanmu dikirim terenkripsi juga. Tembak &gt; Isi
        Peluru &gt; Menghindar &gt; Tembak. Menang 2 dari 3: +1 bukti, kalah: −1.
      </p>
      {cs?.duelRound === 0 && <p className="warn">Ronde pertama menutup penggalian di Old Ruby Mine.</p>}
      <ul className="list">
        {known.duel.map((d) => (
          <li key={d.round}>
            Ronde {d.round}: kamu {DUEL_MOVES[d.move]} → {["seri", "MENANG", "kalah"][d.result]}
          </li>
        ))}
      </ul>
      {!done ? (
        <>
          <div>Ronde {round}/3</div>
          {DUEL_MOVES.map((m, i) => (
            <button key={m} disabled={!!busy} onClick={() => duel(i)}>
              {m}
            </button>
          ))}
        </>
      ) : (
        <p className="ok">
          {known.duelWon ? "Kamu memenangkan duel! +1 bukti." : "Duel selesai."} Lanjut ke Willow Valley.
        </p>
      )}
    </>
  );
}

function LabPanel() {
  const { cs, known, busy, nightDeposit, announceFund, accuse } = useGame();
  if (!cs) return null;
  const allNights = cs.nightsDone >= 3;
  return (
    <>
      <h2>Bab 3 · Lab Dr. Ada · Orang Dalam</h2>
      <p className="handle">
        Satu dari Rusty, Ruby, Pebble, Tibbs adalah Orang Dalam (diacak terenkripsi on-chain). Tiap malam keempatnya
        menyetor ke Dana Kampanye Jujur; Orang Dalam diam-diam mencuri. Interogasi 1 NPC per malam (petunjuk benar 75%).
      </p>
      <div>
        Malam: {cs.nightsDone}/3 · Interogasi: {cs.interrogations}/{cs.nightsDone}
      </div>
      <ul className="list">
        {known.clues.map((c, i) => (
          <li key={i}>
            Malam {c.night}: {NPC_NAMES[c.npc]} {c.nervous ? "GELISAH" : "tenang"}
          </li>
        ))}
        {known.fundOk !== undefined && <li>Kabar publik: dana {known.fundOk ? "cukup" : "KURANG"}</li>}
      </ul>
      {!allNights && (
        <button disabled={!!busy || cs.interrogations < cs.nightsDone} onClick={nightDeposit}>
          {cs.interrogations < cs.nightsDone
            ? "Interogasi dulu (jalan ke NPC, tekan E)"
            : `Lewati malam ${cs.nightsDone + 1}`}
        </button>
      )}
      {allNights && (
        <>
          {!cs.fundAnnounced && (
            <button className="ghost" disabled={!!busy} onClick={announceFund}>
              Umumkan kabar dana (publik)
            </button>
          )}
          <div>Tuduh Orang Dalam:</div>
          {NPC_NAMES.map((n, i) => (
            <button key={n} disabled={!!busy} onClick={() => accuse(i)}>
              {n}
            </button>
          ))}
        </>
      )}
    </>
  );
}

function BribePanel() {
  const { busy, acceptBribe, declineBribe } = useGame();
  return (
    <>
      <h2>Finale · Tawaran di Saloon</h2>
      <p>“Psst, detektif. Gubernur Fatwell titip 50 GOLD. Pilih yang benar besok, ya.”</p>
      <p className="handle">
        GOLD masuk sebagai saldo terenkripsi (ERC-7984). Suaramu tetap rahasia: tidak ada bukti yang bisa ditunjukkan ke
        penyogok.
      </p>
      <button disabled={!!busy} onClick={acceptBribe}>
        Terima 50 GOLD
      </button>
      <button className="ghost" disabled={!!busy} onClick={declineBribe}>
        Tolak
      </button>
    </>
  );
}

function VotePanel() {
  const { cs, known, busy, vote, reveal, setPanel, file } = useGame();
  if (!cs) return null;
  const tally = cs.electionRecorded ? { maize: cs.maizeVotes, fatwell: cs.fatwellVotes } : known.tally;
  return (
    <>
      <h2>Finale · Pemilu di Balai Kota</h2>
      {cs.phase === Phase.Finale ? (
        <>
          <p className="handle">
            Suaramu dienkripsi di browser. 20 warga ikut memilih (makin banyak bukti, makin banyak yang berani memilih
            Maize). Yang dibuka cuma jumlah akhirnya.
          </p>
          <button disabled={!!busy} onClick={() => vote(true)}>
            Granny Maize
          </button>
          <button disabled={!!busy} onClick={() => vote(false)}>
            Gubernur Fatwell
          </button>
        </>
      ) : (
        tally && (
          <>
            <div className="tally">
              Maize <span className="val">{tally.maize}</span> · Fatwell <span className="val">{tally.fatwell}</span>
            </div>
            <p className={tally.maize > tally.fatwell ? "ok" : "warn"}>
              {tally.maize > tally.fatwell
                ? "Granny Maize menang! Untuk pertama kalinya dalam 28 tahun, suara warga dihitung jujur."
                : "Fatwell menang… kali ini secara jujur. Ternyata warga memang memilihnya."}
            </p>
            {cs.electionRecorded && <p className="handle">Hasil tercatat on-chain setelah bukti dekripsi KMS dicek.</p>}
            <button disabled={!!busy} onClick={() => (file ? setPanel("file") : reveal())}>
              Buka Berkas Kasus
            </button>
          </>
        )
      )}
    </>
  );
}

function FilePanel() {
  const { file, known, api, lastTx } = useGame();
  if (!file) return <p>Belum dibuka.</p>;
  const npcHits = file.npcMoves.map(
    (m, i) => known.duel[i] && `${DUEL_MOVES[m]} (kamu: ${DUEL_MOVES[known.duel[i].move]})`,
  );
  return (
    <>
      <h2>Berkas Kasus</h2>
      <p className="handle">
        Semua rahasia kasus ini sekarang dibuka lewat public decryption. Cocokkan dengan yang kamu alami.
      </p>
      <ul className="list">
        <li>
          Lokasi bukti: {file.evidenceSpots.map((e) => `(${e.x},${e.y})`).join(", ")} · galianmu:{" "}
          {Object.entries(known.cells)
            .map(([k, h]) => `(${k}) ${HINTS[h]}`)
            .join(", ") || "—"}
        </li>
        <li>Pilihan duel Rusty: {file.npcMoves.map((m, i) => npcHits[i] || DUEL_MOVES[m]).join(" · ")}</li>
        <li>
          Orang Dalam: <strong>{NPC_NAMES[file.mole]}</strong>
          {known.accused && ` · kamu menuduh ${NPC_NAMES[known.accused.npc]}`}
        </li>
        <li>
          Jumlah bukti: {file.evidence} · Dana akhir: {file.fund} (target 120)
        </li>
      </ul>
      {file.handles.length > 0 && (
        <details>
          <summary>Handle ciphertext ({file.handles.length})</summary>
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
          Kontrak:{" "}
          <a href={`${EXPLORER}/address/${api.caseContract}#events`} target="_blank" rel="noreferrer">
            event di explorer
          </a>
          {lastTx && lastTx.seconds > 0 && (
            <>
              {" · "}
              <a href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
                tx terakhir
              </a>
            </>
          )}
        </p>
      )}
    </>
  );
}
