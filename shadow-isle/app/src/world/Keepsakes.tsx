import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Group } from "three";
import { preferences } from "../menu/preferences";
import { seal, spring, workshop } from "./toon/zama";
import { bake } from "./toon/geo";
import { burst } from "./fx";
import { playerPos, type LocationId } from "./store";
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
type Collection = { coins?: string[]; items: string[]; hat: string; fetch: number };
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
const mints = [
  { at: "dusty", x: spring[0] - 2.1, z: spring[1] + .5, hint: "Fountain garden" },
  { at: "dusty", x: 18.1, z: 18.2, hint: "Water tower" },
  { at: "mine", x: 4.2, z: -8.45, hint: "Golden crystals" },
  { at: "valley", x: workshop[0] - 1, z: workshop[1] - 1.75, hint: "Quill Engine" },
  { at: "pier", x: -19.9, z: -7.2, hint: "Lighthouse" },
] as const;

function Coin({ mint }: { mint: typeof mints[number] }) {
  const coin = useMemo(() => {
    const g = new Group();
    seal(g, [0,0,0], .235);
    return bake(g);
  }, []);
  const { x, z, hint } = mint;
  useFrame(({ clock }) => {
    const t = preferences.getState().reduced ? 0 : clock.elapsedTime;
    coin.position.set(x, .85 + Math.sin(t*2.6)*.1, z);
    coin.rotation.y = t*1.65;
    const w = useWorld.getState();
    if (w.trip || w.scenic || w.talk || w.mapOpen || playerPos.y > 1.2 || Math.hypot(playerPos.x-x,playerPos.z-z) > .94) return;
    const found = collection.getState().coins ?? [];
    if (found.includes(hint)) return;
    const coins = [...found, hint];
    const complete = coins.length === mints.length;
    save(complete ? { coins, hat: "zama" } : { coins });
    burst({x,y:1,z,color:["#ffcc00","#fff8ab"],n:18,up:3});
    foundTone();
    w.showToast(complete ? "Five coins! Golden Zama hat equipped." : "Zama coin · " + coins.length + "/" + mints.length);
  });
  return <primitive object={coin} dispose={null} />;
}

export function ZamaCoins({ at }: { at: LocationId }) {
  const coins = collection(s => s.coins);
  return mints.filter(m => m.at === at && !coins?.includes(m.hint)).map(m => <Coin key={m.hint} mint={m} />);
}

export function Souvenirs() {
  const { items, hat, fetch, coins = [] } = collection();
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
      <h3>Zama coins · {coins.length}/{mints.length}</h3>
      <p>Look beyond the east corral for the fountain and west of the barn for the Quill Engine. Collect all five coins for the Golden Zama hat.</p>
      {mints.map(m => <div key={m.hint}>{coins.includes(m.hint) ? "★" : "☆"} {m.hint}</div>)}
      <h3>Hat rack</h3>
      {["", "juniper", "plum", "zama"].map((id, i) => (
        <button
          key={id}
          className={hat === id ? "" : "ghost"}
          disabled={id === "zama" ? coins.length < mints.length : i === 1 ? items.length === 0 : i === 2 && complete < 4}
          onClick={() => save({ hat: id })}
        >
          {["Original", "Juniper · 1 achievement", "Plum · 4 histories", "Golden Zama · 5 coins"][i]}
        </button>
      ))}
    </>
  );
}
