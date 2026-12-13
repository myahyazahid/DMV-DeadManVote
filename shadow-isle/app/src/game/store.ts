import { create } from "zustand";
import { followup } from "../world/casebook";
import { personal } from "../world/stories";
import { playerPos } from "../world/store";
import { burst, pulse } from "../world/fx";
import type { Hex } from "viem";
import { play, playDuring } from "../cutscene/store";
import { useWorld } from "../world/store";
import { HINTS, MAX_DIGS, NPC_NAMES, Phase, type CaseFile, type CaseState, type GameApi, type TxInfo } from "./types";
import { runChecks, type Check } from "./verify";

export type Panel = "pause" | "room" | "book" | "duel" | "lab" | "bribe" | "vote" | "file" | null;

/** Hal yang hanya diketahui pemain (hasil dekripsi). Disimpan di localStorage supaya selamat dari refresh. */
export type Known = {
  cells: Record<string, number>;
  duel: { round: number; move: number; result: number }[];
  duelWon?: boolean;
  clues: { night: number; npc: number; nervous: boolean }[];
  fundOk?: boolean;
  accused?: { npc: number; correct: boolean };
  gold?: string;
  bribeDeclined?: boolean;
  votedMaize?: boolean;
  tally?: { maize: number; fatwell: number };
  /** handle rahasia saat kasus dibuka, untuk membuktikan nilainya tidak pernah diganti */
  sealed?: Hex[];
  voteHandle?: Hex;
  goldHandle?: Hex;
};

type GameState = {
  api: GameApi | null;
  cs: CaseState | null;
  evidence: number | null;
  known: Known;
  file: CaseFile | null;
  busy: string | null;
  panel: Panel;
  lastTx: TxInfo | null;
  error: string | null;
  /** ulangi aksi yang gagal. Transaksi yang sudah masuk tidak dikirim dua kali. */
  retry: (() => void) | null;
  dismissError: () => void;
  judgeOpen: boolean;
  checks: Check[] | null;
  setJudge: (open: boolean) => void;
  setApi: (api: GameApi | null) => Promise<void>;
  setPanel: (p: Panel) => void;
  refresh: () => Promise<void>;
  startCase: () => Promise<void>;
  dig: (x: number, y: number) => Promise<void>;
  duel: (move: number) => Promise<void>;
  nightDeposit: () => Promise<void>;
  interrogate: (npc: number) => Promise<void>;
  announceFund: () => Promise<void>;
  accuse: (npc: number) => Promise<void>;
  acceptBribe: () => Promise<void>;
  declineBribe: () => void;
  vote: (maize: boolean) => Promise<void>;
  /** lanjutkan pemilu yang suaranya sudah masuk tapi hasilnya belum tercatat */
  finishElection: () => Promise<void>;
  reveal: () => Promise<void>;
  verify: () => Promise<void>;
};

const SUSPECTS = ["rusty", "ruby", "pebble", "tibbs"] as const;
/** Jawaban saat ditanyai: [tenang, gelisah]. */
export const ALIBIS = [
  ["I was polishing my badge all night. You can see your face in it.", "Me? I was... polishing. My badge. Both of them. I mean, the one!"],
  ["I sang until two, darling. Forty witnesses, and none of them sober.", "I was singing! Alone. In the dark. Very, very quietly."],
  ["I was asleep, mister! I dream about shoes.", "I d-didn't see any money! Nobody said money? Oh no."],
  ["At my desk. I have the receipt, and a receipt for the receipt.", "My papers are in order! Do not look at the papers!"],
];
const INTRO_SEEN = "shadowisle.prologue.v1";
const emptyKnown = (): Known => ({ cells: {}, duel: [], clues: [] });
const keyFor = (api: GameApi, n: number) => `shadowisle.known.${api.kind}.${api.address}.${n}`.toLowerCase();
const toast = (t: string) => useWorld.getState().showToast(t);

