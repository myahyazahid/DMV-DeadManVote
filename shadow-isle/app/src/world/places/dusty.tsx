// Dusty Hollow: alun-alun (dipakai juga oleh cutscene), jalan timur, jalan barat, kandang kuda, dan kuburan.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { bell, piano, sfx, splash } from "../../audio/sound";
import { Phase } from "../../game/types";
import { ForgeWork } from "../ActionObjects";
import { springGarden, spring, townHallSign } from "../toon/zama";
import { Square } from "../Square";
import type { Person } from "../Character";
import type { Pet } from "../Critter";
import { burst, dust, pulse, shake, since, splashAt } from "../fx";
import type { Collider } from "../store";
import { G } from "../toon/geo";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { DUSTY_BUTTES, DUSTY_LAND, dustyWild } from "./wild-dusty";
import { buttes, explore } from "./wild-kit";
import { corralWalls, callOut, doIt, Flame, inside, Moving, read, solids, spot, Static, swing, toast } from "./kit";

const PI = Math.PI;
const CACTI = [[14.5, -11.4, 1.1], [-15, -11, 1.4], [-20.5, 12.4, 1.3], [33, 14, 1.4], [10.5, 22.5, 1.1], [-31, 22, 1.5], [-9.6, 19.5, 1]];
const ROCKS = [[-14, 12.5, 1.4], [-33, -3, 1.2], [33.4, 22, 1.6], [2.5, 24, 1.1], [-24, 21.5, 0.9]];
const CRATES: [number, number, number][] = [[19.1, 16.4, 1], [20.4, 16.4, 2], [12.4, -3.9, 1]];
const CORRAL = [21, 4.6, 32, 13.4, 2.6] as const;
const GRAVES: [x: number, z: number, text: string][] = [
  [-31, 4.5, "Ezra Pike. Died 1871. Voted in 1874, 1878, and 1882."],
  [-28.4, 4.3, "Here lies Lou. He asked to see the count."],
  [-25.8, 4.6, "Dolly Crane, 1803 to 1869. Governor Fatwell thanks her for her continued support."],
  [-31, 8.6, "Unknown voter. Known for voting forty times."],
  [-28.3, 8.8, "Honest Abel. No relation to the Honest Campaign Fund."],
  [-25.7, 8.5, "Reserved for Buckley Fatwell. He sold the plot to three people."],
];

const square: Collider[] = [
  { ...spot(-8, -6, 6, 5), porch: "z" }, { ...spot(0, -8, 7, 5), porch: "z" }, { ...spot(8, -6, 6, 5), porch: "z" },
  { ...spot(-10, 5, 4, 5), porch: "x" }, // toko, menghadap alun-alun
  spot(0, 0, 1.9), // sumur
  spot(12, -2.8, 0.75, 0.75, 0.9), spot(12.7, -2.2, 0.65, 0.65, 0.76), // tong
  spot(-4.2, -4.4, 0.75, 0.75, 0.75),
  spot(11.5, 4.5, 0.95, 1, 0.98), spot(12.6, 4.2, 0.95, 1, 0.98), spot(12.05, 4.35, 0.95, 0.9, 1.84), // jerami bertumpuk
  spot(9, 8.6, 1.5, 0.5, 0.5), // bangku
  ...[[-3.2, -1.6], [3.2, -1.6], [-6.4, 10.5], [7, 1.5]].map(([x, z]) => spot(x, z, 0.4)),
];
const outskirts: Collider[] = [
  spot(...spring, 2.6),
  { ...spot(17.8, -7, 6, 5), porch: "z" }, { ...spot(26.6, -7.4, 8, 5.6), porch: "z" }, // bank, hotel
  { ...spot(-18, -6.5, 6, 5), porch: "z" }, spot(-27.5, -7.5, 5.6, 6), // koran, kapel
  spot(15.4, 10.5, 1.8, 1.4, 1.02), // tungku
  spot(13.8, 10.1, 0.7, 0.7, 0.92),
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => spot(20.4 + a, 19.2 + b, 0.35)), // kaki menara air
  spot(20.4, 19.2, 3.2, 3.2, 3.08), spot(20.4, 19.2, 2.2, 2.2), // panggung dan tangkinya
  spot(33, 1.5, 0.5, 4.2), // papan iklan Fatwell
  ...corralWalls(...CORRAL),
  spot(27, 12.4, 1.9, 0.7, 0.58), // palung
  ...GRAVES.map(([x, z]) => spot(x, z, 0.75, 0.3, 1.0)),
  ...CRATES.map(([x, z, n]) => spot(x, z, 0.94, 0.94, n * 0.98)),
  spot(-8.4, 1.1, 1.9, 0.35), // papan pengumuman
  spot(13.1, -8.1, 1.5, 0.7), // piano
  spot(4.4, 19.5, 2, 3.1), // gerobak
  spot(0.4, 20.4, 1.2, 1.2), // api unggun
  spot(-0.6, 18.2, 1.6, 0.5, 0.5), spot(-1.7, 21.2, 0.6, 1.6, 0.5),
  spot(-21.8, -3.4, 0.2), spot(-23.3, -3.4, 0.2), spot(-21.8, -4.9, 0.2), spot(-23.3, -4.9, 0.2),
  spot(-18, 14.2, 3, 0.35, 1), // pagar kaleng
  ...solids(CACTI, 0.7), ...solids(ROCKS, 1.1, 0.62),
];

