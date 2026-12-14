// Implementasi GameApi di atas kontrak ShadowIsleCase (Sepolia + Zama relayer).
import { parseAbi, parseAbiItem, parseEther, zeroHash, type Abi, type Hex } from "viem";
import { abi as caseAbiRaw } from "../contracts/ShadowIsleCase.abi";
import { abi as goldAbi } from "../contracts/GoldToken.abi";
import { CASE_ADDRESS, GOLD_ADDRESS, KMS_VERIFIER } from "../config";
import { encryptBool, encryptU8, getFhevm, publicDecrypt, userDecrypt } from "../fhe/relayer";
import { ensureGas, publicClient, type Session } from "../fhe/session";
import { stage } from "./presentation";
import { sendTx, submitTx } from "../fhe/tx";
import { createDig } from "./dig";
import type { CaseFile, CaseState, GameApi } from "./types";

const caseAbi = caseAbiRaw as unknown as Abi;
const kmsAbi = parseAbi([
  "function verifyDecryptionEIP712KMSSignatures(bytes32[] handlesList, bytes decryptedResult, bytes decryptionProof) returns (bool)",
]);
/** Saldo minimal burner sebelum tx; di bawah ini minta faucet. dig ≈ 0,9 jt gas. */
const MIN_GAS = parseEther("0.003");

type RawCase = {
  phase: number | bigint;
  caseNumber: number | bigint;
  digsUsed: number | bigint;
  duelRound: number | bigint;
  nightsDone: number | bigint;
  interrogations: number | bigint;
  fundAnnounced: boolean;
  bribeTaken: boolean;
  electionRecorded: boolean;
  maizeWon: boolean;
  maizeVotesClear: number | bigint;
  fatwellVotesClear: number | bigint;
  evX: readonly Hex[];
  evY: readonly Hex[];
  npcMoves: readonly Hex[];
  evidence: Hex;
  lastHint: Hex;
  lastDuelResult: Hex;
  duelWon: Hex;
  moleIdx: Hex;
  fund: Hex;
  fundOk: Hex;
  lastClue: Hex;
  accuseCorrect: Hex;
  maizeVotes: Hex;
  fatwellVotes: Hex;
};

