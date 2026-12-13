// Willow Valley: lab Dr. Ada dan empat tersangka (dipakai juga oleh cutscene), pertanian Granny Maize, kolam, dan padang seberang sungai.
import { workshop } from "../toon/zama";
import { engine } from "../toon/engine";
import { preferences } from "../../menu/preferences";
import { Group } from "three";
import { CALLS, sfx, splash } from "../../audio/sound";
import { useGame } from "../../game/store";
import { book } from "../casebook";
import { Phase } from "../../game/types";
import { Npc, type Person } from "../Character";
import { scatterFeed, type Pet } from "../Critter";
import { burst, pulse, since, splashAt } from "../fx";
import { playerPos, type Collider } from "../store";
import type { CastId } from "../toon/cast";
import { G, M, blob, flat } from "../toon/geo";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { along, doIt, Flame, inside, Moving, read, solids, trunks, spot, Static, toast, wall } from "./kit";
import { BROOK, onDock, VALLEY_LAND, valleyWild } from "./wild-valley";
import { explore } from "./wild-kit";

const PI = Math.PI;
const RIVER = BROOK;
const POND = { x: 21, z: 4.5, r: 3.6 };
const onBridge = (x: number, z: number) => Math.abs(x - 4) < 0.95 && Math.abs(z - 12.9) < 2.2;
const pond = (x: number, z: number) => Math.hypot(x - POND.x, z - POND.z) < POND.r * 0.93;

/** Pohon inti (juga terlihat di cutscene): [x, z, ukuran, willow]. */
const WILLOWS = [[-12, 4.85, 1.06], [12.5, 6.5, 1], [-7.5, 9, 0.95]];
const TREES = [[15, -11.5, 1.15], [-14.5, -10.5, 1.2], [0.5, -12.3, 1.05], [-29, -11, 1.4], [27.5, -11.5, 1.3], [-21, 18.5, 1.5], [22, 20, 1.4], [-8, 22, 1.2], [13, 23.5, 1.3], [29.5, 12, 1.2], [-29, 14, 1.2]];
const APPLES = [[16.5, 18.5, 1], [19, 23.5, 1.05], [9.5, 19, 0.95]];
const ROCKS = [[-10, 11.6, 0.7], [9.5, 15.6, 0.9], [14.6, 0.5, 0.9], [-26.5, 23.5, 1.3], [30, 24.5, 1.2]];
const CORN = [-27, -5.4, -17.6, 2.4] as const;
const rows = (x: number, z: number) => Math.abs(x + 23) < 0.75 || Math.abs(z + 0.6) < 1.05; // lorong menuju orang-orangan sawah

const core: Collider[] = [
  spot(-7, -7, 8, 6), spot(...workshop,1.2,2.05),
  spot(7, -8.2, 8.6, 0.4),
  spot(7, -6.2, 7, 0.8), // barisan 4 NPC
  spot(-12.6, -4.2, 0.95, 1, 0.98), spot(-12.4, -4.4, 0.9, 0.9, 1.84), // jerami bertumpuk
  ...trunks(WILLOWS, 0.9), ...trunks(TREES, 0.7), ...solids(ROCKS, 1.1, 0.5),
];
const farm: Collider[] = [
  spot(-21.5, 9, 4.6, 5), // pondok Maize
  spot(-22, -9.5, 2.9), // kincir
  spot(-23, -2.2, 0.5), // orang-orangan sawah
  // petak jagung, berlubang di lorongnya
  spot(-25.6, -3.4, 3.4, 4.2, 1.9), spot(-19.9, -3.4, 4.6, 4.2, 1.9), spot(-25.6, 1.4, 3.4, 2.4, 1.9), spot(-19.9, 1.4, 4.6, 2.4, 1.9),
  wall([17, -9.5], [29, -9.5]), wall([29, -9.5], [29, -1]), wall([22, -1], [29, -1]), wall([17, -9.5], [17, -6.4]), wall([17, -3.8], [17, -1]), // padang rumput berpagar
  spot(24.5, -8.6, 1.9, 0.7, 0.58),
  ...trunks(APPLES, 0.7),
  spot(-4.5, 18.6, 0.7), spot(-3, 19.4, 0.7), // sarang lebah
  spot(26, 17, 1.2, 1.2), spot(27.8, 16.6, 0.6, 1.6, 0.5),
  spot(16.9, 6.6, 1.5, 0.5, 0.5), // bangku kolam
];

