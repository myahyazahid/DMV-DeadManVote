import { AUTO_PITCH, PITCH } from "../menu/mode";
import { beginShot, endShot, type Shot } from "./presentation";
import { create } from "zustand";
import { book, followup } from "../world/casebook";
import { personal } from "../world/stories";
import { playerPos } from "../world/store";
import { burst, pulse } from "../world/fx";
import type { Hex } from "viem";
import { play, playDuring } from "../cutscene/store";
import { useWorld } from "../world/store";
import { HINTS, MAX_DIGS, mineNext, NPC_NAMES, Phase, type CaseFile, type CaseState, type GameApi, type TxInfo } from "./types";
import { mission } from "./mission";
import { runChecks, type Check } from "./verify";

export type Panel = "pause" | "room" | "book" | "duel" | "lab" | "bribe" | "vote" | "file" | null;

/** Hal yang hanya diketahui pemain (hasil dekripsi). Disimpan di localStorage supaya selamat dari refresh. */
export type Known = {
  cells: Record<string, number>;
  duel: { round: number; move: number; result: number }[];
  duelWon?: boolean;
  beforeDuel?: number;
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
  digProgress: { step: number; label: string; since: number } | null;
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
const INTRO_SEEN = "shadowisle.prologue.v2";
const emptyKnown = (): Known => ({ cells: {}, duel: [], clues: [] });
const keyFor = (api: GameApi, n: number) => `shadowisle.known.${api.kind}.${api.address}.${n}`.toLowerCase();
const toast = (t: string) => useWorld.getState().showToast(t);

export const useGame = create<GameState>((set, get) => {
  const saveKnown = (k: Known) => {
    const { api, cs } = get();
    set({ known: k });
    if (!AUTO_PITCH && api && cs?.caseNumber)
      (api.kind==="demo"?sessionStorage:localStorage).setItem(keyFor(api, cs.caseNumber), JSON.stringify(k));
  };
  const patch = (p: Partial<Known>) => saveKnown({ ...get().known, ...p });

  /** Jalankan aksi: busy label, tangkap error, lalu baca ulang status dari chain. */
  async function act(shot: Shot, label: string, fn: (api: GameApi) => Promise<void>, isDig = false) {
    const { api, busy } = get();
    if (!api || busy) return;
    const pending = api.pendingDig?.();
    if (pending && !isDig) {
      offerResume(pending);
      return;
    }
    const chainDig = isDig && api.kind === "chain";
    const previousTx = get().lastTx;
    beginShot(shot);
    set({ busy: label, error: null, retry: null });
    try {
      await fn(api);
      if (!chainDig) await get().refresh();
    } catch (e) {
      const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message ?? String(e);
      if (get().api !== api) return;
      set({ error: msg.split("\n")[0].slice(0, 160), retry: chainDig && !api.pendingDig?.() ? null : () => void act(shot, label, fn, isDig) });
      console.error(e);
      if (chainDig) return;
      // tx bisa saja sudah masuk walau dekripsinya gagal, jadi status tetap dibaca ulang
      await get()
        .refresh()
        .catch(() => undefined);
      const cs = get().cs;
      if (cs && cs.phase >= Phase.Voted && !cs.electionRecorded) {
        set({ error: "Your vote is saved. Record the count to finish the election.", retry: null });
      }
    } finally {
      const { lastTx, error } = get();
      endShot(!error && api.kind === "chain" && lastTx !== previousTx ? lastTx?.hash : undefined);
      set({ busy: null, digProgress: null });
    }
  }

  function offerResume({ x, y }: { x: number; y: number }) {
    set({ error: `Square (${x},${y}) still needs a result. Check it without submitting another dig.`,
      retry: () => void get().dig(x, y) });
  }

  return {
    api: null,
    digProgress: null,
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
        const raw = AUTO_PITCH ? null : (api.kind === "chain" ? localStorage:sessionStorage).getItem(keyFor(api, cs.caseNumber));
        const known = raw ? (JSON.parse(raw) as Known) : emptyKnown();
        const collected = Object.values(known.cells).filter(hint => hint === 3).length;
        set({ known, file: null, checks: null, evidence: cs.phase === Phase.Digging &&
          Object.keys(known.cells).length === cs.digsUsed ? collected : null });
        const pending = api.pendingDig?.();
        if (pending) offerResume(pending);
        else if (cs.phase !== Phase.None) {
          api
            .readEvidence()
            .then((e) => {
              if (get().api === api && get().cs === cs) set({ evidence: e });
            })
            .catch(() => {});
        }
      }
      set({ cs });
    },

    startCase: () =>
      act("start", "Opening a new case", async (api) => {
        const work = api.startCase((s) => set({ busy: `Opening the case: ${s}` }));
        // prolog hanya di kasus pertama, sekaligus menutup waktu tunggu faucet + transaksi
        const t = PITCH || localStorage.getItem(INTRO_SEEN) ? await work : await playDuring("prologue", work);
        if (!PITCH) localStorage.setItem(INTRO_SEEN, "1");
        set({ lastTx: t, evidence: 0 });
        useWorld.setState({ dugCells: {} });
        await get().refresh();
        const h = get().cs?.handles;
        if (h) patch({ sealed: [...h.evX, ...h.evY, ...h.npcMoves, h.moleIdx] });
        toast("Investigate Old Ruby Mine · Find the three original ballot boxes.");
      }),

    dig: async (x, y) => {
      const pending = get().api?.pendingDig?.();
      if (pending && (pending.x !== x || pending.y !== y)) return offerResume(pending);
      if (get().known.cells[`${x},${y}`] !== undefined && !pending) return;
      await act("dig", `Digging square (${x},${y})`, async (api) => {
        const key = `${x},${y}`;
        useWorld.setState((s) => ({ digging: key, dugCells: { ...s.dugCells, [key]: true } }));
        const since = Date.now();
        const r = await api.dig(x, y, (step, label) => set({ digProgress: { step, label, since } }))
          .catch((e) => {
            // transaksi gagal: kembalikan petak supaya tidak terlihat sudah digali
            useWorld.setState((s) => {
              const { [key]: _, ...dugCells } = s.dugCells;
              return { dugCells };
            });
            throw e;
          })
          .finally(() => useWorld.setState({ digging: null }));
        if (get().api !== api) return;
        if(r.hint===3)burst({x:playerPos.x,z:playerPos.z,y:1,n:34,color:["#ffdc65","#fff4cc","#e69638"],up:4,life:1.4});
        pulse(r.hint === 3 ? "found" : r.hint === 0 ? "cold" : "examining");
        set({ lastTx: r.tx, evidence: r.evidence, cs: r.state ?? get().cs });
        patch({ cells: { ...get().known.cells, [key]: r.hint } });
        api.finishDig?.();
        const used = r.state?.digsUsed ?? (get().cs?.digsUsed ?? 0) + 1;
        const next = used >= MAX_DIGS || r.evidence >= 3 ? "Chapter complete · M for Dusty Hollow" : mineNext(r.evidence);
        toast(r.hint === 3 ? `✓ Evidence collected (${r.evidence}/3) · ${next}`
          : used >= MAX_DIGS ? `No digs left · ${next}`
          : `Clue: ${HINTS[r.hint].toUpperCase()} — ${["try 3+ squares away","try two squares away","check adjacent squares, including diagonals"][r.hint]}`);
      }, true);
    },

    duel: (move) => {
      // dicatat di luar aksinya, karena ronde di chain sudah maju saat dicoba ulang
      const round = (get().cs?.duelRound ?? 0) + 1;
      return act("duel", "Duel: 3, 2, 1, draw!", async (api) => {
        const r = await playDuring(round === 1 ? "standoff" : "draw", api.duel(move, round), (r) => ({
          reaction: (["thinking", "touche", "tooBad"] as const)[r.result],
          result: [
            "Both of us moved the same way. Nobody falls.",
            "You got me, stranger. Fair and square.",
            "Too slow, stranger. My move was locked before you woke up.",
          ][r.result],
        }));
        const beforeDuel = get().evidence;
        set({ lastTx: r.tx, ...(r.evidence !== undefined ? { evidence: r.evidence } : {}) });
        patch({
          duel: [...get().known.duel, { round, move, result: r.result }],
          ...(r.finished ? { duelWon: r.won, beforeDuel: beforeDuel ?? undefined } : {}),
        });
        toast(["A draw!", "You won this round!", "Rusty won this round."][r.result]);
      });
    },

    nightDeposit: () =>
      act("night", "Night falls and the four suspects pay in", async (api) => {
        const r = await api.nightDeposit();
        set({ lastTx: r.tx, panel: null });
        toast("Night complete · Press E beside one suspect to question them.");
      }),

    interrogate: (npc) =>
      act("question", `Questioning ${NPC_NAMES[npc]}`, async (api) => {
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
      act("fund", "Announcing the state of the fund", async (api) => {
        const r = await api.announceFund();
        set({ lastTx: r.tx });
        patch({ fundOk: r.ok });
        toast(r.ok ? "News: the campaign fund is FULL." : "News: the campaign fund is SHORT. There is a thief!");
      }),

    accuse: async (npc) => {
      const cs = get().cs;
      if (cs?.phase !== Phase.Nights || cs.nightsDone < 3 || cs.interrogations < 3) return;
      return act("accuse", `Accusing ${NPC_NAMES[npc]}`, async (api) => {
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
        toast(r.correct ? "Correct · +2 evidence" : "Wrong suspect · Evidence unchanged");
      });
    },

    acceptBribe: () =>
      act("bribe", "Taking the 50 GOLD", async (api) => {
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

    vote: async (maize) => {
      if (get().cs?.phase !== Phase.Finale) return;
      return act("vote", "The Five Keepers open the result", async (api) => {
        if (get().cs?.phase !== Phase.Finale) return;
        const score = (r: { maize: number; fatwell: number }) => ({ maize: String(r.maize), fatwell: String(r.fatwell) });
        const r = await playDuring("fiveKeepers", api.vote(maize), score);
        set({ lastTx: r.tx, busy: "Filing the signed count at Town Hall" });
        patch({ votedMaize: maize, voteHandle: r.voteHandle, tally: { maize: r.maize, fatwell: r.fatwell } });
        const rec = api.recordElection();
        rec.catch(() => undefined); // ditangani di await bawah, setelah cutscene
        const { cells, accused } = get().known;
        await play(r.maize > r.fatwell ? "endingMaize" : "endingFatwell", {
          ...score(r),
          boxes: String(Object.values(cells).filter(h => h === 3).length),
          insider: accused?.correct ? NPC_NAMES[accused.npc] : "Unconfirmed",
          registry: book.getState().notes.leads.some(l => l.startsWith("Registry matched")) ? "3 false entries" : "Disputed",
        });
        set({ lastTx: (await rec).tx });
      });
    },

    finishElection: () =>
      act("count", "Opening the election result", async (api) => {
        const r = await api.recordElection();
        set({ lastTx: r.tx });
      }),

    reveal: () =>
      act("reveal", "Opening the Case File", async (api) => {
        const r = await api.reveal();
        set({ file: r.file, checks: null, panel: "file", ...(r.tx.seconds ? { lastTx: r.tx } : {}) });
      }),

    verify: () =>
      act("verify", "Checking the decryption proof with the KMSVerifier contract", async (api) => {
        const proof = await api.verifyProof();
        await get().refresh();
        const { cs, known, file } = get();
        if (cs && file) set({ checks: runChecks(cs, known, file, proof) });
      }),
  };
});

/** Tujuan saat ini, untuk HUD. */
export function objective(cs: CaseState | null, evidence: number | null): string {
  const task = mission(cs, evidence);
  if (task.target === "field") return "At Old Ruby Mine, red means adjacent (including diagonals), yellow means two tiles away and blue means three or more. Green means collected.";
  const location = task.area ? { dusty: "Dusty Hollow", valley: "Willow Valley", mine: "Old Ruby Mine" }[task.area] : "";
  return [location, task.goal, task.tip].filter(Boolean).join(" · ");
}