export const useGame = create<GameState>((set, get) => {
  const saveKnown = (k: Known) => {
    const { api, cs } = get();
    set({ known: k });
    if (api && cs?.caseNumber)
      (api.kind==="demo"?sessionStorage:localStorage).setItem(keyFor(api, cs.caseNumber), JSON.stringify(k));
  };
  const patch = (p: Partial<Known>) => saveKnown({ ...get().known, ...p });

  /** Jalankan aksi: busy label, tangkap error, lalu baca ulang status dari chain. */
  async function act(label: string, fn: (api: GameApi) => Promise<void>) {
    const { api, busy } = get();
    if (!api || busy) return;
    set({ busy: label, error: null, retry: null });
    try {
      await fn(api);
      await get().refresh();
    } catch (e) {
      const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message ?? String(e);
      set({ error: msg.split("\n")[0].slice(0, 160), retry: () => void act(label, fn) });
      console.error(e);
      // tx bisa saja sudah masuk walau dekripsinya gagal, jadi status tetap dibaca ulang
      await get()
        .refresh()
        .catch(() => undefined);
    } finally {
      set({ busy: null });
    }
  }

  return {
    api: null,
    cs: null,
    evidence: null,
    known: emptyKnown(),
    file: null,
    busy: null,
    panel: null,
    lastTx: null,
    error: null,
    retry: null,
    dismissError: () => set({ error: null, retry: null }),
    judgeOpen: false,
    checks: null,
    setJudge: (judgeOpen) => set({ judgeOpen }),

    async setApi(api) {
      set({ api, cs: null, evidence: null, known: emptyKnown(), file: null, checks: null, panel: null, error: null, retry: null });
      if (api) await get().refresh();
    },
    setPanel: (panel) => set({ panel }),

    async refresh() {
      const { api } = get();
      if (!api) return;
      const cs = await api.readCase();
      const prev = get().cs;
      if (prev?.caseNumber !== cs.caseNumber) {
        // kasus berganti (atau baru dimuat): ambil catatan pribadi dari localStorage
        const raw = (api.kind === "chain" ? localStorage:sessionStorage).getItem(keyFor(api, cs.caseNumber));
        set({ known: raw ? (JSON.parse(raw) as Known) : emptyKnown(), file: null, checks: null });
        if (cs.phase !== Phase.None) {
          api
            .readEvidence()
            .then((e) => set({ evidence: e }))
            .catch(() => {});
        }
      }
      set({ cs });
    },

    startCase: () =>
      act("Opening a new case", async (api) => {
        const work = api.startCase((s) => set({ busy: `Opening the case: ${s}` }));
        // prolog hanya di kasus pertama, sekaligus menutup waktu tunggu faucet + transaksi
        const t = localStorage.getItem(INTRO_SEEN) ? await work : await playDuring("prologue", work);
        localStorage.setItem(INTRO_SEEN, "1");
        set({ lastTx: t, evidence: 0 });
        useWorld.setState({ dugCells: {} });
        await get().refresh();
        const h = get().cs?.handles;
        if (h) patch({ sealed: [...h.evX, ...h.evY, ...h.npcMoves, h.moleIdx] });
        toast("Case opened. Chapter 1: find 3 pieces of evidence in Old Ruby Mine.");
      }),

    dig: (x, y) =>
      act(`Digging square (${x},${y})`, async (api) => {
        const key = `${x},${y}`;
        useWorld.setState((s) => ({ digging: key, dugCells: { ...s.dugCells, [key]: true } }));
        // animasi menggali berjalan selama transaksi, minimal 3 detik
        const [r] = await Promise.all([api.dig(x, y), new Promise((ok) => setTimeout(ok, 3000))])
          .catch((e) => {
            // transaksi gagal: kembalikan petak supaya tidak terlihat sudah digali
            useWorld.setState((s) => {
              const { [key]: _, ...dugCells } = s.dugCells;
              return { dugCells };
            });
            throw e;
          })
          .finally(() => useWorld.setState({ digging: null }));
        if(r.hint===3)burst({x:playerPos.x,z:playerPos.z,y:1,n:34,color:["#ffdc65","#fff4cc","#e69638"],up:4,life:1.4});
        pulse(r.hint === 3 ? "found" : r.hint === 0 ? "cold" : "examining");
        set({ lastTx: r.tx, evidence: r.evidence });
        patch({ cells: { ...get().known.cells, [key]: r.hint } });
        toast(r.hint === 3 ? `FOUND! You now have ${r.evidence} evidence.` : `Clue: ${HINTS[r.hint].toUpperCase()} — ${["try 3+ squares away","try two squares away","check adjacent squares, including diagonals"][r.hint]}`);
      }),

    duel: (move) => {
      // dicatat di luar aksinya, karena ronde di chain sudah maju saat dicoba ulang
      const round = (get().cs?.duelRound ?? 0) + 1;
      return act("Duel: 3, 2, 1, draw!", async (api) => {
        const r = await playDuring(round === 1 ? "standoff" : "draw", api.duel(move, round), (r) => ({
          reaction: (["thinking", "touche", "tooBad"] as const)[r.result],
          result: [
            "Both of us moved the same way. Nobody falls.",
            "You got me, stranger. Fair and square.",
            "Too slow, stranger. My move was locked before you woke up.",
          ][r.result],
        }));
        set({ lastTx: r.tx, ...(r.evidence !== undefined ? { evidence: r.evidence } : {}) });
        patch({
          duel: [...get().known.duel, { round, move, result: r.result }],
          ...(r.finished ? { duelWon: r.won } : {}),
        });
        toast(["A draw!", "You won this round!", "Rusty won this round."][r.result]);
      });
    },

    nightDeposit: () =>
      act("Night falls and the four suspects pay in", async (api) => {
        const r = await api.nightDeposit();
        set({ lastTx: r.tx });
        toast("All four paid into the Honest Campaign Fund. Is one of them stealing?");
      }),

    interrogate: (npc) =>
      act(`Questioning ${NPC_NAMES[npc]}`, async (api) => {
        const night = get().cs?.nightsDone ?? 0;
        const r = await api.interrogate(npc, night);
        set({ lastTx: r.tx });
        patch({ clues: [...get().known.clues, { night, npc, nervous: r.nervous }] });
        useWorld.getState().startTalk({
          id: `npc-${npc}`,
          choices: [...(personal(`npc-${npc}`, Phase.Nights)??[]),...followup(npc)],
          who: SUSPECTS[npc],
          reaction: r.nervous
            ? (["well", "what", "question", "noNo"] as const)[npc]
            : (["thinking", "noWorries", "okay", "nowThen"] as const)[npc],
          name: NPC_NAMES[npc],
          lines: [ALIBIS[npc][r.nervous ? 1 : 0], `*${NPC_NAMES[npc]} looks ${r.nervous ? "NERVOUS. Keep an eye on this one." : "calm."}`],
        });
      }),

    announceFund: () =>
      act("Announcing the state of the fund", async (api) => {
        const r = await api.announceFund();
        set({ lastTx: r.tx });
        patch({ fundOk: r.ok });
        toast(r.ok ? "News: the campaign fund is FULL." : "News: the campaign fund is SHORT. There is a thief!");
      }),

    accuse: (npc) =>
      act(`Accusing ${NPC_NAMES[npc]}`, async (api) => {
        const r = await api.accuse(npc);
        set({ lastTx: r.tx, evidence: r.evidence, panel: null });
        patch({ accused: { npc, correct: r.correct } });
        await get().refresh();
        await play("fiveKeys", {
          reaction: r.correct ? "thanks" : "sigh",
          verdict: r.correct
            ? `You were right. ${NPC_NAMES[npc]} was the Insider. That gives us two more pieces of evidence.`
            : `It was not ${NPC_NAMES[npc]}. The real Insider slipped away with the fund.`,
        });
        toast(
          r.correct
            ? `Correct! ${NPC_NAMES[npc]} was the Insider. +2 evidence.`
            : "Wrong person. The Insider got away with the fund.",
        );
      }),

    acceptBribe: () =>
      act("Taking the 50 GOLD", async (api) => {
        const r = await api.acceptBribe();
        set({ lastTx: r.tx, panel: null });
        patch({ gold: r.gold.toString(), goldHandle: r.goldHandle });
        toast(`Your encrypted GOLD balance: ${r.gold}. Fatwell still cannot see your vote.`);
      }),

    declineBribe: () => {
      patch({ bribeDeclined: true });
      set({ panel: null });
      toast("You turned down the bribe.");
    },

    vote: (maize) =>
      act("The Five Keepers open the result", async (api) => {
        const score = (r: { maize: number; fatwell: number }) => ({ maize: String(r.maize), fatwell: String(r.fatwell) });
        const r = await playDuring("fiveKeepers", api.vote(maize), score);
        set({ lastTx: r.tx, busy: "Filing the signed count at Town Hall" });
        patch({ votedMaize: maize, voteHandle: r.voteHandle, tally: { maize: r.maize, fatwell: r.fatwell } });
        const rec = api.recordElection();
        rec.catch(() => undefined); // ditangani di await bawah, setelah cutscene
        await play(r.maize > r.fatwell ? "endingMaize" : "endingFatwell", score(r));
        set({ lastTx: (await rec).tx });
      }),

    finishElection: () =>
      act("Opening the election result", async (api) => {
        const r = await api.recordElection();
        set({ lastTx: r.tx });
      }),

    reveal: () =>
      act("Opening the Case File", async (api) => {
        const r = await api.reveal();
        set({ file: r.file, checks: null, panel: "file", ...(r.tx.seconds ? { lastTx: r.tx } : {}) });
      }),

    verify: () =>
      act("Checking the decryption proof with the KMSVerifier contract", async (api) => {
        const proof = await api.verifyProof();
        await get().refresh();
        const { cs, known, file } = get();
        if (cs && file) set({ checks: runChecks(cs, known, file, proof) });
      }),
  };
});

/** Tujuan saat ini, untuk HUD. */
export function objective(cs: CaseState | null): string {
  if (!cs || cs.phase === Phase.None) return "Press Start Case to open your first case.";
  switch (cs.phase) {
    case Phase.Digging:
      return cs.duelRound > 0
        ? `Chapter 2: finish the duel at the Sheriff's Office (round ${cs.duelRound + 1} of 3).`
        : `Chapter 1: dig for evidence in Old Ruby Mine (${MAX_DIGS - cs.digsUsed} digs left). Then challenge Rusty at the Sheriff's Office in Dusty Hollow.`;
    case Phase.Nights:
      return cs.nightsDone < 3
        ? `Chapter 3: in Willow Valley, enter Dr. Ada's lab to pass night ${cs.nightsDone + 1} of 3. Question one suspect each night.`
        : "Chapter 3: the three nights are over. Enter Dr. Ada's lab to accuse the Insider.";
    case Phase.Finale:
      return "Finale: someone is waiting for you at the Saloon. Then vote at Town Hall.";
    case Phase.Voted:
      return "The election is over. Go to Town Hall for the result and the Case File.";
    case Phase.Revealed:
      return "Case closed. Every secret is open in the Case File.";
  }
  return "";
}