export function buildValley(g: Group) {
  VALLEY_LAND.build(g);
  P.path(g, [[4, 26.4], [4, 7], [1, 5], [-3, 1], [-7, -3]], 3, "#e6cf95");
  P.path(g, [[1, 4], [4, 0], [7, -4.6]], 2.6, "#e6cf95", 0.018);
  P.path(g, [[0, 4], [-9, 4.5], [-18, 7.6]], 2, "#e6cf95", 0.017);
  P.path(g, [[2, 4.4], [10, 3.2], [16.4, 3.6]], 2, "#e6cf95", 0.0175);
  P.building(g, { x: -7, z: -7, w: 8, d: 6, h: 4, wall: "#cf4636", trim: "#fff3dc", door: "#fff3dc", name: "BARN", top: "gable", entry: "double", flowers: "#ffd166" });
  // ruang interogasi terbuka: lantai kayu, pagar, lentera
  P.deck(G(g, [7, 0, -6.6]), 9, 3.6);
  P.fence(g, [2.7, -8.2], [11.3, -8.2]);
  P.fence(g, [2.7, -8.2], [2.7, -5]);
  P.fence(g, [11.3, -8.2], [11.3, -5]);
  P.lampPost(g, 2.7, -4.8);
  P.lampPost(g, 11.3, -4.8, PI);
  P.signBoard(g, "QUESTIONING", 3.6, [7, 3.4, -8.15]);
  for (const x of [5.5, 8.5]) P.post(g, x, -8.2, 3.5);
  for (const [x, z, s] of WILLOWS) P.tree(g, x, z, { willow: true, s });
  TREES.forEach(([x, z, s], i) => P.tree(g, x, z, { s, leaf: ["#63a84f", "#5aa04c", "#74b556"][i % 3] }));
  P.hay(g, -12.6, -4.2, 0.4);
  P.hay(g, -12.4, -4.4, 0.5, 0.86);
  P.river(g, RIVER, 2.6);
  P.path(g, [[4, 7], [8.5, 7.5], [10, 3.2]], 2, "#e6cf95", .019);
  P.bridge(g, 4, 12.9, 3.8);
  ROCKS.forEach(([x, z, s], i) => P.rock(g, x, z, s, i % 2 ? "#a9a89e" : "#b9b8ae"));
  const clear = (x: number, z: number) => inside(core, x, z, 0.8) || inside(farm, x, z, 0.5) || Math.abs(z - along(RIVER, x)) < 2.2 || Math.hypot(x - POND.x, z - POND.z) < POND.r * 1.25;
  P.grass(g, 300, [-34, 35, -14, 30], "#6fae46", (x, z) => clear(x, z) || (Math.abs(x - 7) < 5 && Math.abs(z + 6.6) < 2.4), 5, VALLEY_LAND.at);
  for (let i = 0; i < 60; i++) {
    const x = Math.sin(i * 12.9) * 28;
    const z = 6 + Math.cos(i * 7.7) * 17;
    if (!clear(x, z) && Math.abs(x - 2) > 2.6) P.flower(g, x, z, ["#ff8fb0", "#fff3dc", "#b28ae0", "#ffb74a"][i % 4]);
  }
}
function buildFarm(g: Group) {
  P.building(g, { x: -21.5, z: 9, w: 5, d: 4.4, h: 3.2, rot: PI / 2, wall: "#f2d9a0", trim: "#cf4636", door: "#4f9a55", name: "MAIZE", top: "gable", flowers: "#ff8fb0" });
  B.windmill(g, -22, -9.5);
  P.flower(g,-14.2,6.8,"#b28ae0");
  B.corn(g, ...CORN, rows);
  B.scarecrow(g, -23, -2.2, 0.2);
  for (const [x, z, s] of [[-17.2, 12.4, 1], [-16.3, 12.9, 0.75], [-18.2, 13, 1.25], [-15.8, 5, 0.9], [-9.5, -2.8, 1.1], [-9.9, -2.1, 0.7]]) B.pumpkin(g, x, z, s);
}
function buildEastSide(g: Group) {
  P.fence(g, [17, -9.5], [29, -9.5]);
  P.fence(g, [29, -9.5], [29, -1]);
  P.fence(g, [22, -1], [29, -1]);
  P.fence(g, [17, -9.5], [17, -6.4]);
  P.fence(g, [17, -3.8], [17, -1]);
  B.trough(g, 24.5, -8.6);
  B.pond(g, POND.x, POND.z, POND.r);
  P.bench(g, 16.9, 6.6, PI / 2);
  B.beehive(g, -4.5, 18.6);
  B.beehive(g, -3, 19.4);
  B.firepit(g, 26, 17);
  B.log(g, 27.8, 16.6, PI / 2);
  B.tent(g, 26.4, 22.6, PI - 0.2, "#cfd8c0");
}

