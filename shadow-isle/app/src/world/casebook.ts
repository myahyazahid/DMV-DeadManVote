import { create } from "zustand";
type Notes = {
  spots?: Record<string,[number,number]>;
  stickies?: string[];
  inks?: Record<string,string>;
  talks?: Record<string,string[]>;
 leads: string[]; links: string[]; marked: number[]; suspect: number; memo: string };
const blank = (): Notes => ({ leads: [], links: [], marked: [], suspect: -1, memo: "" });
export const book = create(() => ({ key: "", notes: blank(), lens: false, tail: null as null | number }));
export function bindCase(key: string) {
  if (book.getState().key === key) return;
  const raw = (key.startsWith("dmv.notes.demo.")?sessionStorage:localStorage).getItem(key);
  book.setState({ key, notes: raw ? JSON.parse(raw) : blank(), lens: false, tail: null });
}
export function writeNotes(patch: Partial<Notes>) {
  const { notes, key } = book.getState();
  const updated = { ...notes, ...patch };
  book.setState({ notes: updated });
  if (key) (key.startsWith("dmv.notes.demo.")?sessionStorage:localStorage).setItem(key, JSON.stringify(updated));
}
export function lead(line: string) {
  const { leads } = book.getState().notes;
  if (!leads.includes(line)) writeNotes({ leads: [...leads, line] });
}
export const ezra = "Ezra Pike died in 1871. His name appears on three later rolls.";
export const ash = "Oil on a scrap of paper from the fire pit.";
export const trail = "Two narrow wheel tracks lead from Town Hall to the fire.";
// Violet markers are journal leads. The gold beacon belongs to the chapter.
export const townClues = [
  { line: trail, x: 2.3, z: 6, hint: "Inspect the wheel marks near Town Hall" },
  { line: ash, x: 0.4, z: 20.4, hint: "Follow the tracks to the ashes by the fire" },
  { line: ezra, x: -31, z: 5, hint: "E · Read Ezra Pike’s grave in the west cemetery" },
];
export function nextTownClue(leads: readonly string[]) {
  return townClues.find(clue => !leads.includes(clue.line));
}
export const reports = ["Rusty", "Ruby", "Pebble", "Tibbs"].map((name) => name + " visited the footbridge at dusk.");
export const alibiFollowups = [
  "I crossed the bridge to post a letter to my daughter. Read it if you must.",
  "The bridge has the best echo. That's where I rehearse.",
  "I wash my brushes there. The river runs black for a minute.",
  "I counted the planks. The invoice says there are three more.",
];
export function followup(npc: number) {
  const clues = book.getState().notes.leads;
  if (!clues.includes(reports[npc]) && !clues.includes(trail) && !clues.includes(ash)) return [];
  const question = clues.includes(reports[npc]) ? "Why the bridge?" : "Recognise the cart?";
  const reply =
    question === "Why the bridge?"
      ? alibiFollowups[npc]
      : [
          "That cart belongs to the counting house.",
          "The left wheel squeaks in B flat.",
          "Black grease. Ruined a pair of boots.",
          "Cart 17. Signed out without my stamp.",
        ][npc];
  return [{ label: question, lines: [reply], run: () => lead(["Rusty", "Ruby", "Pebble", "Tibbs"][npc] + " — " + reply) }];
}
