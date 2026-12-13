// Alam di sekitar Foggy Pier: teluk palem, kapal karam, tebing camar, tanjung paus, dan lembah pakis tersembunyi.
import { Group, type Object3D } from "three";
import { sfx, splash, whaleSong } from "../../audio/sound";
import { burst, splashAt } from "../fx";
import { ease, G } from "../toon/geo";
import { onLand, type Land } from "../toon/land";
import * as N from "../toon/nature";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { doIt, Moving, read, solids, trunks, spot, toast } from "./kit";
import { buttes, land, plant, rim, scatter, solidButtes, view, type Butte, type Wild } from "./wild-kit";

const PI = Math.PI;
/** Garis pantai berliku. Laut ada di z yang lebih besar. */
export const shore = (x: number) => 1.2 + Math.sin(x * 0.35) * 0.7;
export const onDock = (x: number, z: number) => Math.abs(x) < 1.3 && z > 0.6;
const base = land({
  core: [-29, 29, -18, 60],
  walk: [-90, 90, -84, 11.3],
  hill: 2.6,
  peaks: [[-62, -42, 16, 13], [72, -50, 18, 8], [-20, -78, 14, 5], [76, -20, 11, 5]],
  lakes: [[4, -67, 5.5]],
  trails: [
    [[-28, -7.5], [-38, -8], [-48, -8.4]],
    [[-28, -9], [-40, -18], [-52, -30], [-61, -40]],
    [[28, -11], [40, -9], [50, -7]],
    [[28, -11], [44, -13], [60, -15], [74, -18]],
    [[0, -18], [3, -32], [3, -46], [4, -58]],
  ],
  colors: { base: "#ecd3a0", alt: "#e4c78e", trail: "#d6b27c", high: "#a9b878", shore: "#8fb45c" },
  // di tepi laut tanah turun jadi pantai landai, sampai dasar laut
  shape: (x, z, h) => {
    const out = z - shore(x) + 1.4;
    return h * ease(-5, -19, z) - Math.min(1.1, Math.max(0, out) * 0.25) - ease(16, 30, z) * 6;
  },
});
/** Papan dermaga rata di atas air. */
export const PIER_LAND: Land = { ...base, at: (x, z) => (onDock(x, z) ? 0 : base.at(x, z)) };
const L = PIER_LAND;
export const PIER_BUTTES: Butte[] = [[-34, -42, 9, 12], [-13, -48, 10, 13], [18, -46, 9, 15], [44, -38, 8, 11]];
const WRECK: [number, number] = [54, -2.4];
const SPOTS: number[][] = [[-62, -42, 6], [-54, -8, 7], [...WRECK, 8], [76, -20, 5], ...PIER_BUTTES.map(([x, z, r]) => [x, z, r * 1.35])];
const TREES = scatter(L, 46, 15, { gap: 6, size: [1, 1.7], avoid: [...SPOTS, [4, -66, 17]], ok: (_, z) => z < -20 });
const PALMS = [
  [-47, -3.4, 1], [-51, -11, 1.2], [-58, -11.6, 1.1], [-61, -4.6, 1.25], [-66, -9, 1], [-72, -3.6, 1.15], [-78, -8.5, 1.05],
  [40, -3.2, 1.05], [64, -6, 1.15], [68, -2.4, 0.95], [82, -5, 1.1], [-40, -2.6, 0.9], [46, -16, 1.1], [34, -4, 0.9],
];
const FERNS = scatter(L, 40, 27, { around: [4, -66, 16], gap: 1.8, size: [0.8, 1.6] });
const HOLLOW = scatter(L, 20, 35, { around: [4, -66, 18], gap: 3.4, size: [1.1, 1.9], avoid: [[4, -67, 8.5]] });
const ROCKS = scatter(L, 34, 45, { gap: 6, size: [0.6, 2], avoid: [...SPOTS, ...[...TREES, ...PALMS].map(([x, z]) => [x, z, 2.4])], ok: (_, z) => z < -2.5 });

