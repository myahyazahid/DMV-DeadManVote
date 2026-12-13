// Alam di sekitar Old Ruby Mine: ngarai merah dengan air terjun, lembah kristal, fosil raksasa, dan mata air panas.
import type { Group } from "three";
import { hintTone, splash } from "../../audio/sound";
import { burst, splashAt } from "../fx";
import { playerPos } from "../store";
import { onLand, type XZ } from "../toon/land";
import * as N from "../toon/nature";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { doIt, read, solids, trunks, spot, toast } from "./kit";
import { buttes, cliffAt, land, plant, rim, scatter, solidButtes, Steam, view, Waterfall, type Butte, type Wild } from "./wild-kit";

const PI = Math.PI;
/** Sungai dari air terjun di utara ke danau di selatan: [x, z]. Bagian tengahnya melewati kamp. */
export const CREEK: XZ[] = [[-25, -47], [-24.6, -34], [-22.4, -22], [-20.5, -14], [-21.6, -4], [-20, 6], [-22.4, 16], [-21, 30], [-24, 42], [-26, 53]];
const SPRINGS: [number, number, number][] = [[-54, 32, 4], [-60.5, 39, 2.8], [-49.5, 41, 2.4]];
export const MINE_LAND = land({
  core: [-28, 27, -17, 25],
  walk: [-90, 90, -84, 90],
  hill: 3,
  peaks: [[2, -37, 15, 10], [66, -58, 18, 9], [-72, -44, 17, 8], [52, 78, 18, 7]],
  lakes: [[-25, -47, 6], [-27, 56, 9], ...SPRINGS],
  river: { pts: CREEK, width: 2.7 },
  trails: [
    [[28, 4], [36, -6], [42, -15], [48, -22]],
    [[26, -8], [25, -20], [17, -30], [4, -36]],
    [[-28, 10], [-38, 20], [-49, 28]],
    [[12, 26], [26, 36], [41, 42]],
    [[-27, -6], [-32, -20], [-32, -36], [-30, -42]],
    [[-49, 28], [-42, 44], [-37, 53]],
  ],
  colors: { base: "#e8b987", alt: "#deaa76", trail: "#cf9460", high: "#cc7d52", shore: "#d9b98a" },
});
const L = MINE_LAND;
export const MINE_BUTTES: Butte[] = [[-44, -50, 9, 14], [6, -66, 12, 15], [42, -50, 9, 16], [-68, 8, 11, 14], [66, 16, 11, 15], [22, 68, 10, 12], [-48, 68, 9, 13]];
const HOLLOW: [number, number] = [49, -23];
const BONES: [number, number] = [48, 45];
const SPOTS: number[][] = [[...HOLLOW, 9], [...BONES, 8], [2, -37, 6], [-25, -50, 12], ...MINE_BUTTES.map(([x, z, r]) => [x, z, r * 1.35])];
const ROCKS = scatter(L, 60, 51, { avoid: SPOTS, gap: 6, size: [0.6, 2.6] });
const CACTI = scatter(L, 26, 87, { avoid: [...SPOTS, ...ROCKS.map(([x, z]) => [x, z, 2])], gap: 8, size: [0.8, 1.5] });
const PINES = scatter(L, 16, 19, { around: [-27, 56, 19], gap: 3, size: [0.9, 1.5], avoid: SPOTS });
const GEMS = Array.from({ length: 13 }, (_, i) => {
  const a = i * 2.4;
  const r = 3.2 + (i % 4) * 1.3;
  return [HOLLOW[0] + Math.sin(a) * r, HOLLOW[1] + Math.cos(a) * r, 0.7 + ((i * 5) % 7) * 0.24];
});

