import { useEffect } from "react";
import { EXPLORER } from "../config";
import { useWorld } from "../world/store";
import { JudgePanel } from "./JudgePanel";
import { GamePanels } from "./Panels";
import { objective, useGame } from "./store";
import { MAX_DIGS, Phase } from "./types";

/** HUD kasus di atas dunia 3D: tujuan, bukti, tombol Mulai Kasus, status transaksi, panel bab. */
export function GameHud({ onStart, canStart, note }: { onStart: () => void; canStart: boolean; note?: string }) {
  const { api, cs, evidence, busy, lastTx, known, setPanel, file, reveal, judgeOpen, setJudge, error, retry, dismissError } = useGame();

  const digging = useWorld((s) => s.digging);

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
        {api?.kind === "demo" && <div className="badge-demo">LOCAL SIMULATION · no FHE, nothing on-chain</div>}
        <div className="objective">{objective(cs)}</div>
        {cs && phase !== Phase.None && (
          <div className="stats">
            Case #{cs.caseNumber} · Evidence {evidence ?? "?"} · Digs {cs.digsUsed}/{MAX_DIGS}
            {known.gold && ` · GOLD ${known.gold}`}
          </div>
        )}
        <div className="row">
          {(phase === Phase.None || phase === Phase.Revealed) && (
            <button disabled={!!busy || !canStart} onClick={onStart}>
              {phase === Phase.None ? "Start Case" : "New case"}
            </button>
          )}
          {phase >= Phase.Voted && (
            <button className="ghost" disabled={!!busy} onClick={() => (file ? setPanel("file") : reveal())}>
              Case File
            </button>
          )}
          {cs && phase !== Phase.None && (
            <button className="ghost" aria-pressed={judgeOpen} onClick={() => setJudge(!judgeOpen)}>
              Judge&apos;s Eye (J)
            </button>
          )}
        </div>
        {note && <div className="handle">{note}</div>}
        {lastTx && api?.kind === "chain" && lastTx.seconds > 0 && (
          <a className="handle" href={`${EXPLORER}/tx/${lastTx.hash}`} target="_blank" rel="noreferrer">
            Last transaction · {lastTx.seconds.toFixed(1)} s
          </a>
        )}
      </div>
      {busy && (
        <div className={`hud-busy${digging ? " low" : ""}`} role="status">
          <div className="spinner" />
          <div>
            {busy}
            <small>The FHE transaction is running. Secrets stay encrypted.</small>
          </div>
        </div>
      )}
      {error && !busy && (
        <div className="hud-error" role="alert">
          <strong>That did not go through</strong>
          <p>{error}</p>
          <button onClick={() => retry?.()}>Try again</button>
          <button className="ghost" onClick={dismissError}>
            Dismiss
          </button>
        </div>
      )}
      <GamePanels />
      <JudgePanel />
    </>
  );
}