function build(g: Group) {
  buttes(g, rim(13).filter(([, z]) => z < -20), "#dc9768", "#ecb283", L);
  plant(g, L, TREES, (p, s, i) => P.tree(p, 0, 0, { s, leaf: i % 2 ? "#6fa85a" : "#7db562" }));
  plant(g, L, PALMS, (p, s) => N.palm(p, s));
  plant(g, L, HOLLOW, (p, s, i) => (i % 2 ? N.pine(p, s, "#4d9560") : P.tree(p, 0, 0, { s, leaf: "#5fa060" })));
  plant(g, L, FERNS, (p, s, i) => (i % 4 ? N.fern(p, s) : N.mushroom(p, s * 0.7, "#8a5cd6")));
  plant(g, L, ROCKS, (p, s) => P.rock(p, 0, 0, s, "#a39a8c"));
  B.pond(g, 4, -67, 5.5);
  P.grass(g, 420, [-90, 90, -84, -5], "#a9b45c", (x, z) => Math.abs(x) < 31 && z > -20, 53, L.at);
  P.grass(g, 160, [-16, 24, -84, -48], "#6fae5a", (x, z) => L.toWater(x, z) < 0.5, 59, L.at);
  ["#fff3dc", "#ff8fb0", "#8fc4e8"].forEach((c, i) => N.blooms(g, scatter(L, 80, 111 + i, { gap: 1.8, ok: (_, z) => z < -7 }).map(([x, z]) => [x, z]), c, L.at));
  // teluk palem
  const c = onLand(g, L, -54.4, -8.6, 0.5, 0);

  for (const s of [-1, 1]) P.post(c, 0, s * 2, 2);
  N.sandcastle(onLand(g, L, -49.4, -4.4));
  // kapal karam
  N.wreck(onLand(g, L, ...WRECK, 0.15, 0));
  P.crate(onLand(g, L, 48.6, -5.2), 0, 0, 0.8);
  P.barrel(onLand(g, L, 59.6, -5), 0, 0, 0.9);
  // tebing camar dan tanjung paus
  P.bench(onLand(g, L, -61.4, -39.6, 0.1), 0, 0);
  N.cairn(onLand(g, L, -64, -42.4));
  P.bench(onLand(g, L, 77.6, -17.6, 0.1), 0, 0);
  B.telescope(onLand(g, L, 79.4, -17.8, 0.3), 0, 0);
  // pulau di cakrawala
  for (const [x, z, r] of [[-70, 92, 9], [38, 108, 13], [96, 70, 7]]) N.islet(G(g, [x, -0.3, z]), r);
}

/** Paus yang melompat keluar dari laut setiap beberapa detik. */
import { performanceState } from "../actions";
const hammock = () => {
  const g=new Group();
  N.hammock(g);
  return g;
};
const LEAP = 15;
const WHALE = { x: 58, z: 44 };
let landed = false;
const leap = (o: Object3D, t: number) => {
  const u = t % LEAP;
  o.visible = u < 3.4;
  if (!o.visible) return void (landed = false);
  const k = u / 3.4;
  o.position.set(WHALE.x + k * 15, -3.6 + Math.sin(k * PI) * 7.4, WHALE.z);
  o.rotation.set(0, PI / 2, 0);
  o.rotateX(-0.95 + k * 1.9);
  if (landed || k < 0.78) return;
  landed = true;
  for (let i = 0; i < 3; i++) burst({ x: WHALE.x + 12 + i, y: 0.4, z: WHALE.z - 1, n: 14, color: ["#ffffff", "#dff6fb"], speed: 3.4, up: 8, size: 0.42, life: 1.5 });
};
const fireflies = () => N.sparks(22, 9, "#fff3a0");

