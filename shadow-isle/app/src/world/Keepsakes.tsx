import { create } from "zustand";
import { foundTone } from "../audio/sound";
import { useWorld } from "./store";
const trails = [
  ["bell", "hay-dusty", "Chapel token", "Before the first polling station, the bell called the whole town to a show of hands."],
  ["canary", "pan", "Brass whistle", "Miners learned the canary’s tune so the night shift would know when to come up."],
  ["bees", "mill", "Wax stamp", "Granny sealed letters with honey wax. Her husband kept every envelope."],
  ["bottle", "telescope", "Captain’s lens", "The lighthouse once sent a flash for each boat that came home."],
];
const key = "dmv.souvenirs.v1";
type Collection = { items: string[]; hat: string; fetch: number };
const start: Collection = JSON.parse(localStorage.getItem(key) ?? "null") ?? { items: [], hat: "", fetch: 0 };
export const collection = create(() => start);
function save(data: Partial<Collection>) {
  collection.setState(data);
  localStorage.setItem(key, JSON.stringify(collection.getState()));
}
export function award(name: string) {
  const { items } = collection.getState();
  if (items.includes(name)) return;
  save({ items: [...items, name] });
  foundTone();
  useWorld.getState().showToast(name + " · Added to your collection (N)");
}
export function returnedStick() {
  const n = Math.min(3, collection.getState().fetch + 1);
  save({ fetch: n });
  if (n === 3) award("Ballot’s deputy");
}
export function checkTrail(id: string) {
  if (id === "bell" && localStorage.getItem("dmv.button") === "lost") {
    localStorage.setItem("dmv.button", "returned");
    award("Button returned to Barley");
  }
  for (const [a, b, name] of trails) {
    if (id === a) localStorage.setItem("dmv.clue." + a, "1");
    if (id === b && localStorage.getItem("dmv.clue." + a)) award(name);
  }
  if (id === "scarecrow" && collection.getState().items.includes("Wax stamp"))
    award("Honorary crow · The scarecrow voted for corn");
}
export function Souvenirs() {
  const { items, hat, fetch } = collection();
  const complete = trails.filter((t) => items.includes(t[2])).length;
  return (
    <>
      <h3>Island errands</h3>
      <p>Ballot’s deputy · {fetch}/3 sticks returned. Befriend Ballot and press F near him.</p>
      {localStorage.getItem("dmv.button") === "lost" && <p>Barley’s button · Try ringing the chapel bell.</p>}
      <p>Look for people who need help near the south road in Dusty Hollow. Press G by their sign.</p>
      <h3>Hidden histories · {complete}/4</h3>
      {trails.map(([a, , name, lore], i) => (
        <p key={a}>
          <b>{["Dusty Hollow", "Ruby Mine", "Willow Valley", "Foggy Pier"][i]}</b> ·{" "}
          {items.includes(name)
            ? name + " — " + lore
            : localStorage.getItem("dmv.clue." + a)
              ? ["Search the hay.", "Try panning for gold.", "Wake the windmill.", "Look out to sea through the lens."][i]
              : ["Listen for a bell.", "Find the singing bird.", "Follow the buzzing.", "Read a sea letter."][i]}
        </p>
      ))}
      <h3>Local achievements</h3>
      {items.map((i) => (
        <div key={i}>★ {i}</div>
      ))}
      <h3>Hat rack</h3>
      {["", "juniper", "plum"].map((id, i) => (
        <button
          key={id}
          className={hat === id ? "" : "ghost"}
          disabled={i === 1 ? items.length === 0 : i === 2 && complete < 4}
          onClick={() => save({ hat: id })}
        >
          {["Original", "Juniper · 1 achievement", "Plum · 4 histories"][i]}
        </button>
      ))}
    </>
  );
}
