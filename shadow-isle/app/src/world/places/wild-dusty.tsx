// Alam di sekitar Dusty Hollow: gurun dengan lengkungan batu, oasis, bukit pandang, kebun kaktus, dan padang kuda liar.
import type { Group } from "three";
import { sfx, splash } from "../../audio/sound";
import { burst, splashAt } from "../fx";
import { onLand } from "../toon/land";
import * as N from "../toon/nature";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { doIt, read, solids, trunks, spot, toast } from "./kit";
import { buttes, land, plant, rim, scatter, solidButtes, view, type Butte, type Wild } from "./wild-kit";

const PI = Math.PI;
export const DUSTY_LAND = land({
  core: [-34, 34, -12, 25],
  walk: [-90, 90, -84, 90],
  hill: 2.4,
  peaks: [[-58, -38, 16, 11], [70, -62, 18, 8], [36, 72, 16, 6]],
  lakes: [[-60, 36, 8.5]],
  trails: [
    [[36, -1.8], [44, -10], [50, -20], [52, -31], [56, -44]],
    [[-36, -1.8], [-45, -12], [-52, -24], [-58, -37]],
    [[-36, -1.8], [-44, 10], [-50, 24], [-50, 34]],
    [[0, 26], [-3, 38], [-8, 48]],
    [[36, -1.8], [46, 8], [58, 20]],
    [[-8, 48], [-28, 47], [-47, 42]],
    [[-8, 48], [14, 46], [38, 34], [56, 24]],
  ],
  colors: { base: "#f0cd92", alt: "#e6bb7c", trail: "#dba967", high: "#d99a68", shore: "#9fbf62" },
});
const L = DUSTY_LAND;
/** Menara batu lama yang kini ada di dalam area jelajah. */
export const DUSTY_BUTTES: Butte[] = [
  [-50, -60, 9, 13], [-30, -64, 6, 9], [-8, -74, 11, 12], [27, -64, 9, 15], [46, -60, 6, 8],
  [74, -28, 10, 13], [-76, -8, 11, 14], [60, 52, 9, 12], [-46, 64, 10, 13], [8, 72, 10, 11],
];
const ARCH: [number, number] = [52, -31];
const SPOTS: number[][] = [[...ARCH, 10], [-58, -38, 7], [-60, 36, 12], [58, 22, 5], [-8, 48, 9], ...DUSTY_BUTTES.map(([x, z, r]) => [x, z, r * 1.35])];
const CACTI = scatter(L, 46, 41, { avoid: SPOTS, gap: 6, size: [0.8, 1.7] });
const GARDEN = scatter(L, 20, 77, { around: [58, 22, 13], gap: 2.6, size: [0.5, 1.3], avoid: [[58, 22, 3]] });
const ROCKS = scatter(L, 44, 93, { avoid: [...SPOTS, ...CACTI.map(([x, z]) => [x, z, 2])], gap: 6, size: [0.6, 2.3] });
const PALMS = [[-70.5, 33, 1.1], [-69, 41, 1.25], [-63, 47, 1], [-52.5, 45.5, 1.15], [-55, 26, 1.05], [-66, 26.5, 1.2], [-71.5, 37.5, 0.85]];

function build(g: Group) {
  buttes(g, rim(5), "#d98f5e", "#eab083", L);
  N.arch(onLand(g, L, ...ARCH, 0, 0.3));
  plant(g, L, CACTI, (p, s, i) => P.cactus(p, 0, 0, s, i % 2 === 0));
  plant(g, L, GARDEN, (p, s) => P.cactus(p, 0, 0, s));
  plant(g, L, ROCKS, (p, s, i) => P.rock(p, 0, 0, s, i % 2 ? "#b98a62" : "#c99a70"));
  ["#ff7fa0", "#f2c14e", "#fff3dc", "#b28ae0"].forEach((c, i) => N.blooms(g, scatter(L, 46, 11 + i, { around: [58, 22, 14], gap: 0.5 }).map(([x, z]) => [x, z]), c, L.at));
  N.blooms(g, scatter(L, 70, 29, { gap: 4, avoid: SPOTS }).map(([x, z]) => [x, z]), "#f2a13c", L.at);
  P.grass(g, 420, [-90, 90, -84, 90], "#c9b45c", (x, z) => Math.abs(x) < 37 && z > -15 && z < 29, 23, L.at);
  P.grass(g, 170, [-76, -44, 20, 52], "#6fae46", (x, z) => L.toWater(x, z) < 0.6 || L.toWater(x, z) > 7, 31, L.at);
  // oasis
  B.pond(g, -60, 36, 8.5);
  plant(g, L, PALMS, (p, s) => N.palm(p, s));
  plant(g, L, scatter(L, 12, 63, { around: [-60, 36, 14], gap: 2.5, avoid: PALMS.map(([x, z]) => [x, z, 1.6]) }), (p, s, i) => (i % 3 ? N.fern(p, s) : N.bush(p, s * 0.8, "#6fae46", "#ff7fa0")));
  P.bench(onLand(g, L, -49.5, 31, -PI / 2), 0, 0);
  // puncak: bangku, teropong, dan menara batu kecil
  P.bench(onLand(g, L, -58, -36.6), 0, 0);
  N.cairn(onLand(g, L, -60.2, -39.2));
  B.telescope(onLand(g, L, -56, -37.6, 0.6), 0, 0);
  // pelukis di depan lengkungan batu
  N.easel(onLand(g, L, 46.2, -20.8, 2.6));
  B.trough(onLand(g, L, -15.5, 50), 0, 0);
}

