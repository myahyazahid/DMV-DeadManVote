import { useGame } from "../game/store";
import { gustStrength } from "./toon/breeze";
import { Phase } from "../game/types";
import { period } from "./Daylight";
import type { LocationId } from "./store";
import { useBallots } from "./ballots";

const voices: Record<string, [string, string]> = {
  penny: ["Back for the evening edition?", "You again! That's two sightings. Now it's a story."],
  pete: ["Interest brings you back, I see.", "Another visit? I'll put it on your tab."],
  annie: ["Mind the sparks, hat boy.", "Give me a second. Hot iron doesn't wait for detectives."],
  moss: ["I know your footsteps now.", "Back so soon? Good. I prefer visitors who can leave."],
  clerk: ["I kept your place in line.", "Forty years of faces. Yours I remember."],
  fatwell: ["My favourite little nuisance.", "Again? My secretary is going to need a bigger book."],
  button: ["You came back! You're it!", "Pip says you can be the referee."],
  pip: ["I've been practising since you left.", "Did you bring a stopwatch this time?"],
  maize: ["I kept a slice warm for you.", "There you are. I was starting to worry."],
  barley: ["The hens remember your boots.", "Don't let me catch you counting chickens again."],
  lab: ["Back already? Good. Hold this.", "Another question? That makes two of us."],
  foreman: ["Still got all your toes? Good.", "Back for another shift, detective?"],
  nugget: ["Still no gold in that hat?", "I saved you a spot on the bank."],
  flint: ["Let me finish this swing first.", "You again! Take the spare gloves."],
  coral: ["Back to try your luck?", "The fish asked where you'd gone."],
  brine: ["Welcome back aboard, landlubber.", "You found your sea legs yet?"],
  sol: ["Hold that pose again, please.", "I got the hat right this time."],
  marina: ["You came back for the whale, didn't you?", "Still watching the horizon?"],
  birch: ["There are your tracks again.", "I knew that whistle was you."],
  digby: ["Ah! My favourite field assistant.", "Back to test my theory?"],
};

const farewells: Record<string, string> = {
  penny: "I saved you the first copy. No charge, just this once.",
  pete: "The count balanced. I checked it twice.",
  moss: "For once, my neighbours slept through election day.",
  pip: "We counted the race again. Ballot won fair and square.",
  button: "Next time I'm running for mayor. Or just running.",
  annie: "No more false bottoms. I can get back to horseshoes.",
  brine: "I put the count in the ship's log. This page stays put.",
  foreman: "The crew wants you in the photograph. Bring the hat.",
  lab: "We counted every vote, William. I still don't know yours. Good.",
};

// Hanya frekuensi kunjungan. Jangan simpan isi jawaban atau pilihan pemilih.
export function conversation(id: string, location: LocationId, lines: string[]) {
  const voice = voices[id];
  if (!voice) return lines;
  const { api, cs, known, evidence } = useGame.getState();
  const key = ["dmv.visits", api?.kind, api?.address, cs?.caseNumber ?? 0, id].join(".");
  const n = Number(localStorage.getItem(key)) || 0;
  localStorage.setItem(key, String(n + 1));
  const when = period(cs);
  if ((cs?.phase ?? 0) >= Phase.Voted) {
    const score = known.tally;
    if (id === "fatwell" && (!score || score.fatwell > score.maize))
      return [
        score ? "They chose me! What do I do with all these spare ballots?" : "Nobody told me waiting would take this long.",
      ];
    if (farewells[id]) return [farewells[id]];
    if (n > 0 && id !== "maize") return [voice[n % 2], "You gave us a count we could trust."];
    return lines;
  }
  if (when === "night") {
    if (id === "button" || id === "pip") return ["Shhh. We're racing in our dreams. Ballot's still winning."];
    if (id === "annie" || id === "flint") return ["Shift's over. Let my hands rest till morning."];
    if (id === "penny") return ["Keep it down. I'm listening for the midnight wagon.", ...lines.slice(1)];
  }
  if (id === "button" && useBallots.getState().found.length > 0)
    return [`You found ${useBallots.getState().found.length} of the twelve! I knew you could jump.`];
  if (id === "penny" && cs?.phase === Phase.Digging && (evidence ?? 0) > 0)
    return ["The miners say you found something. Can I quote you on that?", "No names, I promise."];
  if (id === "foreman" && (evidence ?? 0) > 0)
    return ["You found something under all that rock. I owe the crew a pie.", ...lines.slice(-1)];
  if (id === "annie" && known.duelWon) return ["You beat Rusty? I'll stamp the date on my anvil."];
  if (n === 0) return lines;
  const greeting = voice[(n - 1) % 2];
  if (gustStrength.value > .72 && n % 2 === 0)
    return ["Hold on to that hat! The wind's picking up.", ...lines.slice(-1)];
  // Cuaca yang terlihat di lokasi saat ini. Sistem cuaca dinamis menyusul di IMPROVE04.
  if (n % 3 === 0 && location === "pier")
    return ["That haze makes a short pier look endless. Mind your step.", ...lines.slice(-1)];
  if (n % 3 === 0 && location === "dusty" && when === "day")
    return ["That sun's baking the road. Stay in the shade.", ...lines.slice(-1)];
  if (when === "morning" && id === "barley") return ["Early start again? The hens beat us both."];
  return [greeting, ...lines.slice(-1)];
}
