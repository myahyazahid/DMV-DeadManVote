// Alam di sekitar Willow Valley: danau cermin, hutan tua, bukit lavender, air terjun perak, dan dedalu raksasa.
import { Group } from "three";
import { CALLS, sfx, splash } from "../../audio/sound";
import { burst, pulse, since, splashAt } from "../fx";
import { onLand, type XZ } from "../toon/land";
import * as N from "../toon/nature";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { doIt, Moving, read, solids, trunks, spot, toast } from "./kit";
import { cliffAt, land, plant, scatter, view, Waterfall, type Wild } from "./wild-kit";

const PI = Math.PI;
/** Sungai dari air terjun di barat ke danau di timur: [x, z]. */
export const BROOK: XZ[] = [[-74, 18], [-58, 19], [-42, 16], [-30, 14.5], [-14, 12.8], [-5, 13.35], [4, 12.75], [14, 13.3], [30, 15], [44, 17], [56, 19]];
const MIRROR: [number, number, number] = [68, 20, 14];
export const VALLEY_LAND = land({
  core: [-30, 31, -13, 26],
  walk: [-90, 92, -86, 90],
  hill: 3.2,
  peaks: [[50, -48, 17, 9], [-62, -50, 19, 8], [20, 74, 18, 7], [-58, 52, 17, 4]],
  lakes: [MIRROR, [-76, 18, 6.5]],
  river: { pts: BROOK, width: 2.7 },
  trails: [
    [[12, -14], [8, -26], [0, -38], [-6, -50], [-14, -60]],
    [[-31, 7], [-44, 10], [-58, 12], [-68, 12.5]],
    [[-16, 27], [-30, 36], [-44, 44], [-57, 50]],
    [[32, 8], [42, 9], [53, 10]],
    [[31, -8], [38, -22], [44, -36], [50, -46]],
    [[6, 28], [10, 42], [18, 58], [20, 72]],
  ],
  colors: { base: "#9ccc62", alt: "#86bb54", trail: "#dcc488", high: "#b6cf74", shore: "#d9cf94" },
});
const L = VALLEY_LAND;
/** Dermaga kecil di Mirror Lake: pusat dan arahnya. */
const DOCK = { x: 57.4, z: 12.8, rot: PI / 2 - 0.35 };
export const onDock = (x: number, z: number) => {
  const [dx, dz, s, c] = [x - DOCK.x, z - DOCK.z, Math.sin(DOCK.rot), Math.cos(DOCK.rot)];
  return Math.abs(dx * c - dz * s) < 1 && Math.abs(dx * s + dz * c) < 2.9;
};
/** Pohon jauh lama yang kini bisa didatangi. */
const OLD_TREES = [[8, -20, 1.5], [-8, -21, 1.4], [26, -19, 1.7], [-27, -18, 1.7], [36, 2, 1.6], [-36, 2, 1.7], [38, 25, 1.5], [-37, 25, 1.6], [2, 34, 1.6], [-18, 36, 1.5], [22, 35, 1.7]];
const GRAND: [number, number] = [50, -48];
const SPOTS: number[][] = [[-12.4,-50.4,4.5],[-9,-47.6,3.2],[...GRAND, 9], [-58, 52, 15], [-78, 18, 13], [68, 20, 17], ...OLD_TREES.map(([x, z]) => [x, z, 3])];
const FOREST = scatter(L, 62, 21, { around: [-6, -55, 27], gap: 3.7, size: [1.1, 2], avoid: [...SPOTS, [-6, -51, 4.5]] });
const WOODS = scatter(L, 52, 33, { gap: 6.5, size: [1, 1.8], avoid: [...SPOTS, [-6, -55, 24], [20, 72, 8]] });
const TREES = [...WOODS, ...FOREST];
const ROCKS = scatter(L, 30, 57, { gap: 7, size: [0.5, 1.7], avoid: [...SPOTS, ...TREES.map(([x, z]) => [x, z, 2.5])] });
const BUSHES = scatter(L, 34, 71, { gap: 5, size: [0.7, 1.3], avoid: [...SPOTS, ...TREES.map(([x, z]) => [x, z, 2.1])] });
const STUMPS = [[-3, -49], [-9, -47.6], [-11, -52.6]];