export function createChainApi(session: Session): GameApi {
  const me = session.address;
  let lastTally: { abi: Hex; proof: Hex } | null = null;
  // kunci publik + WASM butuh beberapa detik, jadi dimuat sebelum aksi terenkripsi pertama
  getFhevm().catch(() => undefined);

  let last: { block: bigint; at: number } | null = null;
  const send = async (fn: string, args: readonly unknown[] = []) => {
    const t = await sendTx(session, CASE_ADDRESS, caseAbi, fn, args);
    last = { block: t.blockNumber, at: Date.now() };
    return t;
  };

  const tx = async (fn: string, args: readonly unknown[] = []) => {
    if (session.mode === "burner") await ensureGas(me, MIN_GAS);
    return send(fn, args);
  };

  /**
   * Baca kontrak atas nama pemain. RPC publik memakai banyak node yang tidak selalu sinkron, jadi sesaat
   * setelah tx pembacaan dikunci ke blok tx itu. Tanpa ini, petunjuk lama bisa tampil sebagai hasil baru.
   */
  async function read(address: typeof CASE_ADDRESS, abi: Abi, functionName: string): Promise<unknown> {
    const call = (blockNumber?: bigint) =>
      publicClient.readContract({ address, abi, functionName, args: [me], blockNumber });
    if (last && Date.now() - last.at < 60_000) {
      const { block } = last;
      for (const wait of [500, 1000, 2000, 4000]) {
        try {
          return await call(block);
        } catch {
          await new Promise((r) => setTimeout(r, wait)); // node ini belum punya bloknya
        }
      }
    }
    return call();
  }

  /**
   * Aksi dua langkah: kirim transaksi, lalu dekripsi hasilnya. Kalau dekripsinya gagal dan aksi yang sama
   * dicoba lagi, transaksinya tidak dikirim dua kali.
   */
  let sent: { key: string; out: unknown } | null = null;
  async function step<S, R>(key: string, send: () => Promise<S>, read: (out: S) => Promise<R>): Promise<R> {
    const out = sent?.key === key ? (sent.out as S) : await send();
    sent = { key, out };
    const r = await read(out);
    sent = null;
    return r;
  }

  const raw = async () => (await read(CASE_ADDRESS, caseAbi, "getCase")) as RawCase;

  const mine = async (handles: Hex[]) => {
    stage("Decrypting your result");
    return userDecrypt(session, CASE_ADDRESS, handles);
  };

  const toState = (v: RawCase): CaseState => ({
    phase: Number(v.phase),
    caseNumber: Number(v.caseNumber),
    digsUsed: Number(v.digsUsed),
    duelRound: Number(v.duelRound),
    nightsDone: Number(v.nightsDone),
    interrogations: Number(v.interrogations),
    fundAnnounced: v.fundAnnounced,
    bribeTaken: v.bribeTaken,
    electionRecorded: v.electionRecorded,
    maizeWon: v.maizeWon,
    maizeVotes: Number(v.maizeVotesClear),
    fatwellVotes: Number(v.fatwellVotesClear),
    handles: {
      evX: [...v.evX],
      evY: [...v.evY],
      npcMoves: [...v.npcMoves],
      evidence: v.evidence,
      lastHint: v.lastHint,
      lastDuelResult: v.lastDuelResult,
      duelWon: v.duelWon,
      moleIdx: v.moleIdx,
      fund: v.fund,
      fundOk: v.fundOk,
      lastClue: v.lastClue,
      accuseCorrect: v.accuseCorrect,
      maizeVotes: v.maizeVotes,
      fatwellVotes: v.fatwellVotes,
    },
  });

  function digForCase(n: number) {
    return createDig(`shadowisle.dig.${CASE_ADDRESS}.${me}.${n}`.toLowerCase(), {
      async prepare(status) {
        if (session.mode === "burner") await ensureGas(me, MIN_GAS, status);
      },
      submit: (x, y) => submitTx(session, CASE_ADDRESS, caseAbi, "dig", [x, y]),
      async recover({ x, y }) {
        // Match the current encrypted hint as well as the player and square.
        // Coordinates alone could match an earlier case.
        const tip = await publicClient.getBlockNumber({ cacheTime: 0 });
        const [events, state] = await Promise.all([
          publicClient.getLogs({
            address: CASE_ADDRESS,
            event: parseAbiItem("event Dug(address indexed player, uint8 x, uint8 y, bytes32 hintHandle, uint8 digsLeft)"),
            args: { player: me }, fromBlock: tip - 512n, toBlock: tip, strict: true,
          }),
          publicClient.readContract({ address: CASE_ADDRESS, abi: caseAbi, functionName: "getCase", args: [me], blockNumber: tip }) as Promise<RawCase>,
        ]);
        if (Number(state.caseNumber) !== n) return;
        return events.find(e => e.args.x === x && e.args.y === y && e.args.hintHandle === state.lastHint)?.transactionHash;
      },
      async resolve({ hash, started }, progress, reverted) {
        const receipt = await publicClient.waitForTransactionReceipt({ hash, pollingInterval: 1500, timeout: 60_000 });
        if (receipt.status !== "success") {
          reverted();
          throw new Error("Dig reverted on Sepolia. No square was used.");
        }
        const { gasUsed, blockNumber } = receipt;
        const tx = { hash, gasUsed, seconds: (Date.now() - started) / 1000 };
        progress(4, "Reading the confirmed square");
        const v = await publicClient.readContract({
          address: CASE_ADDRESS, abi: caseAbi, functionName: "getCase", args: [me], blockNumber,
        }) as RawCase;
        if (Number(v.caseNumber) !== n) throw new Error("Case changed. Reload the game.");
        last = { block: blockNumber, at: Date.now() };
        progress(5, "Decrypting clue with Zama");
        const r = await userDecrypt(session, CASE_ADDRESS, [v.lastHint, v.evidence],
          seconds => progress(5, `Retrying Zama decryption after ${seconds}s`));
        return { tx, hint: Number(r[v.lastHint]), evidence: Number(r[v.evidence]), state: toState(v) };
      },
    });
  }
  let caseNumber: number | undefined;
  let dig: ReturnType<typeof digForCase> | undefined;

  return {
    kind: "chain",
    address: me,
    caseContract: CASE_ADDRESS,

    async readCase() {
      const state = toState(await raw());
      if (caseNumber !== state.caseNumber) {
        dig = digForCase(state.caseNumber);
        caseNumber = state.caseNumber;
      }
      return state;
    },

    async startCase(onStatus) {
      sent = null;
      if (session.mode === "burner") await ensureGas(me, MIN_GAS, onStatus);
      onStatus?.("creating the case on-chain");
      return send("startCase");
    },

    pendingDig: () => dig?.pending() ?? null,
    finishDig: () => dig?.clear(),
    async dig(x, y, progress) {
      if (!dig) throw new Error("Load the case before digging.");
      return dig.check(x, y, progress);
    },

    duel: (move, round) =>
      step(
        `duel ${round} ${move}`,
        async () => {
          stage("Encrypting your move");
          const enc = await encryptU8(CASE_ADDRESS, me, move);
          return tx("duelMove", [enc.handle, enc.inputProof]);
        },
        async (t) => {
          const v = await raw();
          const finished = Number(v.duelRound) >= 3;
          const hs = finished ? [v.lastDuelResult, v.duelWon, v.evidence] : [v.lastDuelResult];
          const r = await mine(hs);
          return {
            tx: t,
            result: Number(r[v.lastDuelResult]),
            finished,
            won: finished ? Boolean(r[v.duelWon]) : undefined,
            evidence: finished ? Number(r[v.evidence]) : undefined,
          };
        },
      ),

    async nightDeposit() {
      return { tx: await tx("nightDeposit") };
    },

    interrogate: (npc, night) =>
      step(`interrogate ${night} ${npc}`, () => tx("interrogate", [npc]), async (t) => {
        const v = await raw();
        const r = await mine([v.lastClue]);
        return { tx: t, nervous: Boolean(r[v.lastClue]) };
      }),

    announceFund: () =>
      step("announceFund", () => tx("announceFund"), async (t) => {
        const v = await raw();
        const r = await publicDecrypt([v.fundOk]);
        return { tx: t, ok: Boolean(r.clearValues[v.fundOk]) };
      }),

    accuse: (npc) =>
      step(`accuse ${npc}`, () => tx("accuse", [npc]), async (t) => {
        const v = await raw();
        const r = await mine([v.accuseCorrect, v.evidence]);
        return { tx: t, correct: Boolean(r[v.accuseCorrect]), evidence: Number(r[v.evidence]) };
      }),

    acceptBribe: () =>
      step("acceptBribe", () => tx("acceptBribe"), async (t) => {
        const bal = (await read(GOLD_ADDRESS, goldAbi as unknown as Abi, "confidentialBalanceOf")) as Hex;
        stage("Decrypting your GOLD balance");
        const r = await userDecrypt(session, GOLD_ADDRESS, [bal]);
        return { tx: t, gold: BigInt(r[bal] as bigint), goldHandle: bal };
      }),

    vote: (maize) =>
      step(
        `vote ${maize}`,
        async () => {
          stage("Encrypting your ballot");
          const enc = await encryptBool(CASE_ADDRESS, me, maize);
          return { tx: await tx("castVote", [enc.handle, enc.inputProof]), voteHandle: enc.handle };
        },
        async (out) => {
          const v = await raw();
          stage("Opening the vote totals");
          const r = await publicDecrypt([v.maizeVotes, v.fatwellVotes]);
          lastTally = { abi: r.abiEncodedClearValues, proof: r.decryptionProof };
          return { ...out, maize: Number(r.clearValues[v.maizeVotes]), fatwell: Number(r.clearValues[v.fatwellVotes]) };
        },
      ),

    async recordElection() {
      if (!lastTally) {
        const v = await raw();
        const r = await publicDecrypt([v.maizeVotes, v.fatwellVotes]);
        lastTally = { abi: r.abiEncodedClearValues, proof: r.decryptionProof };
      }
      return { tx: await tx("recordElection", [lastTally.abi, lastTally.proof]) };
    },

    async reveal() {
      const before = await raw();
      const t =
        before.phase === 5 || Number(before.phase) === 5 ? { hash: zeroHash, seconds: 0 } : await tx("revealCase");
      const v = await raw();
      const list: { label: string; handle: Hex }[] = [
        ...[0, 1, 2].flatMap((i) => [
          { label: `Evidence ${i + 1}, x`, handle: v.evX[i] },
          { label: `Evidence ${i + 1}, y`, handle: v.evY[i] },
        ]),
        ...[0, 1, 2].map((i) => ({ label: `Rusty, round ${i + 1}`, handle: v.npcMoves[i] })),
        { label: "Insider", handle: v.moleIdx },
        { label: "Evidence count", handle: v.evidence },
        { label: "Campaign fund", handle: v.fund },
      ];
      stage("Opening the case secrets");
      const r = await publicDecrypt(list.map((l) => l.handle));
      const val = (h: Hex) => Number(r.clearValues[h]);
      const file: CaseFile = {
        evidenceSpots: [0, 1, 2].map((i) => ({ x: val(v.evX[i]), y: val(v.evY[i]) })),
        npcMoves: [0, 1, 2].map((i) => val(v.npcMoves[i])),
        mole: val(v.moleIdx),
        evidence: val(v.evidence),
        fund: val(v.fund),
        handles: list.map((l) => ({ ...l, value: String(r.clearValues[l.handle]) })),
      };
      return { tx: t, file };
    },

    async verifyProof() {
      const v = await raw();
      const handles = [...v.evX, ...v.evY, ...v.npcMoves, v.moleIdx, v.evidence, v.fund];
      stage("Requesting the decryption proof");
      const r = await publicDecrypt(handles);
      // eth_call: kontraknya sendiri yang memutuskan, tanpa gas
      stage("Checking KMS signatures");
      const kmsValid = await publicClient
        .simulateContract({
          address: KMS_VERIFIER,
          abi: kmsAbi,
          functionName: "verifyDecryptionEIP712KMSSignatures",
          args: [handles, r.abiEncodedClearValues, r.decryptionProof],
          account: me,
        })
        .then((x) => x.result)
        .catch((e) => {
          // revert = tanda tangan ditolak; gangguan jaringan dilempar supaya tidak terbaca sebagai "palsu"
          if (/revert/i.test(String((e as Error).message))) return false;
          throw e;
        });
      return { kmsValid };
    },

    async readEvidence() {
      const v = await raw();
      if (v.evidence === zeroHash) return null;
      const r = await mine([v.evidence]);
      return Number(r[v.evidence]);
    },
  };
}
