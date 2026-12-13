import { useState } from "react";
import { parseEther, type Hex } from "viem";
import { abi as pipaAbi } from "../contracts/PipaFHE.abi";
import { EXPLORER, PIPA_ADDRESS, isSet } from "../config";
import { encryptU8, getFhevm, publicDecrypt, userDecrypt } from "../fhe/relayer";
import { ensureGas, publicClient } from "../fhe/session";
import { sendTx } from "../fhe/tx";
import { Log, useRunner, useSession } from "./SessionContext";

/** THP01: halaman uji pipa FHE (roll → userDecrypt → guess terenkripsi → publicDecrypt → verifikasi). */
export default function PipaPage() {
  const { session, startBurner, connectMetaMask, say } = useSession();
  const { busy, run } = useRunner();
  const [handles, setHandles] = useState<{ secret?: Hex; pub?: Hex }>({});
  const [secret, setSecret] = useState<string | null>(null);
  const [guessVal, setGuessVal] = useState(7);
  const [hit, setHit] = useState<boolean | null>(null);
  const [pubClear, setPubClear] = useState<string | null>(null);
  const [pubRes, setPubRes] = useState<{ abi: Hex; proof: Hex } | null>(null);
  const [verified, setVerified] = useState<string | null>(null);
  const configOk = isSet(PIPA_ADDRESS);

  const read = async (fn: "getSecret" | "getPublicRoll" | "getLastGuessHit") =>
    (await publicClient.readContract({
      address: PIPA_ADDRESS,
      abi: pipaAbi,
      functionName: fn,
      args: [session!.address],
    })) as Hex;

  const tx = async (fn: string, args: readonly unknown[] = []) => {
    if (session!.mode === "burner") await ensureGas(session!.address, parseEther("0.002"), say);
    const r = await sendTx(session!, PIPA_ADDRESS, pipaAbi, fn, args);
    say(`tx ${fn}: ${EXPLORER}/tx/${r.hash} · gas ${r.gasUsed}`);
  };

  const connect = (mm: boolean) =>
    run(mm ? "Sambung MetaMask" : "Pakai burner", async () => {
      const s = mm ? await connectMetaMask() : startBurner();
      say(`akun: ${s.address}`);
      await getFhevm();
      say("relayer-sdk siap (Sepolia)");
    });

  const roll = () =>
    run("1. roll()", async () => {
      await tx("roll");
      setHandles({ secret: await read("getSecret"), pub: await read("getPublicRoll") });
      setSecret(null);
      setHit(null);
      setPubClear(null);
      setPubRes(null);
      setVerified(null);
    });

  const decryptSecret = () =>
    run("2. userDecrypt secret", async () => {
      const h = handles.secret!;
      setSecret(String((await userDecrypt(session!, PIPA_ADDRESS, [h]))[h]));
    });

  const guess = () =>
    run(`3. guess(${guessVal})`, async () => {
      const enc = await encryptU8(PIPA_ADDRESS, session!.address, guessVal);
      await tx("guess", [enc.handle, enc.inputProof]);
      const h = await read("getLastGuessHit");
      setHit(Boolean((await userDecrypt(session!, PIPA_ADDRESS, [h]))[h]));
    });

  const decryptPublic = () =>
    run("4. publicDecrypt", async () => {
      const h = handles.pub!;
      const res = await publicDecrypt([h]);
      setPubClear(String(res.clearValues[h]));
      setPubRes({ abi: res.abiEncodedClearValues, proof: res.decryptionProof });
    });

  const verify = () =>
    run("5. verifyPublicRoll()", async () => {
      await tx("verifyPublicRoll", [pubRes!.abi, pubRes!.proof]);
      const [ok, v] = (await publicClient.readContract({
        address: PIPA_ADDRESS,
        abi: pipaAbi,
        functionName: "getVerifiedPublicRoll",
        args: [session!.address],
      })) as readonly [boolean, number];
      setVerified(ok ? String(v) : "belum");
    });

  const ready = !!session && !busy && configOk;

  return (
    <>
      <p className="sub">Bukti pipa FHE: browser → enkripsi → kontrak Sepolia → user decryption & public decryption.</p>
      {!configOk && <section className="err">Alamat PipaFHE belum ada. Deploy dulu lalu `npm run sync`.</section>}
      <section>
        <h2>0. Wallet</h2>
        <button onClick={() => connect(false)} disabled={!!busy}>
          Pakai burner
        </button>
        <button className="ghost" onClick={() => connect(true)} disabled={!!busy}>
          MetaMask
        </button>
        {session && <span className="handle">{session.address}</span>}
      </section>
      <section>
        <h2>1. Acak on-chain</h2>
        <button onClick={roll} disabled={!ready}>
          roll()
        </button>
        {handles.secret && <div className="handle">secret: {handles.secret}</div>}
        {handles.pub && <div className="handle">publicRoll: {handles.pub}</div>}
      </section>
      <section>
        <h2>2. User decryption</h2>
        <button onClick={decryptSecret} disabled={!ready || !handles.secret}>
          Buka angka rahasia
        </button>
        {secret !== null && <span className="val">{secret}</span>}
      </section>
      <section>
        <h2>3. Input terenkripsi</h2>
        <input
          type="number"
          min={0}
          max={15}
          value={guessVal}
          onChange={(e) => setGuessVal(Math.max(0, Math.min(15, Number(e.target.value))))}
        />{" "}
        <button onClick={guess} disabled={!ready || !handles.secret}>
          Tebak
        </button>
        {hit !== null && <span className={hit ? "val ok" : "val err"}>{hit ? "KENA!" : "meleset"}</span>}
      </section>
      <section>
        <h2>4–5. Public decryption + verifikasi</h2>
        <button onClick={decryptPublic} disabled={!ready || !handles.pub}>
          publicDecrypt
        </button>
        <button onClick={verify} disabled={!ready || !pubRes || verified !== null}>
          Verifikasi di kontrak
        </button>
        {pubClear !== null && <span className="val">{pubClear}</span>}
        {verified !== null && <div className="ok">Terverifikasi KMS: {verified}</div>}
      </section>
      {busy && <div className="handle">⏳ {busy}…</div>}
      <Log />
    </>
  );
}
