import { useEffect } from "react";
import { EXPLORER } from "../config";
import { useWorld } from "../world/store";
import { GamePanels } from "./Panels";
import { objective, useGame } from "./store";
import { MAX_DIGS, Phase } from "./types";

/** HUD kasus di atas dunia 3D: tujuan, bukti, tombol Mulai Kasus, status transaksi, panel bab. */
export function GameHud({ onStart, canStart, note }: { onStart: () => void; canStart: boolean; note?: string }) {
  const { api, cs, evidence, busy, lastTx, known, setPanel, file, reveal } = useGame();

  // warna grid tambang ikut hasil dekripsi petunjuk
  useEffect(() => {
    useWorld.setState({ cellHints: known.cells });
  }, [known.cells]);
  // Esc menutup panel game
  useEffect(() => {
    useWorld.setState({ onEscape: () => useGame.getState().setPanel(null) });
    return () => useWorld.setState({ onEscape: undefined });
  }, []);

  const phase = cs?.phase ?? Phase.None;
  return (
    <>
      <div className="hud-case">
        {api?.kind === "demo" && <div className="badge-demo">SIMULASI LOKAL · bukan FHE, bukan on-chain</div>}
        <div className="objective">{objective(cs)}</div>
        {cs && phase !== Phase.None && (
          <div className="stats">
            Kasus #{cs.caseNumber} · Bukti {evidence ?? "?"} · Galian {cs.digsUsed}/{MAX_DIGS}
            {known.gold && ` · GOLD ${known.gold}`}
          </div>
        )}
        <div className="row">
          {(phase === Phase.None || phase === Phase.Revealed) && (
            <button disabled={!!busy || !canStart} onClick={onStart}>
              {phase === Phase.None ? "Mulai Kasus" : "Kasus baru"}
            </button>
          )}
          {phase >= Phase.Voted && (
            <button className="ghost" disabled={!!busy} onClick={() => (file ? setPanel("file") : reveal())}>
              Berkas Kasus
            </button>
          )}
        </div>
        {note && <div className="handle">{note}</div>}
        {lastTx && api?.kind === "chain" && lastTx.seconds > 0 && (
          <a className="handle" href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
            tx terakhir · {lastTx.seconds.toFixed(1)} dtk
          </a>
        )}
      </div>
      {busy && (
        <div className="hud-busy">
          <div className="spinner" />
          {busy}…<small>transaksi FHE berjalan, rahasia tetap terenkripsi</small>
        </div>
      )}
      <GamePanels />
    </>
  );
}
