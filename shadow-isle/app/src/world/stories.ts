import { Phase } from "../game/types";
import type { Talk } from "./store";

const memories: Record<string, [string, ...string[]]> = {
  maize: [
    "Tell me about your husband.",
    "He'd wake me up before dawn on election day. Said we ought to beat the queue.",
    "There were six people in town back then. Two of them were us.",
    "When I saw his name on that new roll, I reached for his hand. Twelve years gone and I still do that.",
    "I want to remember how he laughed. They can keep their list.",
  ],
  lab: [
    "Why did you leave the Academy?",
    "I took my first ink to Fatwell ten years ago. He asked if he could read just one name.",
    "I told him no. By supper my desk was empty. Dangerous mathematics, they called it.",
    "Granny sent a wagon for me. Half full of corn, half full of books.",
  ],
  "npc-0": [
    "Why carry his badge?",
    "Fatwell bought my daughter's farm debt. One wrong word and he'd take the place.",
    "She caught me hiding the letters. Told me she'd rather lose the land than lose her old man.",
  ],
  "npc-1": [
    "Were you always a singer?",
    "I counted votes once. I kept the first box they asked me to burn.",
    "People sing in my saloon because they know I can keep a secret.",
  ],
  "npc-2": [
    "What are you saving up for?",
    "Two pairs of shoes. One for me, one for my brother.",
    "We've been taking turns going to school. He gets the days with spelling.",
  ],
  "npc-3": [
    "Why all the paperwork?",
    "I once filed a complaint against the Governor. It vanished.",
    "Now I stamp everything three times. One for the office, one for me, one for whoever comes looking.",
  ],
};
const goodbye: Record<string, string> = {
  "npc-0": "If you pass my daughter's place, tell her I finally spoke.",
  "npc-1": "Next time you're here, the first song is yours.",
  "npc-2": "Come back next term. I'll spell your whole name.",
  "npc-3": "Your departure form is ready. I left the date blank.",
  lab: "I saved you a desk in the barn. Come back when you're ready for dangerous mathematics.",
  maize: "Take the rest for the road. And write when you get there, child.",
};
export function personal(id: string, phase: Phase): Talk["choices"] {
  const entry = memories[id];
  if (!entry) return;
  const [label, ...lines] = entry;
  const choices: NonNullable<Talk["choices"]> = [{ label, lines }];
  if (id === "maize")
    choices.push({
      label: "Stay for corn bread",
      meal: true,
      lines: [
        "Take the end piece. The crust is the best bit.",
        "*Granny breaks the loaf in two and slides the bigger half to William.",
        "I used to bake one loaf on Sundays. Then the neighbours got wind of it. Now it's four.",
        ...(localStorage.getItem("dmv.ballot.friend")
          ? ["*Ballot rests his chin on William's boot. Granny sets a bowl of water beside him."]
          : []),
        "You'll always have a place at this table.",
      ],
    });
  if (phase >= Phase.Voted) choices.push({ label: "Say goodbye", lines: [goodbye[id]] });
  return choices;
}
