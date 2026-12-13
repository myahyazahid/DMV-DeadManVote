import { useEffect } from "react";
import { play, useCutscene } from "../cutscene/store";
import { useGame } from "../game/store";
import { useWorld } from "../world/store";

function openMenu() {
  const w = useWorld.getState();
  const g = useGame.getState();
  if (useCutscene.getState().active || w.trip || w.arriving || w.digging || w.talk ||
      g.busy || g.panel || g.judgeOpen || g.error || document.querySelector("dialog[open]")) return;
  void play("opening", { resume: "1" });
}

export function MenuButton() {
  const film = useCutscene(s => !!s.active);
  const blocked = useWorld(s => !!(s.trip || s.arriving || s.digging || s.talk));
  const busy = useGame(s => !!(s.busy || s.panel || s.judgeOpen || s.error));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== "KeyQ" || e.repeat || e.ctrlKey || e.altKey || e.metaKey ||
          (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]")) return;
      openMenu();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return <button disabled={film || blocked || busy} aria-keyshortcuts="Q" onClick={openMenu}>
    Main Menu (Q)
  </button>;
}
