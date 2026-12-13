import { useCallback, useEffect, useState } from "react";
import { parseEther, type Hex } from "viem";
import { abi as caseAbi } from "../contracts/ShadowIsleCase.abi";
import { CASE_ADDRESS, EXPLORER, isSet } from "../config";
import { getFhevm, userDecrypt } from "../fhe/relayer";
import { balanceOf, ensureGas, fmtEth, publicClient } from "../fhe/session";
import { sendTx } from "../fhe/tx";
import { Log, useRunner, useSession } from "./SessionContext";

/** Minimal saldo burner sebelum aksi; di bawah ini minta faucet. */
const MIN_GAS = parseEther("0.003");
const PHASES = ["Belum mulai", "Gali bukti", "Orang dalam", "Finale", "Sudah vote", "Terbuka"];
const HINTS = ["dingin", "hangat", "panas", "KETEMU"];
const HAS_BURNER = () => !!localStorage.getItem("shadowisle.burner.v1");

type CaseInfo = { phase: number; caseNumber: number; digsUsed: number; lastHint: Hex; evidence: Hex };

export default function CasePage() {
  const { session, startBurner, connectMetaMask, resetBurner, say } = useSession();
  const { busy, run } = useRunner();
  const [balance, setBalance] = useState<bigint | null>(null);
  const [info, setInfo] = useState<CaseInfo | null>(null);
  const [cells, setCells] = useState<Record<string, number>>({});
  const [evidence, setEvidence] = useState<number | null>(null);
  const configOk = isSet(CASE_ADDRESS);

  const refresh = useCallback(async () => {
    if (!session) return;
    setBalance(await balanceOf(session.address));
    if (!configOk) return;
    const v = (await publicClient.readContract({
      address: CASE_ADDRESS,
      abi: caseAbi,
      functionName: "getCase",
      args: [session.address],
    })) as unknown as CaseInfo;
    setInfo({
      phase: Number(v.phase),
      caseNumber: Number(v.caseNumber),
      digsUsed: Number(v.digsUsed),
      lastHint: v.lastHint,
      evidence: v.evidence,
    });
  }, [session, configOk]);

  // Progress dibaca ulang dari chain: kalau burner sudah ada, pulihkan sesinya.
  useEffect(() => {
    if (!session && HAS_BURNER()) startBurner();
  }, [session, startBurner]);
  useEffect(() => {
    refresh().catch((e) => say(`✖ baca kasus: ${e.message}`));
  }, [refresh, say]);

  const startCase = () =>
    run("Mulai Kasus", async () => {
      const s = session ?? startBurner();
      say(`pemain: ${s.address} (${s.mode === "burner" ? "burner, tanpa popup" : "MetaMask"})`);
      const warm = getFhevm(); // muat WASM sambil menunggu gas
      if (s.mode === "burner") {
        const tx = await ensureGas(s.address, MIN_GAS, say);
        if (tx) say(`gas dari faucet: ${EXPLORER}/tx/${tx}`);
      }
      const r = await sendTx(s, CASE_ADDRESS, caseAbi, "startCase");
      say(`startCase: ${EXPLORER}/tx/${r.hash} · gas ${r.gasUsed} · ${r.seconds.toFixed(1)} dtk`);
      setCells({});
      setEvidence(null);
      await warm;
      await refresh();
    });

  const dig = (x: number, y: number) =>
    run(`Gali (${x},${y})`, async () => {
      if (!session) throw new Error("belum ada sesi");
      if (session.mode === "burner") await ensureGas(session.address, MIN_GAS, say);
      const r = await sendTx(session, CASE_ADDRESS, caseAbi, "dig", [x, y]);
      say(`dig: ${EXPLORER}/tx/${r.hash} · ${r.seconds.toFixed(1)} dtk`);
      const v = (await publicClient.readContract({
        address: CASE_ADDRESS,
        abi: caseAbi,
        functionName: "getCase",
        args: [session.address],
      })) as unknown as CaseInfo;
      const res = await userDecrypt(session, CASE_ADDRESS, [v.lastHint, v.evidence]);
      const hint = Number(res[v.lastHint]);
      setCells((c) => ({ ...c, [`${x},${y}`]: hint }));
      setEvidence(Number(res[v.evidence]));
      say(`petunjuk (${x},${y}): ${HINTS[hint]}`);
      await refresh();
    });

  const switchToMetaMask = () =>
    run("Pakai MetaMask", async () => {
      await connectMetaMask();
    });

  const ready = !!session && !busy && configOk;

  return (
    <>
      <p className="sub">
        THP04: klik "Mulai Kasus", browser membuat burner wallet, faucet mengisi gas, lalu semua aksi jalan tanpa popup.
      </p>
      {!configOk && (
        <section className="err">
          Alamat ShadowIsleCase belum ada. Deploy dulu (<code>npm run deploy:sepolia</code> di contracts/), lalu{" "}
          <code>npm run sync</code> di app/.
        </section>
      )}

      <section>
        <h2>Sesi</h2>
        <button onClick={startCase} disabled={!!busy || !configOk}>
          {info && info.phase > 0 ? "Mulai Kasus baru" : "Mulai Kasus"}
        </button>
        {session?.mode !== "metamask" && (
          <button className="ghost" onClick={switchToMetaMask} disabled={!!busy}>
            Pakai MetaMask sendiri
          </button>
        )}
        {session?.mode === "burner" && (
          <button className="ghost" onClick={resetBurner} disabled={!!busy}>
            Burner baru
          </button>
        )}
        {session && (
          <div className="handle">
            {session.mode === "burner" ? "burner" : "MetaMask"}: {session.address}
            {balance !== null && ` · saldo ${fmtEth(balance)} ETH`}
          </div>
        )}
        {busy && <div className="handle">⏳ {busy}…</div>}
      </section>

      {info && info.phase > 0 && (
        <section>
          <h2>
            Kasus #{info.caseNumber} · {PHASES[info.phase]}
          </h2>
          <div>
            Galian tersisa: {12 - info.digsUsed} · Bukti: {evidence ?? "?"}
          </div>
          <div className="grid">
            {Array.from({ length: 36 }, (_, i) => {
              const x = i % 6;
              const y = Math.floor(i / 6);
              const h = cells[`${x},${y}`];
              return (
                <button
                  key={i}
                  className={h === undefined ? "cell" : `cell h${h}`}
                  disabled={!ready || info.phase !== 1 || info.digsUsed >= 12}
                  onClick={() => dig(x, y)}
                  title={`(${x},${y})`}
                >
                  {h === undefined ? "" : HINTS[h]}
                </button>
              );
            })}
          </div>
        </section>
      )}
      <Log />
    </>
  );
}