function build(g: Group) {
  buttes(g, rim(9), "#c26b49", "#da8f62", L);
  cliffAt(g, L, [-25, -54.2], 0, 5, 9.5, "#c97650", "#dd9468");
  B.pond(g, -25, -47, 6, true);
  B.pond(g, -27, 56, 9);
  for (const [x, z, r] of SPRINGS) B.pond(g, x, z, r, true, ["#f2c98a", "#3fc0c4", "#8fe6dc"]);
  plant(g, L, ROCKS, (p, s, i) => P.rock(p, 0, 0, s, i % 2 ? "#a96d46" : "#b5794f"));
  plant(g, L, CACTI, (p, s) => P.cactus(p, 0, 0, s));
  plant(g, L, PINES, (p, s) => N.pine(p, s, "#6a9450"));
  N.crystal(onLand(g,L,...HOLLOW),[0,0,0],1.15,"#ab49d2",[0,0,.1]);
  plant(g, L, GEMS, (p, s, i) => {
    const c = ["#e0244a", "#b04ae0", "#ff6f91"][i % 3];
    N.crystal(p, [0, -0.1, 0], s, c, [0.12, i, 0.16]);
    N.crystal(p, [0.45 * s, -0.1, 0.2], s * 0.55, c, [0.1, i, -0.45]);
    N.crystal(p, [-0.4 * s, -0.1, 0.1], s * 0.45, c, [-0.2, i, 0.5]);
  });
  N.bones(onLand(g, L, ...BONES, 0, 0.1));
  P.grass(g, 320, [-90, 90, -84, 90], "#b79a52", (x, z) => Math.abs(x) < 31 && z > -17 && z < 28, 43, L.at);
  P.grass(g, 160, [-48, -8, -54, 72], "#8aa84c", (x, z) => (z > -12 && z < 28) || L.toWater(x, z) < 0.6 || L.toWater(x, z) > 6, 47, L.at);
  N.blooms(g, scatter(L, 70, 65, { gap: 2, ok: (x, z) => L.toWater(x, z) < 12 }).map(([x, z]) => [x, z]), "#ffb74a", L.at);
  // puncak di atas tambang
  P.bench(onLand(g, L, 2, -34.6), 0, 0);
  N.cairn(onLand(g, L, 4.6, -37.4));
  P.lampPost(onLand(g, L, -0.4, -36), 0, 0);
  // perkemahan pemburu fosil
  B.tent(onLand(g, L, 54.5, 39.5, -0.9), 0, 0, 0, "#cfd8c0");
  P.crate(onLand(g, L, 43, 41), 0, 0, 0.8);
  P.pickaxe(onLand(g, L, 43.4, 42.4), [0, 0, 0], [0, 0.6, -0.3]);
  for (const [x, z, r] of [[-47.8, 33, 0.4], [-56, 38.6, 1.2]]) B.log(onLand(g, L, x, z), 0, 0, r);
}