export function buildDusty(g: Group) {
  DUSTY_LAND.build(g);
  P.path(g, [[-3.9, 27], [-3.9, 11], [-3.9, 7], [0, 4], [0, -5]], 4.6, "#dfb072");
  P.path(g, [[-34.5, -1.8], [-16, -1.4], [-6, -1.2], [2, -1.6], [12, -1.2], [24, -2.2], [34.5, -1.8]], 3.4, "#dfb072", 0.018);
  P.building(g, { x: -8, z: -6, w: 6, d: 5, h: 3.9, wall: "#d98452", trim: "#7a3b24", door: "#5a7f9c", name: "SHERIFF", top: "step", extra: "star" });
  P.building(g, { x: 0, z: -8, w: 7, d: 5, h: 4.5, wall: "#f2d9a0", trim: "#1f8a7d", door: "#b8452f", name: "TOWN HALL", top: "bell", entry: "double", extra: "clock", facadeSign: townHallSign });
  P.building(g, { x: 8, z: -6, w: 6, d: 5, h: 4, wall: "#c4506a", trim: "#f0c987", door: "#8a3048", name: "SALOON", top: "arch", entry: "swing", extra: "lantern" });
  P.building(g, { x: -10, z: 5, w: 5, d: 4, h: 3.6, rot: PI / 2, wall: "#7fb5a4", trim: "#fff0d0", door: "#c4632f", name: "STORE", top: "bell", awning: ["#d8402f", "#fff3dc"], flowers: "#ff8fb0" });
  P.path(g, [[-8, 14], [-4, 14], [0, 12], [0, 4]], 2.8, "#dfb072", 0.017);
  P.well(g);
  P.bunting(g, [-5.1, 4.1, -3.6], [-3.4, 4.6, -5.5], 0.35);
  P.bunting(g, [3.4, 4.6, -5.5], [5.1, 4.2, -3.6], 0.35);
  P.lampPost(g, -3.2, -1.6);
  P.lampPost(g, 3.2, -1.6, PI);
  P.lampPost(g, -6.4, 10.5);
  P.lampPost(g, 7, 1.5, PI);
  P.barrel(g, 12, -2.8);
  P.barrel(g, 12.7, -2.2, 0.85);
  P.crate(g, -4.2, -4.4, 0.75);
  P.hay(g, 11.5, 4.5, 0.3);
  P.hay(g, 12.6, 4.2, 0.2);
  P.hay(g, 12.05, 4.35, 0.25, 0.86);
  P.bench(g, 9, 8.6, PI);
  for (const [x, z, s] of CACTI) P.cactus(g, x, z, s, s > 1.05);
  ROCKS.forEach(([x, z, s], i) => P.rock(g, x, z, s, i % 2 ? "#b98a62" : "#c99a70"));
  buttes(g, DUSTY_BUTTES, "#dc9768", "#ecb283");
  P.grass(g, 130, [-37, 37, -15, 29], "#c9b45c", (x, z) => Math.abs(x) < 3 || Math.abs(z + 1.6) < 2.6 || inside(square, x, z, 2) || inside(outskirts, x, z, 0.6), 5, DUSTY_LAND.at);
}
function buildEast(g: Group) {
  springGarden(g);
  P.building(g, { x: 17.8, z: -7, w: 6, d: 5, h: 4.2, wall: "#8fa4a0", trim: "#f2c14e", door: "#33403a", name: "BANK", top: "step", entry: "double" });
  P.building(g, { x: 26.6, z: -7.4, w: 8, d: 5.6, h: 5, wall: "#e8b46a", trim: "#8a3048", door: "#1f8a7d", name: "GRAND HOTEL", top: "bell", entry: "double", awning: ["#8a3048", "#fff3dc"], flowers: "#ffd166" });
  P.lampPost(g, 21.9, -2.6);
  B.piano(g, 13.1, -8.1);
  // bengkel pandai besi terbuka
  B.forge(g, 15.4, 10.5, PI);
  for (const [x, z] of [[12.4, 8.8], [17.4, 8.8], [12.4, 12.6], [17.4, 12.6]]) P.post(g, x, z, 2.9);
  for (const side of [-1, 1]) {
    P.signBoard(G(g, [14.9, 0, 8.65 + side * .09], [0, side < 0 ? PI : 0, 0]), "SAFIRA'S IRON", 3, [0, 3.05, 0]);
  }
  P.crate(g, 17.0, 12.0, 0.7);
  P.barrel(g, 12.8, 12.3, 0.9);
  B.corral(g, ...CORRAL);
  B.trough(g, 27, 12.4);
  P.hay(g, 30.8, 12, 0.5);
  B.waterTower(g, 20.4, 19.2);
  B.crateStairs(g, CRATES);
  // kemah pengelana
  B.wagon(g, 4.4, 19.5, 0);
  B.firepit(g, 0.4, 20.4);
  B.log(g, -0.6, 18.2, 0.1);
  B.log(g, -1.7, 21.2, PI / 2);
  P.path(g, [[12, -1.2], [18.6, 4], [20.2, 9]], 2.4, "#dfb072", 0.016);
}
function buildWest(g: Group) {
  P.building(g, { x: -18, z: -6.5, w: 6, d: 5, h: 3.8, wall: "#7a90b0", trim: "#fff0d0", door: "#b8452f", name: "GAZETTE", top: "arch", awning: ["#3f5a7d", "#fff3dc"] });
  P.building(g, { x: -27.5, z: -7.5, w: 5.6, d: 6, h: 4.4, wall: "#fff3dc", trim: "#1f8a7d", door: "#7a4a2b", name: "CHAPEL", top: "gable", entry: "double" });
  B.belfry(g, -22.55, -4.15);
  P.lampPost(g, -13.2, -2.8);
  B.noticeBoard(g, -8.4, 1.1, 0);
  // kuburan
  P.fence(g, [-33, 1.2], [-27.6, 1.2], "#54474a");
  P.fence(g, [-25.8, 1.2], [-23, 1.2], "#54474a");
  P.fence(g, [-23, 1.2], [-23, 11], "#54474a");
  P.fence(g, [-33, 11], [-23, 11], "#54474a");
  GRAVES.forEach(([x, z], i) => B.gravestone(g, x, z, i));
  P.path(g, [[-26.7, -1.4], [-26.7, 3], [-27, 10]], 1.7, "#dfb072", 0.018);
  // latihan menembak
  P.fence(g, [-19.5, 14.2], [-16.5, 14.2], "#a06a3f");
  P.signBoard(G(g, [-18, 0, 14.75], [0, PI, 0]), "SHOOT STRAIGHT", 2.2, [0, 2.35, 0]);
  for (const x of [-19.2, -16.8]) P.post(g, x, 14.85, 2.6);
  P.hay(g, -19.2, 16.4, 0.2);
  P.hay(g, -18.1, 16.5, 0);
  P.hay(g, -17.0, 16.4, 0.1);
  P.path(g, [[-9, -1], [-15, 4], [-18, 10.4]], 1.8, "#dfb072", 0.016);
}

