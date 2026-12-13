import { useEffect, useState } from "react";
import CasePage from "./pages/CasePage";
import PipaPage from "./pages/PipaPage";
import WorldPage from "./pages/WorldPage";
import { SessionProvider } from "./pages/SessionContext";

type Page = "world" | "case" | "pipa";

export default function App() {
  const [page, setPage] = useState<Page>((location.hash.slice(1) as Page) || "world");
  useEffect(() => {
    const onHash = () => setPage((location.hash.slice(1) as Page) || "world");
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const go = (p: Page) => {
    setPage(p);
    location.hash = p;
  };
  return (
    <SessionProvider>
      <main>
        <h1>Shadow Isle</h1>
        <nav>
          <button className={page === "world" ? "" : "ghost"} onClick={() => go("world")}>
            Dunia 3D (THP05)
          </button>
          <button className={page === "case" ? "" : "ghost"} onClick={() => go("case")}>
            Mulai Kasus (THP04)
          </button>
          <button className={page === "pipa" ? "" : "ghost"} onClick={() => go("pipa")}>
            Pipa FHE (THP01)
          </button>
        </nav>
        {page === "world" ? <WorldPage /> : page === "case" ? <CasePage /> : <PipaPage />}
      </main>
    </SessionProvider>
  );
}
