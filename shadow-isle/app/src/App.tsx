import { AUTO_PITCH, CLEAN_PITCH, FILM_VERSION, READER_PITCH } from "./menu/mode";
import { lazy, Suspense, useEffect, useState } from "react";
import CasePage from "./pages/CasePage";
import PipaPage from "./pages/PipaPage";
import WorldPage from "./pages/WorldPage";
import { SessionProvider } from "./pages/SessionContext";

type Page = "world" | "case" | "pipa";
const PAGES: Record<Page, string> = { world: "Game", case: "Case test", pipa: "FHE pipeline test" };
const readPage = (): Page => {
  const p = location.hash.slice(1);
  return p in PAGES ? (p as Page) : "world";
};

const Reader = lazy(() => import("./pitch/v10/Reader"));
const Automatic = lazy(() => {
  if (FILM_VERSION === "v7") return import("./pitch/v7/Film");
  if (FILM_VERSION === "v8") return import("./pitch/v8/Film");
  return import("./pitch/v9/Film");
});
export default function App() {
  if (AUTO_PITCH) return <main className="wide"><Suspense fallback="Loading Shadow Isle…">{READER_PITCH && !CLEAN_PITCH ? <Reader /> : <Automatic />}</Suspense></main>;
  return <InteractiveApp />;
}

function InteractiveApp() {
  const [page, setPage] = useState<Page>(readPage);
  useEffect(() => {
    const onHash = () => setPage(readPage());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  // halaman uji dibuka lewat #case dan #pipa, tidak ditampilkan ke pemain
  return (
    <SessionProvider>
      <main className={page === "world" ? "wide" : ""}>
        {page !== "world" && <header>
          <h1>DMV: Dead Men Vote</h1>
            <nav>
              {(Object.keys(PAGES) as Page[]).map((p) => (
                <button key={p} className={page === p ? "" : "ghost"} onClick={() => (location.hash = p)}>
                  {PAGES[p]}
                </button>
              ))}
            </nav>
        </header>}
        {page === "world" ? <WorldPage /> : page === "case" ? <CasePage /> : <PipaPage />}
      </main>
    </SessionProvider>
  );
}