/** Tiga kaleng di pagar: tembak satu per satu, lalu kembali sendiri. */
const CANS = [-18.9, -18, -17.1];
let cansDown = 0;
function shootCan() {
  if (since("cans-reset") < 1.4) return;
  sfx("shot");
  const i = cansDown++;
  pulse(`can-${i}`);
  setTimeout(() => sfx("can", 0.95 + Math.random() * 0.2), 90);
  burst({ x: CANS[i], y: 1.2, z: 14.2, color: ["#f2c14e", "#fff3dc"], n: 6, life: 0.3 });
  if (cansDown < 3) return toast(["Clang! Two cans left.", "Clang! One more."][i]);
  cansDown = 0;
  setTimeout(() => pulse("cans-reset"), 900);
  toast("Three for three! Rusty should be worried.");
}
function Cans() {
  const ref = useRef<Group>(null);
  const cans = useMemo(() => CANS.map(B.tinCan), []);
  useFrame(() => {
    ref.current?.children.forEach((c, i) => {
      const u = Math.min(since(`can-${i}`), 2.5);
      const back = since("cans-reset") < since(`can-${i}`);
      const down = !back && since(`can-${i}`) < 1e5;
      c.position.set(CANS[i] + (down ? u * 0.5 : 0), down ? Math.max(0.02, 1.0 + 3.4 * u - 7 * u * u) : 1.0, 14.2 + (down ? Math.min(u, 1.2) * 2.2 : 0));
      c.rotation.x = down ? Math.min(u, 0.72) * 14 : 0;
    });
  });
  return (
    <group ref={ref}>
      {cans.map((c, i) => (
        <primitive key={i} object={c} dispose={null} />
      ))}
    </group>
  );
}
/** Semak kering yang bergulir melintasi kota tertiup angin. */
function Tumbleweeds() {
  const all = useMemo(() => [0, 1, 2].map(() => B.tumbleweed()), []);
  useFrame(({ clock }, dt) => {
    all.forEach((o, i) => {
      const u = (clock.elapsedTime * (1.7 + i * 0.4) + i * 31) % 84;
      o.position.set(u - 42, Math.abs(Math.sin(clock.elapsedTime * 2.6 + i)) * 0.4, [-2.2, 8.5, 16.2][i] + Math.sin(u * 0.2 + i) * 1.5);
      o.rotation.y = PI / 2;
      (o.userData.roll as Group).rotation.x += dt * 5;
    });
  });
  return all.map((o, i) => <primitive key={i} object={o} dispose={null} />);
}

