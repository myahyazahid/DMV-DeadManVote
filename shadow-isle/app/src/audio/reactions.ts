import type { CastId } from "../world/toon/cast";

// Awal dan panjang tiap rekaman utuh di reactions.mp3 (milidetik).
export const REACTIONS = {
  remember: [120, 549],
  thankYou: [829, 588],
  hmm: [1577, 814],
  theyLie: [2551, 900],
  nice: [3611, 497],
  morning: [4268, 418],
  hereWeGo: [4846, 660],
  welcome: [5666, 570],
  comingThrough: [6396, 740],
  alright: [7296, 1120],
  sigh: [8576, 900],
  hey: [9636, 480],
  nowThen: [10276, 1042],
  digDeep: [11478, 870],
  dare: [12508, 770],
  thinking: [13438, 392],
  touche: [13990, 575],
  tooBad: [14725, 650],
  thanks: [15535, 780],
  helloFriends: [16475, 997],
  who: [17632, 356],
  see: [18148, 497],
  heyYou: [18805, 497],
  gotThat: [19462, 445],
  truth: [20067, 670],
  shallWe: [20897, 660],
  whatToDo: [21717, 1146],
  done: [23023, 480],
  noNo: [23663, 905],
  enough: [24728, 720],
  thankYouMaize: [25608, 1050],
  ohHello: [26818, 791],
  isThatSo: [27769, 909],
  howdy: [28838, 570],
  well: [29568, 470],
  hello: [30198, 509],
  hi: [30867, 505],
  brightHi: [31532, 537],
  help: [32229, 1222],
  howGoing: [33611, 819],
  what: [34590, 756],
  why: [35506, 592],
  greeting: [36258, 575],
  question: [36993, 358],
  hiThere: [37511, 466],
  alrightThen: [38137, 970],
  no: [39267, 470],
  holyCow: [39897, 836],
  heyThere: [40893, 790],
  okay: [41843, 750],
  surprised: [42753, 584],
  helloThere: [43497, 506],
  noWorries: [44163, 1240],
} as const;

export type Reaction = keyof typeof REACTIONS;

// Satu sapaan di awal percakapan. Baris lanjutan hanya bersuara bila ada respons yang cocok.
const greetings: Partial<Record<CastId, Reaction>> = {
  ada: "help", rusty: "greeting", ruby: "howGoing", pebble: "hiThere", tibbs: "nowThen",
  petugas: "ohHello", mandor: "well", maize: "hi", fatwell: "heyThere", jack: "heyYou",
  sol: "hmm", digby: "alrightThen", birch: "welcome", marina: "helloThere",
  penny: "brightHi", annie: "hi", pete: "hello", moss: "thinking", button: "hey",
  nugget: "howdy", barley: "morning", brine: "howdy", coral: "helloThere", flint: "heyThere",
};

export function talkReaction(who: CastId, line: number, text: string): Reaction | undefined {
  if (who === "ada" && text.startsWith("The ink works")) return "helloFriends";
  if (who === "fatwell" && text.startsWith("A temporary setback")) return "noNo";
  if (who === "mandor" && text.startsWith("Three pieces")) return "digDeep";
  if (who === "maize" && text.startsWith("You did it")) return "thankYouMaize";
  if (who === "tibbs" && text.startsWith("Halt!")) return "no";
  if (who === "rusty" && text.startsWith("Our duel")) return "tooBad";
  if (who==="maize" && text.startsWith("Take the end")) return "thankYouMaize";
  if (who==="rusty" && text.startsWith("Fatwell bought")) return "sigh";
  if (who==="ada" && text.startsWith("I took my")) return "thinking";
  if (who==="pip") return "heyThere";
  if (line === 0) return greetings[who];
  if (line !== 1) return;
  if (who === "maize" && text.startsWith("Four people")) return "who";
  if (who === "penny" && text.startsWith("No case")) return "sigh";
  if (who === "penny" && text.startsWith("Someone is robbing")) return "surprised";
  if (who === "maize" && text.startsWith("Nobody will see")) return "noWorries";
  if (who === "annie") return "hmm";
  if (who === "tibbs") return "okay";
  if (who === "flint") return "question";
  if (who === "moss") return "holyCow";
  if (who === "nugget") return "nowThen";
  if (who === "pete") return "question";
  if (who === "barley") return "nice";
  if (who === "coral") return "hmm";
}
