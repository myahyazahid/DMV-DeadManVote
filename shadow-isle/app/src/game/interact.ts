import { play } from "../cutscene/store";
import { useWorld, type Interactable } from "../world/store";
import type { CastId } from "../world/toon/cast";
import { useGame } from "./store";
import { MAX_DIGS, Phase } from "./types";
import { duelScore } from "./mission";

const toast = (t: string) => useWorld.getState().showToast(t);
/** Tokoh menjawab lewat kotak dialog, bersuara. */
const say = (who: CastId, name: string, ...lines: string[]) => useWorld.getState().startTalk({ id: who, who, name, lines });

/**
 * Terjemahkan interaksi (tombol E) di dunia 3D jadi aksi kontrak.
 * @returns true kalau sudah ditangani (World tidak perlu menampilkan toast bawaan)
 */
export function handleInteract(i: Interactable): boolean {
  const g = useGame.getState();
  // jalan-jalan, mengobrol, dan hal kecil lain tidak menyentuh kontrak
  const onCase = i.action.kind === "dig" || i.action.kind === "door" || i.id === "lab" || i.id.startsWith("npc-");
  if (!g.api || !onCase) return false;
  const cs = g.cs;
  const phase = cs?.phase ?? Phase.None;
  if (g.busy) {
    toast("Hold on, the transaction is still running.");
    return true;
  }
  const noCase = () => {
    toast("There is no case yet. Press Start Case first.");
    return true;
  };

  if (i.action.kind === "dig") {
    if (phase === Phase.None) return noCase();
    if (phase !== Phase.Digging || (cs && cs.duelRound > 0)) {
      toast("The dig site is closed.");
      return true;
    }
    if ((g.evidence ?? 0) >= 3) {
      toast("All 3 boxes collected · Press M for Dusty Hollow and meet Rusty.");
      return true;
    }
    if (cs && cs.digsUsed >= MAX_DIGS) {
      toast("You have used all 12 digs. Time to challenge Rusty at the Sheriff's Office.");
      return true;
    }
    const key = `${i.action.x},${i.action.y}`;
    if (g.known.cells[key] !== undefined) {
      toast(g.known.cells[key] === 3 ? "✓ Evidence already collected. Dig another brown tile." : "Already dug · Press N to review clues.");
      return true;
    }
    void g.dig(i.action.x, i.action.y);
    return true;
  }

  switch (i.id) {
    case "sheriff":
      if (phase === Phase.None) return noCase();
      if (phase === Phase.Digging) g.setPanel("duel");
      else say("rusty", "Sheriff Rusty", g.known.duelWon === true
        ? "Fair and square, detective. I'll tip my hat to that."
        : duelScore(g.known.duel, g.known.duelWon).outcome === "Lost" ? "Still my town, detective. Better luck next time."
        : duelScore(g.known.duel).outcome === "Draw" ? "Even score, detective. We’ll call it a draw." : "Our duel is over, detective.");
      return true;
    case "lab":
      if (phase === Phase.Nights) {
        g.setPanel("lab");
        return true;
      }
      return false; // dialog Dr. Ada biasa
    case "saloon":
      if (phase === Phase.None) return noCase();
      if (phase !== Phase.Finale) toast("The saloon is empty. Come back later.");
      else if (cs?.bribeTaken || g.known.bribeDeclined) toast("Fatwell's man has left.");
      else void play("bribe").then(() => useGame.getState().setPanel("bribe"));
      return true;
    case "townhall":
      if (phase === Phase.None) return noCase();
      if (phase >= Phase.Finale) g.setPanel("vote");
      else say("tibbs", "Clerk Tibbs", "Halt! No voting before the Finale.", "I have a form for impatience. It takes six weeks.");
      return true;
  }

  if (i.id.startsWith("npc-")) {
    const npc = Number(i.id.slice(4));
    if (phase !== Phase.Nights) return false;
    if (!cs || cs.interrogations >= cs.nightsDone) {
      toast(
        cs && cs.nightsDone >= 3 ? "No more questions. Make your accusation in Dr. Ada's lab." : "Pass the night in Dr. Ada's lab first.",
      );
      return true;
    }
    void g.interrogate(npc);
    return true;
  }
  return false;
}