export const pierWild: Wild = {
  id: "pier",
  land: L,
  build,
  landmarks: [
    { id: "palm-cove", name: "Palm Cove", x: -54, z: -7, r: 10 },
    { id: "wreck", name: "The Lost Lady", x: WRECK[0], z: WRECK[1], r: 9 },
    { id: "gull-cliff", name: "Gull Cliff", x: -62, z: -41, r: 7 },
    { id: "whale-point", name: "Whale Point", x: 77, z: -18, r: 7 },
    { id: "fern-hollow", name: "Fern Hollow", x: 4, z: -62, r: 10 },
  ],
  colliders: [
    // laut dalam di kiri kanan dermaga
    spot(-46, 9, 89.4, 11), spot(46, 9, 89.4, 11),
    ...solidButtes(PIER_BUTTES),
    ...trunks(TREES, 0.6), ...trunks(PALMS, 0.5), ...trunks(HOLLOW, 0.5), ...solids(ROCKS, 1.1, 0.62),
    spot(WRECK[0], WRECK[1], 9.6, 4.4), spot(48.6, -5.2, 0.8, 0.8, 0.8), spot(59.6, -5, 0.7, 0.7, 0.82), spot(-49.4, -4.4, 2, 2, 0.4),
    spot(-61.4, -39.6, 1.5, 0.5, 0.5), spot(-64, -42.4, 0.7), spot(77.6, -17.6, 1.5, 0.5, 0.5), spot(79.4, -17.8, 0.6),
  ],
  people: [
    {
      id: "marina", who: "marina", name: "Marina", x: 74.6, z: -16.8, rot: 0.2,
      lines: [
        "Quiet now. Look out to sea, a little to the right. Wait for it.",
        "She jumps every few seconds. I named her Ballot, because she always comes back up.",
        "The Governor wanted to tax her. She splashed him. I have never clapped harder.",
      ],
    },
  ],
  pets: [
    ...[[-46, -1], [-58, -1.4], [-70, -1.2], [46, 0], [62, 0], [72, -1]].map(([x, z], i) => ({ id: `crab-w${i}`, kind: "crab" as const, x, z, roam: 3 })),
    ...[[-60, -36], [-66, -40], [-58, -44], [44, -3], [-42, -4], [80, -14]].map(([x, z], i) => ({ id: `gull-w${i}`, kind: "gull" as const, x, z, roam: 3 })),
    { id: "seal-w", kind: "seal", x: 66, z: -0.8, roam: 1.5, pet: ["Pet Duchess the seal", "Arf. Duchess permits one pat per visitor."] },
    ...[[10, -60], [-3, -73]].map(([x, z], i) => ({ id: `deer-p${i}`, kind: "deer" as const, x, z, roam: 5 })),
    { id: "fawn-p", kind: "fawn", x: 9, z: -62, roam: 4, scale: 0.58 },
    { id: "fox-p", kind: "fox", x: 50, z: -22, roam: 7 },
    ...[[-34, -22], [62, -28], [-50, -24]].map(([x, z], i) => ({ id: `rabbit-p${i}`, kind: "rabbit" as const, x, z, roam: 6 })),
    { id: "duck-p", kind: "duck", x: 4, z: -67, roam: 3, swim: true },
    { id: "duck-p2", kind: "duck", x: 5.4, z: -65.6, roam: 3, swim: true },
  ],
  flocks: [
    { kind: "flyingGull", n: 6, x: -62, z: -38, y: 5, r: 16, speed: 0.4, call: "gull" },
    { kind: "flyingGull", n: 4, x: 60, z: 8, y: 9, r: 16, speed: 0.35 },
    { kind: "butterflyB", n: 6, x: 4, z: -60, y: 1.4, r: 8, speed: 0.45 },
  ],
  interactables: [
    view("view-gull", -61.4, -38.2, 0.15, "The whole coast, all the way to the edge of the map.", 2.2),
    view("view-whale", 77.6, -16.2, -0.2, "Watch the water. She is worth the wait.", 1.9),
    view("view-hollow", 4, -58, PI, "The rocks keep this place secret. Please vote to keep it that way."),
    doIt("hammock", "Rest in the hammock", -54.4, -8.6, () => {
      sfx("step3", 0.7);
      toast("You close your eyes. Waves. Palm leaves. Zero elections.");
    }, 2),
    doIt("sandcastle", "Admire the sandcastle", -49.4, -4.4, () => {
      sfx("cheer", 1.3);
      burst({ x: -49.4, y: 2.2, z: -4.4, color: ["#d8402f", "#f2c14e", "#1f9a8c"], n: 14 });
      toast("It has a tiny town hall. With a tiny, honest ballot box.");
    }, 2),
    read("wreck-name", "Read the name on the hull", 54, -5.6, [
      "THE LOST LADY. Sailed in 1851 with a hold full of blank ballots.",
      "They say the sea filled them in, and the count was perfectly fair.",
    ], 2.4),
    doIt("shells", "Listen to a seashell", -66, -2.4, () => {
      whaleSong();
      toast("First the sea. Then, very far away, someone singing.");
    }, 2),
    doIt("fern-pond", "Touch the still water", 4, -61, () => {
      splash();
      splashAt(4, -62.4, 6);
      toast("One ring, then another, then none. Like it never happened.");
    }, 1.5),
  ],
  Extra: () => (
    <>
      <Moving make={hammock} at={[-54.4,L.at(-54.4,-8.6),-8.6]} move={o=>{
        const a=performanceState.current;
        o.rotation.y=.5;
        o.rotation.z=a?.id==="hammock"?.085*Math.sin(a.time*3)*Math.sin(Math.PI*a.time/a.duration):0;
      }}/>
      <Moving make={N.whale} at={[WHALE.x, -4, WHALE.z]} move={leap} />
      <Moving
        make={fireflies}
        at={[4, 0.2, -64]}
        move={(o, t) => {
          o.children[0]?.children.forEach((c, i) => (c.position.y = 1 + Math.sin(t * 0.8 + i * 1.7) * 0.7 + (i % 4) * 0.3));
          o.rotation.y = t * 0.05;
        }}
      />
    </>
  ),
};