/** Urutan sama dengan indeks NPC di kontrak. */
export const NPCS: { name: string; who: CastId; idle: string[] }[] = [
  { name: "Rusty", who: "rusty", idle: ["A sheriff has nothing to hide. Except my moustache wax. That is expensive.", "Come back when the questioning starts."] },
  { name: "Ruby", who: "ruby", idle: ["Darling, I run a saloon. I hear everything, and I repeat nothing.", "Buy me a drink after the investigation starts."] },
  { name: "Pebble", who: "pebble", idle: ["Shoe shine, mister? No? Your shoes are screaming.", "I saw nothing. I am this tall. I only see knees."] },
  { name: "Tibbs", who: "tibbs", idle: ["Questions require form 12, stamped three times.", "Form 12 requires form 11. Good day."] },
];
/** Empat tersangka. Yang terakhir kali ketahuan gelisah (hasil dekripsi pribadi pemain) terlihat gelisah. */
function Suspects() {
  const clues = useGame((s) => s.known.clues);
  const tail=book(s=>s.tail);
  return NPCS.map((n, i) => {
    if (tail === i) return null;
    const last = clues.filter(c => c.npc === i).at(-1);
    return <Npc key={n.name} p={{ id: `npc-${i}`, who: n.who, name: last ? `✓ ${n.name}` : n.name,
      x: 4 + i * 2, z: -6.2 }} nervous={last?.nervous} />;
  });
}

const ADA: Person = { id: "lab", who: "ada", name: "Dr. Ada", x: -4.2, z: -2.9, rot: 0.3 };
const people: Person[] = [
  ADA,
  {
    id: "maize", who: "maize", name: "Granny Maize", x: -16.6, z: 10.4, rot: 0.9,
    lines: (p) =>
      p === Phase.Finale
        ? ["Today is the day, child. Vote for who you like.", "Nobody will see it. Not him, not me, not even the box. That is what makes it yours."]
        : p >= Phase.Voted
          ? ["You did it, detective. Win or lose, they counted us. All of us.", "Stay for corn bread."]
          : ["I grow corn, and I tell the truth. The Governor does neither.", "Four people pay into my campaign fund. One of them takes it back out at night. Find out who, dear."],
  },
  {
    id: "barley", who: "barley", name: "Farmer Barley", x: 14.8, z: -3, path: [[14.8, -3], [14.6, 2.2], [9, 2], [2, 2.4], [-9.4, 2.2], [2, 2.4], [9, 2]],
    lines: ["Mornin'. Mind the pigs. They escaped in spring, and I respect that.", "Throw the hens some corn and they will follow you like voters follow a free lunch."],
  },
];
const pets: Pet[] = [
  { id: "cow-1", kind: "cow", x: 20.5, z: -5, roam: 2.8, pet: ["Pet Senator the cow", "Moo. The most honest speech in this election."] },
  { id: "cow-2", kind: "cow", x: 26, z: -4, roam: 2.4, pet: ["Pet Daisy the cow", "Daisy chews slowly and judges you."] },
  ...[[22.5, -6.6], [24.8, -6], [27.2, -6.6], [8, 21], [3, 22], [-12, 18]].map(([x, z], i): Pet => ({ id: `sheep-${i}`, kind: "sheep", x, z, roam: 2.6, pet: ["Pet the sheep", "Soft. Suspiciously soft."] })),
  { id: "pig-1", kind: "pig", x: -13.5, z: 0.5, roam: 3, pet: ["Scratch the pig", "The pig is now your best friend."] },
  { id: "pig-2", kind: "pig", x: -11, z: 2, roam: 3, pet: ["Scratch the pig", "Oink! She did not vote for Fatwell either."] },
  { id: "pig-3", kind: "pig", x: -12.6, z: 2.6, roam: 3, scale: 0.6, pet: ["Scratch the piglet", "Tiny oink."] },
  ...[[-15.6, 7.2], [-16.4, 6.2], [-14.6, 8.6], [-17, 8]].map(([x, z], i): Pet => ({ id: `hen-${i}`, kind: i % 2 ? "hen" : "chicken", x, z, roam: 2.4 })),
  ...[[-15.2, 7.8], [-15.8, 8.1], [-15, 6.8]].map(([x, z], i): Pet => ({ id: `chick-${i}`, kind: "chick", x, z, roam: 1.6 })),
  { id: "duck-1", kind: "duck", x: 20.4, z: 4.2, roam: 2.4, swim: true },
  { id: "duck-2", kind: "duck", x: 22, z: 5.4, roam: 2.2, swim: true },
  ...[[20.2, 5.6], [20.8, 5.9], [21.2, 3.2]].map(([x, z], i): Pet => ({ id: `duckling-${i}`, kind: "duckling", x, z, roam: 2, swim: true })),
  ...[[13, 18.5], [-14, 21], [23, 23.5]].map(([x, z], i): Pet => ({ id: `rabbit-v${i}`, kind: "rabbit", x, z, roam: 4 })),
  { id: "cat-v", kind: "cat", x: -17.4, z: 11.6, roam: 2, pet: ["Pet Mittens", "Mittens allows it. Once."] },
  ...[[2, 9], [10, 9.4], [-4, 7]].map(([x, z], i): Pet => ({ id: `bird-v${i}`, kind: "songbird", x, z, roam: 2.5 })),
  ...[[-20.4, 3.6], [-26, 3.6]].map(([x, z], i): Pet => ({ id: `crow-v${i}`, kind: "crow", x, z, roam: 1.6 })),
];

