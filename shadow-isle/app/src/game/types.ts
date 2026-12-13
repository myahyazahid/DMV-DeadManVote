import type { Address, Hex } from "viem";

export enum Phase {
  None,
  Digging,
  Nights,
  Finale,
  Voted,
  Revealed,
}

export const NPC_NAMES = ["Rusty", "Ruby", "Pebble", "Tibbs"] as const;
export const DUEL_MOVES = ["Shoot", "Dodge", "Reload"] as const;
export const HINTS = ["cold", "warm", "hot", "FOUND"] as const;
export const MAX_DIGS = 12;
export const MINE_TARGET = 3;

export function mineDone(cs: Pick<CaseState, "duelRound" | "digsUsed">, evidence: number | null) {
  return cs.duelRound > 0 || cs.digsUsed >= MAX_DIGS || (evidence ?? 0) >= MINE_TARGET;
}

export function mineNext(count: number) {
  const left = MINE_TARGET - count;
  return left <= 0 ? "Travel to Dusty Hollow" : `Find ${left} more ${left === 1 ? "box" : "boxes"}`;
}

/** Status kasus yang terbaca publik dari chain (tanpa nilai rahasia). */
export type CaseState = {
  phase: Phase;
  caseNumber: number;
  digsUsed: number;
  duelRound: number;
  nightsDone: number;
  interrogations: number;
  fundAnnounced: boolean;
  bribeTaken: boolean;
  electionRecorded: boolean;
  maizeWon: boolean;
  maizeVotes: number;
  fatwellVotes: number;
  handles: {
    evX: Hex[];
    evY: Hex[];
    npcMoves: Hex[];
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
};

export type TxInfo = { hash: Hex; seconds: number; gasUsed?: bigint };

/** Isi Berkas Kasus setelah reveal: semua rahasia yang dibuka publik. */
export type CaseFile = {
  evidenceSpots: { x: number; y: number }[];
  npcMoves: number[];
  mole: number;
  evidence: number;
  fund: number;
  handles: { label: string; handle: Hex; value: string }[];
};

/**
 * Semua aksi game. Implementasi asli: kontrak ShadowIsleCase di Sepolia (chainApi).
 * Implementasi simulasi (demoApi) hanya untuk menguji alur UI tanpa Sepolia, BUKAN FHE.
 */
export interface GameApi {
  readonly kind: "chain" | "demo";
  readonly address: Address;
  readonly caseContract: Address;
  readCase(): Promise<CaseState>;
  startCase(onStatus?: (s: string) => void): Promise<TxInfo>;
  pendingDig?(): import("./dig").PendingDig | null;
  finishDig?(): void;
  dig(x: number, y: number, progress: import("./dig").Progress): Promise<{ tx: TxInfo; hint: number; evidence: number; state?: CaseState }>;
  /** `round` dan `night` menandai langkahnya, supaya percobaan ulang tidak tertukar dengan langkah berikutnya */
  duel(move: number, round: number): Promise<{ tx: TxInfo; result: number; finished: boolean; won?: boolean; evidence?: number }>;
  nightDeposit(): Promise<{ tx: TxInfo }>;
  interrogate(npc: number, night: number): Promise<{ tx: TxInfo; nervous: boolean }>;
  announceFund(): Promise<{ tx: TxInfo; ok: boolean }>;
  accuse(npc: number): Promise<{ tx: TxInfo; correct: boolean; evidence: number }>;
  acceptBribe(): Promise<{ tx: TxInfo; gold: bigint; goldHandle: Hex }>;
  /** `voteHandle` = ciphertext suara pemain. Tidak pernah bisa didekripsi siapa pun. */
  vote(maize: boolean): Promise<{ tx: TxInfo; maize: number; fatwell: number; voteHandle: Hex }>;
  recordElection(): Promise<{ tx: TxInfo }>;
  reveal(): Promise<{ tx: TxInfo; file: CaseFile }>;
  /** Dekripsi ulang lalu cek tanda tangan KMS di kontrak KMSVerifier. null = simulasi. */
  verifyProof(): Promise<{ kmsValid: boolean | null }>;
  /** Buka nilai pribadi pemain (setelah refresh). */
  readEvidence(): Promise<number | null>;
}
