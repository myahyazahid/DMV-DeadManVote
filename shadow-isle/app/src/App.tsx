import { lazy, Suspense, useEffect, useState } from "react";
import CasePage from "./pages/CasePage";
import PipaPage from "./pages/PipaPage";
import WorldPage from "./pages/WorldPage";
import { SessionProvider } from "./pages/SessionContext";

// howler hanya dibutuhkan halaman dunia
const Extras = lazy(() => import("./audio/Extras"));

type Page = "world" | "case" | "pipa";
const PAGES: Record<Page, string> = { world: "Game", case: "Case test", pipa: "FHE pipeline test" };
const readPage = (): Page => {
  const p = location.hash.slice(1);
  return p in PAGES ? (p as Page) : "world";
};

export default function App() {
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
        <header>
          <h1>DMV: Dead Men Vote</h1>
          {page === "world" ? (
            <Suspense fallback={null}>
              <Extras />
            </Suspense>
          ) : (
            <nav>
              {(Object.keys(PAGES) as Page[]).map((p) => (
                <button key={p} className={page === p ? "" : "ghost"} onClick={() => (location.hash = p)}>
                  {PAGES[p]}
                </button>
              ))}
            </nav>
          )}
        </header>
        {page === "world" ? <WorldPage /> : page === "case" ? <CasePage /> : <PipaPage />}
      </main>
    </SessionProvider>
  );
}