let shaken = 0;
const appleTrees=APPLES.map(([, , s])=>()=>{
    const g=new Group(), x=0,z=0;
    P.tree(g, x, z, { s, leaf: "#5fa548" });
    for (let i = 0; i < 9; i++) M(g, blob(0.11, [], [1, 1, 1], 3), flat("#d8352f", 0.5), [x + Math.sin(i * 2.4) * 1.15 * s, (2.5 + (i % 3) * 0.5) * s, z + Math.cos(i * 2.4) * 1.15 * s]);
    return g;
});
function shakeTree(x: number, z: number) {
  pulse("tree-"+x);
  sfx("step3", 0.8);
  for (let i = 0; i < 3; i++) setTimeout(() => (sfx("knock", 1.5), burst({ x: x + Math.sin(i * 2.3), y: 2.4, z: z + Math.cos(i * 2.3), color: ["#d8352f"], n: 1, size: 0.17, up: 0, speed: 0.2, life: 1.3, gravity: 6 })), 150 + i * 220);
  burst({ x, y: 2.8, z, color: ["#5fa548", "#7fc060"], n: 12, up: 0.6, gravity: 1.6, life: 1.6, size: 0.08 });
  toast(["An apple lands on your hat. Good hat.", "Three apples. One bonk. Worth it.", "An apple a day keeps the Governor away."][shaken++ % 3]);
}

