import type { Hex } from "viem";

export type PendingDig = { x: number; y: number; hash?: Hex; started: number };
export type Progress = (step: number, label: string) => void;
export const DIG_TIMEOUT = 45_000;

// A timeout ends the UI wait only. Keep the single wallet request alive and
// reuse its promise until the caller has saved the decrypted clue.
export function createDig<T>(storageKey: string, actions: {
  prepare: (status: (label: string) => void) => Promise<void>;
  submit: (x: number, y: number) => Promise<Hex>;
  recover?: (dig: PendingDig) => Promise<Hex | undefined>;
  resolve: (dig: PendingDig & { hash: Hex }, status: Progress, reverted: () => void) => Promise<T>;
}) {
  let pending: PendingDig | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  let work: Promise<T> | undefined;
  let listener: Progress | undefined;
  let stage: [number, string] = [1, "Checking gas"];
  function report(step: number, label: string) {
    stage = [step, label];
    listener?.(...stage);
  }
  function clear() {
    localStorage.removeItem(storageKey);
    pending = null;
    work = undefined;
  }
  async function run(dig: PendingDig, resume: boolean) {
    if (resume && !dig.hash) {
      report(3, "Looking for your dig on Sepolia");
      const saved: PendingDig | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      dig.hash = saved?.hash && saved.x === dig.x && saved.y === dig.y && saved.started === dig.started
        ? saved.hash : await actions.recover?.(dig);
      if (!dig.hash) throw new Error("Submission status unknown. Check your wallet activity. No second dig was sent.");
      localStorage.setItem(storageKey, JSON.stringify(dig));
    }
    if (!dig.hash) {
      report(1, "Checking gas");
      try {
        await actions.prepare(label => report(1, label));
      } catch (error) {
        clear();
        throw error;
      }
      report(2, "Submitting dig · Check your wallet if prompted");
      // Record the intent before handing control to the wallet. An ambiguous
      // network failure must never turn a status check into another write.
      localStorage.setItem(storageKey, JSON.stringify(dig));
      try {
        dig.hash = await actions.submit(dig.x, dig.y);
      } catch (error) {
        const e = error as { walk?: (fn: (cause: { code?: number; name?: string }) => boolean) => unknown; code?: number };
        if (e.code === 4001 || e.walk?.(cause => cause.code === 4001 || cause.name === "EstimateGasExecutionError")) clear();
        throw error;
      }
      localStorage.setItem(storageKey, JSON.stringify(dig));
    }
    report(3, "Waiting for Sepolia confirmation");
    return actions.resolve({ ...dig, hash: dig.hash }, report, clear);
  }
  return {
    pending: () => pending,
    clear,
    async check(x: number, y: number, progress: Progress) {
      if (pending && (pending.x !== x || pending.y !== y))
        throw new Error(`Finish square (${pending.x},${pending.y}) first.`);
      listener = progress;
      if (work) progress(...stage);
      else {
        const resume = !!pending;
        pending ??= { x, y, started: Date.now() };
        work = run(pending, resume).catch(error => {
          work = undefined;
          throw error;
        });
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([work, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(
            `Still waiting after 45s · ${stage[1]}. Check again without sending another transaction.`
          )), DIG_TIMEOUT);
        })]);
      } finally {
        clearTimeout(timer);
        listener = undefined;
      }
    },
  };
}
