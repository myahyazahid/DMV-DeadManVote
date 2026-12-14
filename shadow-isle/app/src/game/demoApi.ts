// SIMULASI aturan ShadowIsleCase di browser, nilai rahasia disimpan polos di memori dan opsional di sesi tab demo.
// BUKAN FHE dan bukan on-chain. Hanya untuk menguji alur UI tanpa Sepolia (buka dengan ?demo).
import { zeroHash, type Hex } from "viem";
import { Phase, type CaseFile, type CaseState, type GameApi, type TxInfo } from "./types";

const randomInt = (n: number) => Math.floor(Math.random() * n);
const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));
const fakeHash = (): Hex => `0x${Array.from({ length: 64 }, () => randomInt(16).toString(16)).join("")}` as Hex;

const zeros = (): Hex[] => [zeroHash, zeroHash, zeroHash];

export function createDemoApi(delayMs = 600, storage?:Storage, r = randomInt): GameApi {
  let caseNumber = 0;
  let s = blank();
  const slot="dmv.demo.v1";
  try {
    const raw=storage?.getItem(slot);
    if(raw){
      const saved=JSON.parse(raw);
      if(Number.isInteger(saved.caseNumber)&&saved.caseNumber>0&&saved.s?.ev?.length===3&&saved.s.h){
        caseNumber=saved.caseNumber;
        s=saved.s;
      }
    }
  } catch { /* Storage may be unavailable in private mode. */ }

  function blank() {
    return {
      phase: Phase.None as Phase,
      digsUsed: 0,
      duelRound: 0,
      nightsDone: 0,
      interrogations: 0,
      fundAnnounced: false,
      bribeTaken: false,
      electionRecorded: false,
      maizeWon: false,
      ev: [] as { x: number; y: number }[],
      found: [false, false, false],
      evidence: 0,
      npcMoves: [] as number[],
      pw: 0,
      nw: 0,
      mole: 0,
      fund: 50,
      maize: 0,
      fatwell: 0,
      h: {
        evX: zeros(),
        evY: zeros(),
        npcMoves: zeros(),
        evidence: zeroHash,
        lastHint: zeroHash,
        lastDuelResult: zeroHash,
        duelWon: zeroHash,
        moleIdx: zeroHash,
        fund: zeroHash,
        fundOk: zeroHash,
        lastClue: zeroHash,
        accuseCorrect: zeroHash,
        maizeVotes: zeroHash,
        fatwellVotes: zeroHash,
      } as CaseState["handles"],
    };
  }

  const tx = async (): Promise<TxInfo> => {
    await wait(delayMs);
    try {storage?.setItem(slot,JSON.stringify({s,caseNumber}))} catch { /* Keep the live demo playable. */ }
    return { hash: fakeHash(), seconds: delayMs / 1000 };
  };
  /** handle palsu baru untuk nilai yang berubah, meniru perilaku handle di chain */
  const touch = (...ks: (keyof CaseState["handles"])[]) => {
    for (const k of ks) (s.h as Record<string, Hex | Hex[]>)[k] = Array.isArray(s.h[k]) ? zeros().map(fakeHash) : fakeHash();
  };
  const need = (p: Phase) => {
    if (s.phase !== p) throw new Error(`WrongPhase(${Phase[s.phase]})`);
  };

  const state = (): CaseState => ({
    phase: s.phase,
    caseNumber,
    digsUsed: s.digsUsed,
    duelRound: s.duelRound,
    nightsDone: s.nightsDone,
    interrogations: s.interrogations,
    fundAnnounced: s.fundAnnounced,
    bribeTaken: s.bribeTaken,
    electionRecorded: s.electionRecorded,
    maizeWon: s.maizeWon,
    maizeVotes: s.electionRecorded ? s.maize : 0,
    fatwellVotes: s.electionRecorded ? s.fatwell : 0,
    handles: { ...s.h },
  });

  return {
    kind: "demo",
    address: "0xDe00000000000000000000000000000000000000",
    caseContract: "0xDe00000000000000000000000000000000000001",
    readCase: async () => state(),
    async startCase() {
      s = blank();
      caseNumber++;
      s.ev = [0, 1, 2].map(() => ({ x: r(6), y: r(6) }));
      s.npcMoves = [r(3), r(3), r(3)];
      s.mole = r(4);
      touch("evX", "evY", "npcMoves", "moleIdx", "evidence", "fund");
      s.phase = Phase.Digging;
      return tx();
    },
    async dig(x, y) {
      need(Phase.Digging);
      if (s.digsUsed >= 12) throw new Error("NoDigsLeft");
      let best = 255;
      s.ev.forEach((e, i) => {
        if (s.found[i]) return;
        const d = Math.max(Math.abs(e.x - x), Math.abs(e.y - y));
        if (d === 0) {
          s.found[i] = true;
          s.evidence++;
        }
        best = Math.min(best, d);
      });
      s.digsUsed++;
      touch("lastHint", "evidence");
      return { tx: await tx(), hint: 3 - Math.min(best, 3), evidence: s.evidence };
    },
    async duel(move) {
      need(Phase.Digging);
      const p = move % 3;
      const diff = (p + 3 - s.npcMoves[s.duelRound]) % 3;
      if (diff === 1) s.pw++;
      if (diff === 2) s.nw++;
      s.duelRound++;
      touch("lastDuelResult");
      const finished = s.duelRound === 3;
      let won: boolean | undefined;
      if (finished) {
        won = s.pw > s.nw;
        if (won) s.evidence++;
        else if (s.nw > s.pw && s.evidence > 0) s.evidence--;
        s.phase = Phase.Nights;
        touch("duelWon", "evidence");
      }
      return { tx: await tx(), result: diff, finished, won, evidence: finished ? s.evidence : undefined };
    },
    async nightDeposit() {
      need(Phase.Nights);
      if (s.nightsDone >= 3) throw new Error("AlreadyDone");
      for (let i = 0; i < 4; i++) {
        const amt = 8 + r(8);
        s.fund += i === s.mole ? -amt : amt;
      }
      s.nightsDone++;
      touch("fund");
      return { tx: await tx() };
    },
    async interrogate(npc) {
      need(Phase.Nights);
      if (s.interrogations >= s.nightsDone) throw new Error("NoNightToInterrogate");
      s.interrogations++;
      touch("lastClue");
      const truth = npc === s.mole;
      return { tx: await tx(), nervous: r(4) === 0 ? !truth : truth };
    },
    async announceFund() {
      need(Phase.Nights);
      s.fundAnnounced = true;
      touch("fundOk");
      return { tx: await tx(), ok: s.fund >= 120 };
    },
    async accuse(npc) {
      need(Phase.Nights);
      if (s.nightsDone < 3) throw new Error("WrongPhase");
      const correct = npc === s.mole;
      if (correct) s.evidence += 2;
      s.phase = Phase.Finale;
      touch("accuseCorrect", "evidence");
      return { tx: await tx(), correct, evidence: s.evidence };
    },
    async acceptBribe() {
      need(Phase.Finale);
      if (s.bribeTaken) throw new Error("AlreadyDone");
      s.bribeTaken = true;
      return { tx: await tx(), gold: 50n, goldHandle: fakeHash() };
    },
    async vote(maize) {
      need(Phase.Finale);
      const t = 26 + 5 * Math.min(s.evidence, 6);
      s.maize = maize ? 1 : 0;
      for (let i = 0; i < 20; i++) if (r(64) < t) s.maize++;
      s.fatwell = 21 - s.maize;
      s.phase = Phase.Voted;
      touch("maizeVotes", "fatwellVotes");
      return { tx: await tx(), maize: s.maize, fatwell: s.fatwell, voteHandle: fakeHash() };
    },
    async recordElection() {
      s.electionRecorded = true;
      s.maizeWon = s.maize > s.fatwell;
      return { tx: await tx() };
    },
    async reveal() {
      const alreadyRevealed = s.phase === Phase.Revealed;
      s.phase = Phase.Revealed;
      const t = alreadyRevealed ? { hash: zeroHash, seconds: 0 } : await tx();
      const file: CaseFile = {
        evidenceSpots: s.ev,
        npcMoves: s.npcMoves,
        mole: s.mole,
        evidence: s.evidence,
        fund: s.fund,
        handles: [],
      };
      return { tx: t, file };
    },
    verifyProof: async () => ({ kmsValid: null }),
    readEvidence: async () => (s.phase === Phase.None ? null : s.evidence),
  };
}