export const mineWild: Wild = {
  id: "mine",
  land: L,
  build,
  landmarks: [
    { id: "ruby-falls", name: "Ruby Falls", x: -25, z: -46, r: 11 },
    { id: "crystals", name: "Crystal Hollow", x: HOLLOW[0], z: HOLLOW[1], r: 8 },
    { id: "bones", name: "The Old Bones", x: BONES[0], z: BONES[1], r: 9 },
    { id: "rim", name: "Rim Lookout", x: 2, z: -36, r: 6 },
    { id: "springs", name: "The Hot Springs", x: -54, z: 35, r: 10 },
  ],
  colliders: [
    ...solidButtes(MINE_BUTTES),
    spot(0, -16.8, 10, 8), spot(-10, -13.4, 7, 6), spot(10.2, -13.4, 7, 6), // punggung tebing tambang
    spot(-25, -56.4, 24, 5), spot(-34.6, -52.6, 5, 5), spot(-15.4, -52.6, 5, 5), // tebing air terjun
    ...solids(ROCKS, 1.1, 0.62), ...solids(CACTI, 0.7), ...trunks(PINES, 0.5), ...solids(GEMS, 0.95), spot(...HOLLOW,.63),
    spot(BONES[0], BONES[1], 2.4, 2.4), spot(54.5, 39.5, 2.3), spot(43, 41, 0.8, 0.8, 0.8),
    spot(2, -34.6, 1.5, 0.5, 0.5), spot(4.6, -37.4, 0.7), spot(-0.4, -36, 0.4),
  ],
  people: [
    {
      id: "digby", who: "digby", name: "Professor Digby", x: 42.4, z: 44.6, rot: 1.4,
      lines: [
        "Sixty-six million years old, and still better preserved than the voting records!",
        "I call it Electosaurus. It went extinct because nobody counted the eggs.",
        "Have you seen the falls? Follow the creek north. Bring a hat. You have a hat. Splendid.",
      ],
    },
  ],
  pets: [
    ...[[-34, -28], [40, -8], [30, 40], [60, 32]].map(([x, z], i) => ({ id: `rabbit-m${i}`, kind: "rabbit" as const, x, z, roam: 6 })),
    { id: "fox-m", kind: "fox", x: -40, z: 18, roam: 8 },
    { id: "fox-m2", kind: "fox", x: 22, z: -26, roam: 7 },
    ...[[-14, 56], [-14, 64]].map(([x, z], i) => ({ id: `deer-m${i}`, kind: "deer" as const, x, z, roam: 6 })),
    { id: "fawn-m", kind: "fawn", x: -12, z: 60, roam: 5, scale: 0.6 },
    ...[[-27, 56], [-24, 58], [-30, 54]].map(([x, z], i) => ({ id: `duck-m${i}`, kind: "duck" as const, x, z, roam: 5, swim: true })),
    { id: "donkey-w", kind: "donkey", x: 50, z: 36, roam: 4, pet: ["Pet Fossil the donkey", "Fossil is four years old. The Professor thinks the name is funny."] },
    ...[[-17, -40], [-33, -40], [46, 38]].map(([x, z], i) => ({ id: `bird-m${i}`, kind: "songbird" as const, x, z, roam: 4 })),
  ],
  flocks: [
    { kind: "eagle", n: 2, x: 2, z: -37, y: 12, r: 18, speed: 0.2 },
    { kind: "butterflyA", n: 4, x: -17, z: -42, y: 1.3, r: 6, speed: 0.5 },
    { kind: "bat", n: 5, x: 49, z: -23, y: 5, r: 7, speed: 0.7 },
  ],
  interactables: [
    view("view-falls", -28.4, -38, PI, "The falls never stop. Nobody has ever managed to bribe them.", 2.6),
    view("view-rim", 2, -33.4, 0, "Far below, the dig site looks like a chessboard."),
    view("view-springs", -47.6, 31, -PI / 2, "Warm steam, quiet hills. Your shoulders drop two centimetres."),
    doIt("crystal-song", "Tap the crystals", HOLLOW[0], HOLLOW[1], () => {
      [0, 1, 2, 3].forEach((i) => setTimeout(() => hintTone(i), i * 180));
      burst({ x: HOLLOW[0], y: L.at(...HOLLOW) + 1, z: HOLLOW[1], color: ["#e0244a", "#b04ae0", "#ffb3c6"], n: 26, speed: 2, up: 2.6, gravity: 1.4, life: 1.6, size: 0.08 });
      toast("They ring like bells. Cold, warm, hot: you know this song.");
    }, 2.2),
    read("bones-sign", "Study the bones", 48, 48, ["A long neck, a small head, and an enormous mouth.", "Professor Digby insists it is not related to the Governor."], 2.4),
    doIt("springs-dip", "Dip your feet", -50.2, 34.6, () => {
      splash();
      splashAt(playerPos.x - 0.58, playerPos.z - 0.39, 10);
      toast("Ahhh. Exactly the right temperature for a tired detective.");
    }, 1.7),
  ],
  Extra: () => (
    <>
      <Waterfall x={-25} z={-53.4} rot={0} w={5} h={9.5} />
      <Steam spots={SPRINGS} />
    </>
  ),
};