function build(g: Group) {
  cliffAt(g, L, [-83.4, 18], PI / 2, 5, 10, "#a9a89e", "#c3c2b6");
  B.pond(g, -76, 18, 6.5, true);
  B.pond(g, ...MIRROR);
  plant(g, L, FOREST, (p, s, i) => N.pine(p, s, ["#3f8552", "#357548", "#4d9560"][i % 3]));
  plant(g, L, WOODS, (p, s, i) => P.tree(p, 0, 0, { s, leaf: ["#63a84f", "#5aa04c", "#74b556", "#8fbf4a"][i % 4], willow: i % 9 === 0 }));
  plant(g, L, OLD_TREES, (p, s, i) => P.tree(p, 0, 0, { s, leaf: i % 2 ? "#63a84f" : "#57994a" }));
  plant(g, L, ROCKS, (p, s, i) => P.rock(p, 0, 0, s, i % 2 ? "#a9a89e" : "#b9b8ae"));
  plant(g, L, BUSHES, (p, s, i) => N.bush(p, s, i % 2 ? "#5aa04c" : "#6db552", ["#d8402f", undefined, "#8a5cd6"][i % 3]));
  plant(g, L, scatter(L, 34, 83, { around: [-6, -54, 22], gap: 1.8, size: [0.5, 1.3] }), (p, s, i) => (i % 3 ? N.mushroom(p, s, i % 2 ? "#d8402f" : "#e8a03c") : N.fern(p, s * 1.2)));

  plant(g, L, STUMPS, (p) => N.stump(p));
  // bukit lavender: barisan ungu mengikuti lereng
  const rows: [number, number][] = [];
  for (let a = -11; a <= 11; a += 1.7)
    for (let b = -13; b <= 13; b += 0.62)
      if (Math.hypot(a, b) < 13.5 && L.toTrail(-58 + b, 52 + a) > 1.7) rows.push([-58 + b, 52 + a + Math.sin(b * 0.3) * 0.5]);
  N.blooms(g, rows, "#8f6fe0", L.at, 1.5);
  N.blooms(g, rows.filter((_, i) => i % 3 === 0).map(([x, z]) => [x + 0.25, z + 0.3]), "#b79af2", L.at, 1.5);
  ["#ff8fb0", "#fff3dc", "#ffb74a", "#f2d04a"].forEach((c, i) => N.blooms(g, scatter(L, 110, 101 + i, { gap: 1.6, avoid: [[-6, -55, 22]] }).map(([x, z]) => [x, z]), c, L.at));
  P.grass(g, 620, [-90, 92, -86, 90], "#6fae46", (x, z) => (Math.abs(x) < 33 && z > -16 && z < 29) || L.toWater(x, z) < 0.4, 61, L.at);
  // dedalu raksasa, dan ayunannya digambar terpisah karena bergerak
  P.tree(onLand(g, L, ...GRAND, 0, 0.2), 0, 0, { s: 2.5, willow: true });
  P.bench(onLand(g, L, 45.4, -43.6, -0.6), 0, 0);
  // dermaga kecil di danau
  const d = onLand(g, L, DOCK.x, DOCK.z, DOCK.rot, -0.02);
  P.deck(d, 1.7, 5.4);
  for (const [x, z] of [[-0.8, 2.6], [0.8, 2.6], [-0.8, -0.4], [0.8, -0.4]]) P.post(d, x, z, 0.8);
  P.bench(onLand(g, L, 54, 7.4, 1.1), 0, 0);
  P.bench(onLand(g, L, -50.6, 44.4, -0.9), 0, 0);
  N.cairn(onLand(g, L, 20, 75.4));
}
import { swingAngle } from "../blocking";
const cap = () => {
  const g=new Group();
  N.mushroom(g,1.5);
  return g;
};
const swing = () => N.swingSeat(4.1);
const boat = () => B.rowboat("#8a5cd6");