const FORTUNES = [
  "Dig where it is hot.",
  "Splash! You wish for an honest election.",
  "Splash! Somewhere below, forty other coins are laughing.",
  "Splash! The well keeps your coin, and your secret.",
];
const CLOSED = { bank: "The vault is empty. Come in and see the ledger.", hotel: "One room left. Mr. Smith just checked out." };

const people: Person[] = [
  {
    id: "clerk", who: "petugas", name: "Old poll clerk", x: -6, z: 3, rot: 0.6,
    lines: (p) =>
      p === Phase.None
        ? ["I ran the polls in this town for forty years, detective.", "Then the ballots burned. All but this one. Open a case, and I will tell you what I know."]
        : p >= Phase.Voted
          ? ["Forty years, and I never saw a count nobody could bend. Until now."]
          : ["This ballot is burned, but the ink still glows. That is Shadow Ink.", "Find Dr. Quill in Willow Valley. She invented the stuff."],
  },
  {
    id: "penny", who: "penny", name: "Penny Press", x: -15, z: -1.5, path: [[-15, -1.2], [-5.2, -0.4], [3, 2.6], [9.6, 0.6], [2, -2.4], [-9, -1.8]],
    lines: (p) => [
      "Penny Press, Dusty Gazette! Any comment on the burned ballots?",
      ...(p === Phase.Digging
        ? ["My source says three things are buried at the mine. My source is the foreman. He talks a lot."]
        : p === Phase.Nights
          ? ["Someone is robbing the campaign fund at night. I wrote four names down, and then I ran out of pencil."]
          : p === Phase.Finale
            ? ["I hear a man in black is buying votes at the saloon. Fifty GOLD each! I am not jealous. Much."]
            : p >= Phase.Voted
              ? ["Front page tomorrow: EVERY VOTE COUNTED, NOT ONE VOTE READ. Catchy, right?"]
              : ["No case yet? Then I will print a recipe for beans. Again."]),
    ],
  },
  {
    id: "pete", who: "pete", name: "Banker Pete", x: 14.4, z: -2.9, rot: 0.2, mobile: true,
    lines: ["Welcome to the Dusty Bank. We keep your GOLD perfectly secret.", "I can't even see your balance. Very awkward at tax time."],
  },
  {
    id: "annie", who: "annie", name: "Safira", x: 13.4, z: 11.2, rot: 2.87, pose: "work",
    lines: (p) => [
      "Mind the sparks, hat boy.",
      p === Phase.Digging
        ? "Rusty locks his duel moves in one of my iron boxes the night before. Nobody peeks. Not even me, and I made the lock."
        : "The Governor ordered a second ballot box, with a hole in the bottom. I sent him a bucket.",
    ],
  },
  {
    id: "moss", who: "moss", name: "Old Moss", x: -27, z: 6.6, path: [[-27, 6.6], [-30, 6.6], [-27, 9.8], [-24.6, 6.6]],
    lines: ["Quiet bunch, my neighbours. Except on election day.", "Every one of them voted for Fatwell last time. Remarkable, for people with no pulse."],
  },
  {
    id: "pip", who: "pip", name: "Pip", x: -4, z: 15, mobile: true,
    lines: ["Button says the dog won. I say four legs count as two runners."],
  },
  {
    id: "button", who: "button", name: "Button", x: 3, z: 12, mobile: true,
    lines: ["Can't talk! I'm racing the dog!", "There are twelve burned ballots hidden on this island. I found none. You have to jump for some of them!"],
  },
  {
    id: "fatwell", who: "fatwell", name: "Governor Fatwell", x: 22.8, z: 0.6, rot: -0.9,
    lines: (p) =>
      p >= Phase.Voted
        ? ["A temporary setback! I demand a recount. I demand a count I can see!", "What do you mean, nobody can see it? That was MY trick!"]
        : ["Ah, the little detective with the big hat. Beautiful day for winning an election.", "Vote however you like, friend. I always know the result. I usually write it myself."],
  },
];
const pets: Pet[] = [
  { id: "horse-1", kind: "horse", x: 24.5, z: 8, roam: 3, pet: ["Pet Ginger the horse", "Ginger nudges your hat. She approves."] },
  { id: "horse-2", kind: "palomino", x: 28.5, z: 9.5, roam: 3, pet: ["Pet Biscuit the horse", "Biscuit checks your pockets for carrots."] },
  { id: "cat", kind: "gingercat", x: 10.6, z: -2, roam: 2, pet: ["Pet the saloon cat", "She purrs like a steam engine."] },
  { id: "hen-a", kind: "hen", x: -13, z: 1.8, roam: 2.5 },
  { id: "hen-b", kind: "chicken", x: -14.4, z: 2.6, roam: 2.5 },
  ...[[-25, 2.9], [-29.6, 2.6], [-24.4, 10]].map(([x, z], i): Pet => ({ id: `crow-${i}`, kind: "crow", x, z, roam: 2 })),
  ...[[6, 11], [7, 12.2], [-2, 14]].map(([x, z], i): Pet => ({ id: `bird-${i}`, kind: "songbird", x, z, roam: 2.5 })),
];