export const valley = explore({
  sky: ["#62b8e8", "#e8f6df"],
  fog: [52, 168],
  sun: "#fff6e0",
  dust: "#b9d98a",
  water: pond,
  dry: (x, z) => onBridge(x, z) || onDock(x, z),
  colliders: [...core, ...farm],
  people,
  pets,
  flocks: [
    { kind: "butterflyA", n: 4, x: -2, z: 6, y: 1.1, r: 5, speed: 0.5 },
    { kind: "butterflyB", n: 4, x: 10, z: 18, y: 1.1, r: 6, speed: 0.45 },
    { kind: "flyingGull", n: 2, x: 4, z: 13, y: 11, r: 15 },
  ],
  interactables: [
    read("quill-engine", "Inspect the Zama FHE machine", ...workshop, [
      "Quill Engine · Demonstration. A sealed ballot goes in. The gold sparks represent encrypted numbers.",
      "Zama FHE lets the machine add those numbers while they stay encrypted. The keepers open only the final totals.",
    ], 2.15),
    {
      id: "lab", label: "Enter Dr. Ada's lab", x: -6.2, z: -2.8, radius: 2.2,
      action: {
        kind: "talk", who: "ada", name: "Dr. Ada",
        lines: (p) =>
          p === Phase.None || p === Phase.Digging
            ? ["Shadow Ink: you can count it, but you cannot read it.", "Finish all three rounds with Sheriff Rusty. Win, lose or draw, come back here to hunt the Insider."]
            : p===Phase.Finale ? ["The ink is dry. All we need now is a town brave enough to use it."] : ["The ink works, detective. The whole island voted, and not one ballot was opened.", "I may even comb my hair to celebrate."],
      },
    },
    ...NPCS.map((n, i) => ({ id: `npc-${i}`, label: `Question ${n.name}`, x: 4 + i * 2, z: -6.2, radius: 1.5, action: { kind: "talk" as const, who: n.who, name: n.name, lines: n.idle } })),
    doIt("bouquet","Pick a wildflower",-14.2,6.8,()=>{
      localStorage.setItem("dmv.bouquet","1");toast("A cornflower for Granny. Take it to her kitchen.");
    },1.9),
    doIt("feed", "Throw corn to the chickens", -16, 5.8, () => {
      const x = playerPos.x + Math.sin(playerPos.facing) * 1.8;
      const z = playerPos.z + Math.cos(playerPos.facing) * 1.8;
      scatterFeed(x, z);
      burst({ x, y: 0.8, z, color: ["#f2c14e", "#ffe08a"], n: 22, speed: 1, up: 1.6, size: 0.05, life: 1.6 });
      sfx("step3", 1.5);
      CALLS.chicken(1);
      toast("Dinner! Here they come.");
    }, 2.4),
    doIt("skip-stone", "Skip a stone", 17.2, 3.4, () => {
      sfx("jump", 1.4);
      [0, 1, 2, 3].forEach((i) => setTimeout(() => (splash(), splashAt(18.6 + i * 1.5, 3.8 + i * 0.4, 7)), 260 + i * 270));
      toast("Four skips! The ducks give you a nine.");
    }, 1.7),
    ...APPLES.map(([x, z], i) => doIt(`apple-${i}`, "Shake the apple tree", x, z, () => shakeTree(x, z), 1.7)),
    doIt("bees", "Knock on the beehive", -3.8, 19.6, () => {
      pulse("bees");
      sfx("knock", 1.3);
      burst({ x: -3.8, y: 1, z: 19, color: ["#f2c14e", "#2a1a14"], n: 26, speed: 1.4, up: 1.6, gravity: 0.2, size: 0.05, life: 2.4 });
      toast("Bzzz! They are unionised. Please leave.");
    }, 1.7),
    doIt("mill", "Knock at the windmill", -21.4, -7.2, () => (pulse("mill"), sfx("knock", 0.8), toast("The windmill speeds up. It loves attention.")), 1.7),
    read("scarecrow", "Inspect the scarecrow", -23, -1.4, ["It wears one of Fatwell's old top hats.", "The crows do not fear it. They do ask it for favours."], 1.5),
    read("bridge", "Look at the river", 4, 15.4, ["The water is shallow here. You could wade across, if you do not mind wet boots."], 1.1),
    read("camp-v", "Warm your hands", 26, 17, ["Somebody camped here for three nights, counting money by firelight.", "Four sets of footprints arrive. One set leaves heavier."], 2),
  ],
  Scene: () => (
    <>
      <Static id="valley" build={buildValley} />
      <Static id="valley-farm" build={buildFarm} />
      <Static id="valley-east" build={buildEastSide} />
      <Moving make={engine} at={[workshop[0],0,workshop[1]]} move={(o,t) => {
        o.rotation.y = -Math.PI / 2;
        o.scale.setScalar(.84);
        const machine = o.children[0];
        const step = t % 10;
        const keys = Math.min(5, Math.max(0, Math.floor(step)-2));
        machine.userData.lit(keys);
        machine.userData.process(step, keys, preferences.getState().reduced);
      }} />
      <Suspects />
      {APPLES.map(([x,z],i)=><Moving key={x} make={appleTrees[i]} at={[x,0,z]} move={o=>{
        const u=since("tree-"+x);
        o.rotation.z=u<1.7?.095*Math.sin(u*17)*Math.exp(-u*1.9):0;
      }}/>) }
      <Moving make={B.sails} at={[-22, 5.2, -7.95]} move={(o, _, dt) => (o.rotation.z -= dt * (0.5 + 5 * Math.max(0, 1 - since("mill") / 5)))} />
      <Flame x={26} z={17} light={false} />
    </>
  ),
}, valleyWild);