export const valleyWild: Wild = {
  id: "valley",
  land: L,
  build,
  landmarks: [
    { id: "mirror-lake", name: "Mirror Lake", x: 60, z: 14, r: 13 },
    { id: "old-forest", name: "The Old Forest", x: -6, z: -50, r: 11 },
    { id: "lavender", name: "Lavender Hill", x: -57, z: 50, r: 12 },
    { id: "silver-falls", name: "Silver Falls", x: -74, z: 16, r: 12 },
    { id: "grandfather", name: "Grandfather Willow", x: GRAND[0], z: GRAND[1], r: 9 },
  ],
  colliders: [
    spot(-85.6, 18, 5, 24), spot(-81.8, 27.6, 5, 5), spot(-81.8, 8.4, 5, 5), // tebing air terjun
    ...trunks(FOREST, 0.45), ...trunks(WOODS, 0.6), ...trunks(OLD_TREES, 0.7), ...solids(ROCKS, 1.1, 0.5),
    spot(GRAND[0], GRAND[1], 1.9), spot(45.4, -43.6, 1.2, 1.2, 0.5), spot(54, 7.4, 1.2, 1.2, 0.5), spot(-50.6, 44.4, 1.2, 1.2, 0.5),
    ...STUMPS.map(([x, z]) => spot(x, z, 0.8, 0.8, 0.5)), spot(20, 75.4, 0.7),
  ],
  people: [
    {
      id: "birch", who: "birch", name: "Ranger Birch", x: -0.6, z: -43.6, rot: 0.3,
      lines: [
        "Welcome to the Old Forest. Walk softly, and the deer will stay.",
        "These trees are older than the Governor's promises. They also keep them.",
        "There is a willow on the hill to the east. Sit on the swing. Trust me.",
      ],
    },
  ],
  pets: [
    ...[[-10, -44], [-2, -56], [6, -50], [-20, -54]].map(([x, z], i) => ({ id: `deer-${i}`, kind: "deer" as const, x, z, roam: 7 })),
    { id: "fawn-1", kind: "fawn", x: -8, z: -46, roam: 5, scale: 0.6 },
    { id: "fawn-2", kind: "fawn", x: 3, z: -53, roam: 5, scale: 0.55 },
    { id: "fox-v", kind: "fox", x: -34, z: 34, roam: 8 },
    { id: "fox-v2", kind: "fox", x: 30, z: -34, roam: 8 },
    ...[[66, 18], [70, 24], [63, 23], [72, 15]].map(([x, z], i) => ({ id: `duck-l${i}`, kind: "duck" as const, x, z, roam: 8, swim: true })),
    ...[[67, 19.5], [67.6, 18.8], [66.2, 19.2]].map(([x, z], i) => ({ id: `duckling-l${i}`, kind: "duckling" as const, x, z, roam: 7, swim: true })),
    ...[[40, 34], [-40, 4], [-64, 44], [16, 50], [42, -30]].map(([x, z], i) => ({ id: `rabbit-w${i}`, kind: "rabbit" as const, x, z, roam: 6 })),
    ...[[46, -40], [-52, 46], [50, 6], [-64, 11], [-5, -45]].map(([x, z], i) => ({ id: `bird-w${i}`, kind: "songbird" as const, x, z, roam: 4 })),
    ...[[14, 66], [26, 66], [24, 78]].map(([x, z], i) => ({ id: `sheep-w${i}`, kind: "sheep" as const, x, z, roam: 5, pet: ["Pet the mountain sheep", "Softer at altitude. Science cannot explain it."] as [string, string] })),
  ],
  flocks: [
    { kind: "butterflyB", n: 8, x: -58, z: 51, y: 1.3, r: 10, speed: 0.5 },
    { kind: "butterflyA", n: 5, x: 48, z: -42, y: 1.3, r: 7, speed: 0.5 },
    { kind: "eagle", n: 2, x: -62, z: -50, y: 14, r: 20, speed: 0.18 },
    { kind: "flyingGull", n: 3, x: 68, z: 20, y: 9, r: 14 },
  ],
  interactables: [
    view("view-lake", 55, 8.4, 1.1, "The lake holds the whole sky, and does not drop a single cloud.", 1.8),
    view("view-lavender", -51.6, 45.6, -0.9, "Purple all the way up the hill. The bees have excellent taste.", 1.8),
    view("view-silver", -67.6, 13, -PI / 2 + 0.3, "Cold mist on your face. Somewhere, a fish is having the time of its life."),
    view("view-hill", 20, 73, PI, "The farm, the lab, the river. Small enough to fit in your hat.", 2.2),
    doIt("swing", "Swing under the willow", 53.2, -45.2, () => {
      pulse("willow-swing");
      sfx("jump", 0.8);
      CALLS.bird(0.6);
      toast("Higher! For one minute there is no case, no Governor, only sky.");
    }, 1.9),
    doIt("lake-feet", "Splash your feet off the dock", 59.4, 13.5, () => {
      splash();
      splashAt(61, 14.4);
      toast("The ducklings swim over to inspect your toes.");
    }, 1.8),
    read("forest-stump", "Sit on the stump", -9, -47.6, ["You count the rings. One hundred and twelve.", "One hundred and twelve winters, and nobody had to rig a single one."], 1.6),
    doIt("mushroom", "Poke the giant mushroom", -12.4, -50.4, () => {
      pulse("cap");
      sfx("can", 0.4);
      burst({ x: -12.4, y: L.at(-12.4, -50.4) + 1, z: -50.4, color: ["#f6e3a8", "#fff6df"], n: 18, speed: 0.6, up: 1, gravity: 0.3, life: 1.8, size: 0.06 });
      toast("Pffft. Spores everywhere. You feel slightly taller.");
    }, 1.6),
  ],
  Extra: () => (
    <>
      <Moving make={cap} at={[-12.4,L.at(-12.4,-50.4),-50.4]} move={o=>{
        const t=since("cap");
        const k=t<2?.28*Math.sin(t*15)*Math.exp(-t*3):0;
        o.scale.set(1+k*.5,1-k,1+k*.5);
      }}/>
      <Waterfall x={-82.6} z={18} rot={PI / 2} w={5} h={10} />
      <Moving
        make={swing}
        at={[53.2, L.at(53.2, -45.2) + 4.75, -45.2]}
        move={(o, t) => {
          o.rotation.x = swingAngle(t);
        }}
      />
      <Moving make={boat} at={[63, -0.08, 10.6]} move={(o, t) => ((o.position.y = -0.1 + Math.sin(t * 1.1) * 0.04), (o.rotation.y = 0.7 + Math.sin(t * 0.3) * 0.1))} />
    </>
  ),
};