export const dusty = explore({
  sky: ["#6fbfd6", "#ffe2b0"],
  fog: [52, 168],
  sun: "#fff0d6",
  colliders: [...square, ...outskirts],
  people,
  pets,
  flocks: [{ kind: "vulture", n: 3, x: -22, z: 4, y: 15, r: 13, speed: 0.25 }],
  interactables: [
    read("zama-monument", "Inspect the Zama fountain", ...spring, [
      "Five coins for five keepers. Two stayed in Dusty Hollow. The others went to the mine, the valley and the pier.",
      "Find all five to earn the Golden Zama cowboy hat. Check your collection in the notebook.",
    ], 2.75),
    read("rest-bench", "Sit on the bench", 9, 8.6, ["For once, the whole town can wait."], 1.6),
    { id: "townhall", label: "Enter Town Hall", x: 0, z: -4.2, radius: 1.6, action: { kind: "door", name: "Town Hall" } },
    { id: "saloon", label: "Enter the Saloon", x: 8, z: -2.2, radius: 1.6, action: { kind: "door", name: "Saloon" } },
    { id: "sheriff", label: "Enter the Sheriff's Office", x: -8, z: -2.2, radius: 1.6, action: { kind: "door", name: "Sheriff's Office" } },
    doIt("water", "Draw water", 0, -1.35, () => {
      pulse("bucket"); splash(); splashAt(0,0,9);
      toast("A bucket of cold water. Ballot gets the first drink.");
    },1.2),
    doIt("well", "Toss a coin in the well", 0, 0, () => {
      sfx("coins", 1.3);
      setTimeout(() => {
        splash();
        splashAt(0, 0, 10);
      }, 420);
      const fortune = Math.floor(Math.random() * FORTUNES.length);
      if (fortune === 0) callOut("narrator", "The well whispers", FORTUNES[0]);
      else toast(FORTUNES[fortune]);
    }, 2),
    doIt("bell", "Ring the chapel bell", -22.55, -4.15, () => {
      pulse("bell");
      bell();
      toast("Dong! The crows hate that.");
    }, 1.9),
    doIt("piano", "Play the old piano", 13.1, -7.4, () => {
      pulse("piano");
      piano();
      burst({ x: 13.1, y: 1.6, z: -7.8, color: ["#b3263e", "#f2c14e", "#1f8a7d"], n: 6, speed: 0.5, up: 1.6, gravity: 1, life: 1.2 });
      toast("It is missing three keys. So is the mayor.");
    }),
    doIt("bank", "Knock at the bank", 17.8, -3.4, () => (sfx("knock"), callOut("pete", "Banker Pete", CLOSED.bank)), 1.6),
    doIt("hotel", "Knock at the hotel", 26.6, -3.5, () => (sfx("knock"), callOut("birch", "Innkeeper", CLOSED.hotel)), 1.6),
    doIt("store", "Knock at the store", -6.9, 5, () => (sfx("knock"), callOut("barley", "Shopkeeper", "Come on in!")), 1.5),
    doIt("cans", "Shoot a tin can", -18, 10.6, shootCan, 2.2),
    doIt("anvil", "Hit the anvil", 14.15, 9.35, () => {
      toast("Clang! You bent it. Safira pretends not to see.");
    }, 2),
    doIt("water-tower", "Kick the water tower", 18.5, 19.8, () => {
      sfx("knock", 0.7);
      shake();
      splashAt(19, 20, 20);
      setTimeout(splash, 200);
      callOut("annie", "A shout from upstairs", "Hey! I was showering!");
    }, 1.2),
    doIt("hay-dusty", "Search the hay", -18, 17.6, () => (dust(-18, 0.8, 16.5, "#e3b94e"), sfx("step3"), toast("You found a needle. Finally.")), 1.7),
    read("gazette", "Read the front page", -18, -3, ["DUSTY GAZETTE. Mayor: “Fire at the count was an accident.” Fire: “No comment.”", "Weather: hot. Election: hotter."]),
    read("notices", "Read the notice board", -8.4, 1.9, [
      "WANTED: Cinder Jack. Reward: 50 GOLD. Paid by: crossed out, crossed out, crossed out.",
      "LOST: one ballot box. If found, please do not count what is inside.",
      "VOTE FATWELL. Or do not. The result has been printed already.",
    ], 1.5),
    read("campfire", "Warm your hands", 0.4, 20.4, ["The fire crackles. For a little while, nobody needs a detective."], 2),
    ...GRAVES.map(([x, z, text], i) => read(`grave-${i}`, "Read the gravestone", x, z + 0.5, [text], 1.2)),
  ],
  Scene: () => (
    <>
      <Static id="dusty" build={buildDusty} />
      <Static id="dusty-east" build={buildEast} />
      <Square />
      <Static id="dusty-west" build={buildWest} />
      <Moving make={B.bellModel} at={[-22.55, 3.4, -4.15]} move={(o) => (o.rotation.z = swing("bell", 0.75, 5, 4.5))} />
      <ForgeWork/>
      <Cans />
      <Tumbleweeds />
      <Flame x={0.4} z={20.4} />
    </>
  ),
}, dustyWild);
