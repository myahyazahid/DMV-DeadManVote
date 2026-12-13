import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { forgetBurner, getBurnerSession, getMetaMaskSession, type Session } from "../fhe/session";

type Ctx = {
  session: Session | null;
  startBurner: () => Session;
  connectMetaMask: () => Promise<Session>;
  resetBurner: () => void;
  log: string[];
  say: (m: string) => void;
};

const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const say = useCallback(
    (m: string) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l].slice(0, 200)),
    [],
  );

  const startBurner = useCallback(() => {
    const s = getBurnerSession();
    setSession(s);
    return s;
  }, []);
  const connectMetaMask = useCallback(async () => {
    const s = await getMetaMaskSession();
    setSession(s);
    return s;
  }, []);
  const resetBurner = useCallback(() => {
    forgetBurner();
    setSession(null);
  }, []);

  return (
    <SessionCtx.Provider value={{ session, startBurner, connectMetaMask, resetBurner, log, say }}>
      {children}
    </SessionCtx.Provider>
  );
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("useSession di luar SessionProvider");
  return c;
}

/** Jalankan aksi dengan label + durasi di log. */
export function useRunner() {
  const { say } = useSession();
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(
    async (label: string, fn: () => Promise<void>) => {
      setBusy(label);
      const t0 = performance.now();
      try {
        await fn();
        say(`✔ ${label} (${((performance.now() - t0) / 1000).toFixed(1)} dtk)`);
      } catch (e) {
        say(`✖ ${label}: ${(e as Error).message ?? e}`);
        console.error(e);
      } finally {
        setBusy(null);
      }
    },
    [say],
  );
  return { busy, run };
}

export function Log() {
  const { log } = useSession();
  return (
    <section>
      <h2>Log</h2>
      <pre>{log.join("\n") || "—"}</pre>
    </section>
  );
}