export const dustyWild: Wild = {
  id: "dusty",
  land: L,
  build,
  landmarks: [
    { id: "window-rock", name: "Window Rock", x: ARCH[0], z: ARCH[1], r: 11 },
    { id: "oasis", name: "Palm Oasis", x: -60, z: 36, r: 13 },
    { id: "coyote", name: "Coyote Lookout", x: -58, z: -38, r: 7 },
    { id: "garden", name: "The Bloom Garden", x: 58, z: 22, r: 10 },
    { id: "horses", name: "Wild Horse Plain", x: -8, z: 48, r: 9 },
  ],
  colliders: [
    ...solidButtes(DUSTY_BUTTES),
    // kaki lengkungan batu; di antaranya bisa dilewati
    spot(ARCH[0] - 5.4, ARCH[1], 3.4), spot(ARCH[0] + 5.4, ARCH[1], 3.4),
    ...solids(CACTI, 0.7), ...solids(GARDEN, 0.7), ...solids(ROCKS, 1.1, 0.62), ...trunks(PALMS, 0.5),
    spot(-58, -36.6, 1.5, 0.5, 0.5), spot(-60.2, -39.2, 0.7), spot(-56, -37.6, 0.6),
    spot(-49.5, 31, 0.5, 1.5, 0.5), spot(46.2, -20.8, 0.9), spot(-15.5, 50, 1.9, 0.7, 0.58),
  ],
  people: [
    {
      id: "sol", who: "sol", name: "Sol the painter", x: 45, z: -19.2, rot: 2.5,
      lines: ["Shh. I am painting a hole. The rock around it is free.", "People in town look at ballots. Out here I look at light. Walk under the arch, then turn around."],
    },
  ],
  pets: [
    ...([["horse", -12, 44], ["palomino", -4, 51], ["horse", -14, 54], ["palomino", 2, 44]] as const).map(([kind, x, z], i) => ({
      id: `wild-horse-${i}`, kind, x, z, roam: 8, pet: ["Pet the wild horse", "It lets you, this once. You feel chosen."] as [string, string],
    })),
    ...[[-64, 46], [-67.5, 27], [-51, 40]].map(([x, z], i) => ({ id: `flamingo-${i}`, kind: "flamingo" as const, x, z, roam: 2.5 })),
    { id: "oasis-duck", kind: "duck", x: -60, z: 36, roam: 5, swim: true },
    { id: "oasis-duck-2", kind: "duck", x: -62, z: 38, roam: 5, swim: true },
    { id: "desert-fox", kind: "fox", x: 44, z: 16, roam: 8 },
    { id: "desert-fox-2", kind: "fox", x: -44, z: -22, roam: 7 },
    ...[[34, 40], [-30, 38], [26, -30], [60, 8]].map(([x, z], i) => ({ id: `rabbit-d${i}`, kind: "rabbit" as const, x, z, roam: 6 })),
    ...[[50, -24], [64, 26], [-48, 8]].map(([x, z], i) => ({ id: `bird-d${i}`, kind: "songbird" as const, x, z, roam: 4 })),
  ],
  flocks: [
    { kind: "eagle", n: 2, x: -58, z: -38, y: 11, r: 16, speed: 0.2 },
    { kind: "butterflyA", n: 5, x: 58, z: 22, y: 1.2, r: 8, speed: 0.5 },
    { kind: "butterflyB", n: 4, x: -52, z: 46, y: 1.2, r: 6, speed: 0.45 },
  ],
  interactables: [
    view("view-arch", 52, -26.4, PI, "The wind took ten thousand years to make this window."),
    view("view-coyote", -58, -35.4, 0.9, "You can see the whole valley from here. It looks almost honest."),
    view("view-oasis", -50.6, 31, -PI / 2 + 0.2, "Cool water, warm light. Nobody asks for your vote here."),
    read("scope-coyote", "Look through the telescope", -56, -37.6, [
      "You see the town square, the mine, and a very small Governor practising his victory speech.",
      "He is practising it in front of a cow. The cow leaves.",
    ], 1.5),
    doIt("oasis-drink", "Drink from the oasis", -53.2, 32, () => {
      splash();
      splashAt(-54.6, 33.2);
      toast("Sweet and cold. The flamingos look away politely.");
    }, 1.7),
    doIt("smell", "Smell the cactus flowers", 58, 22, () => {
      sfx("step3", 1.5);
      burst({ x: 58, y: L.at(58, 22) + 1, z: 22, color: ["#ff7fa0", "#f2c14e", "#fff3dc"], n: 18, speed: 1, up: 1.8, gravity: 0.8, life: 1.8, size: 0.07 });
      toast("It smells like honey. You get one spine in the nose.");
    }, 2),
  ],
};
