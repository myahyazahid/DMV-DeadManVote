import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { DEMO, pendingStart } from "../menu/mode";
import { useWorld } from "../world/store";
import { useCutscene } from "../cutscene/store";
import { createChainApi } from "../game/chainApi";
import { createDemoApi } from "../game/demoApi";
import { handleInteract } from "../game/interact";
import { useGame } from "../game/store";
import { getBurnerSession } from "../fhe/session";
import { useSession } from "./SessionContext";

// three.js + R3F cukup besar, jadi dimuat hanya saat halaman dunia dibuka.
// HUD ikut lazy karena panelnya memakai potret tokoh yang dirender dengan three.js.
const World = lazy(() => import("../world/World"));
const GameHud = lazy(() => import("../game/GameHud").then((m) => ({ default: m.GameHud })));

const HAS_BURNER = () => !!localStorage.getItem("shadowisle.burner.v1");

export default function WorldPage() {
  const { session, startBurner } = useSession();
  const setApi = useGame((s) => s.setApi);
  const api = useGame((s) => s.api);
  const [note, setNote] = useState<string>();


  // Use a local simulation when requested or when Sepolia is not configured.
  useEffect(() => {
    if (DEMO) {
      if (api?.kind !== "demo") void setApi(createDemoApi(600,sessionStorage));
      return;
    }
    const s = session ?? (HAS_BURNER() ? startBurner() : null);
    if (s && api?.address !== s.address) setApi(createChainApi(s)).catch((e) => setNote(`Could not read your case from Sepolia. Reload the page to try again. (${e.message.split("\n")[0]})`));
  }, [session, api, setApi, startBurner]);

  const start = useCallback(async () => {
    let g = useGame.getState();
    if (!g.api && !DEMO) {
      const s = session ?? startBurner() ?? getBurnerSession();
      await setApi(createChainApi(s));
      g = useGame.getState();
    }
    await g.startCase();
  }, [session, startBurner, setApi]);

  const inFilm = useCutscene(s => !!s.active);
  const arriving = useWorld(s => s.arriving);
  useEffect(() => {
    if (inFilm || arriving || !pendingStart.current) return;
    pendingStart.current = false;
    void start().catch(() => setNote("Could not open the case. Check your connection and try again."));
  }, [inFilm, arriving, start]);

  // mode simulasi: pegangan untuk uji otomatis (pindah lokasi + interaksi tanpa berjalan)
  useEffect(() => {
    if (!DEMO) return;
    void import("../world/locations").then(({ LOCATION_DEFS }) => {
      Object.assign(window, {
        __game: useGame,
        __interact: async (id: string) => {
          const { useWorld } = await import("../world/store");
          const def = LOCATION_DEFS[useWorld.getState().location];
          const it = def.interactables.find((i) => i.id === id);
          if (!it) throw new Error(`interactable ${id} tidak ada di lokasi ini`);
          return handleInteract(it);
        },
      });
    });
  }, []);

  return (
    <>
      <Suspense fallback={<section>Loading the island…</section>}>
        <World pitchStart={start} onAction={handleInteract} hud={<GameHud onStart={start} canStart note={note} />} />
      </Suspense>
    </>
  );
}
