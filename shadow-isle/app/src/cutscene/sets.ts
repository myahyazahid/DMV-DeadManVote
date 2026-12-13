import { engine, key } from "../world/toon/engine";
export { key };
// Latar dan properti khusus cutscene. Dusty Hollow dan Willow Valley memakai latar yang sama dengan gameplay.
import * as T from "three";
import { buildDusty, buildPier, buildValley, LOCATION_DEFS } from "../world/locations";
import { buildBallotBox } from "../world/toon/cast";
import { G, M, V, bake, blob, extrude, flat, glow, lathe, metal, noCast, random, tube, box, cylinder, sphere, torus } from "../world/toon/geo";
import * as P from "../world/toon/props";
import { ballot, firepit, gravestone, ship, tumbleweed } from "../world/toon/things";

const PI = Math.PI;

export type SetDef = {
  /** kunci cache latar: set dengan `base` sama memakai bangunan yang sama */
  base: string;
  build: (g: T.Group) => void;
  sky: [string, string];
  fog: [number, number];
  sun: string;
  sunPower: number;
  ambient: number;
};

const dusty = LOCATION_DEFS.dusty;
const valley = LOCATION_DEFS.valley;
export const SETS = {
  pier: { base: "pier", build: buildPier, sky: ["#8fb3bd", "#f3dcc0"], fog: [10, 62], sun: "#ffe2bd", sunPower: 1.7, ambient: 0.75 },
  pierDay: { base: "pier", build: buildPier, sky: ["#62b8e8", "#ffeccb"], fog: [40, 120], sun: "#fff1d8", sunPower: 2.3, ambient: 0.45 },
  dusty: { base: "dusty", build: buildDusty, sky: dusty.sky, fog: dusty.fog, sun: dusty.sun, sunPower: 2.3, ambient: 0.45 },
  dustyNight: { base: "dusty", build: buildDusty, sky: ["#141a3a", "#4a3a66"], fog: [26, 100], sun: "#8fa8ff", sunPower: 0.75, ambient: 0.14 },
  valley: { base: "valley", build: buildValley, sky: valley.sky, fog: valley.fog, sun: valley.sun, sunPower: 2.3, ambient: 0.45 },
} satisfies Record<string, SetDef>;
export type SetId = keyof typeof SETS;

// ---------------------------------------------------------------- properti bergerak
/** Lima pecahan kunci yang melayang berputar. */
function keys() {
  const g = new T.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI;
    const k = key();
    k.position.set(Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95);
    k.rotation.set(0.5, a, 0);
    k.scale.setScalar(1.15);
    g.add(k);
  }
  g.userData.spin = 0.9;
  g.userData.bob = 0.08;
  return g;
}

function ribbon() {
  const g = new T.Group();
  for (const s of [-1, 1]) M(g, lathe([[0, 0], [0.22, 0], [0.06, 0.1], [0.05, 1.05], [0.1, 1.12], [0, 1.18]], { seg: 14 }), metal("#e8b04a"), [s * 1.5, 0, 0]);
  M(g, tube([V(-1.5, 1.0, 0), V(0, 0.84, 0.04), V(1.5, 1.0, 0)], 0.045, false, 20, 8), flat("#d8402f", 0.6));
  for (const s of [-1, 1]) M(g, blob(0.17, [], [1.2, 0.8, 0.5], 5), flat("#d8402f", 0.6), [s * 0.17, 0.88, 0.07], [0, 0, s * 0.4]);
  M(g, blob(0.08, [], [1, 1, 0.8], 4), flat("#a82a1c", 0.6), [0, 0.86, 0.12]);
  return bake(g);
}

function stand() {
  const g = new T.Group();
  P.crate(g, 0, 0, 0.75, 0, 0);
  return bake(g);
}

/** Boot Hill: nisan-nisan di adegan pemilih hantu. */
function graves() {
  const g = new T.Group();
  [[-31, 4.5], [-28.4, 4.3], [-25.8, 4.6], [-31, 8.6], [-28.3, 8.8], [-25.7, 8.5]].forEach(([x, z], i) => gravestone(g, x, z, i));
  P.fence(g, [-33, 2.4], [-24, 2.4], "#5a3a24");
  return bake(g);
}
/** Api unggun dengan lidah api yang bergoyang. */
function bonfire() {
  const g = new T.Group();
  const pit = new T.Group();
  firepit(pit, 0, 0);
  g.add(bake(pit));
  const fire = new T.Group();
  // lidah api runcing: jingga tinggi di belakang, kuning di tengah, putih hangat di depan (kamera ada di sisi +z)
  const tongue = (r: number, h: number, c: string, x: number, z: number, tilt: number) =>
    noCast(M(fire, lathe([[0, 0], [r * 0.7, h * 0.06], [r, h * 0.24], [r * 0.72, h * 0.5], [r * 0.3, h * 0.78], [0, h]], { seg: 14 }), glow(c), [x, 0.12, z], [0, 0, tilt]));
  tongue(0.26, 1.15, "#f2591d", 0, -0.12, 0.04);
  tongue(0.2, 0.85, "#f2591d", -0.2, -0.06, 0.24);
  tongue(0.2, 0.78, "#f2591d", 0.21, -0.06, -0.22);
  tongue(0.19, 0.8, "#ffa52e", 0.02, 0.08, -0.05);
  tongue(0.13, 0.5, "#ffa52e", -0.17, 0.1, 0.2);
  tongue(0.11, 0.46, "#fff0a8", 0.03, 0.2, 0.03);
  g.add(fire);
  g.userData.flame = fire;
  return g;
}

export const PROPS = { graves, bonfire, ballot, ship, engine, keys, tumbleweed, ribbon, stand, box: buildBallotBox, realBox: buildBallotBox };
export type PropId = keyof typeof PROPS;
export const isProp = (id: string): id is PropId => id in PROPS;

export { fireworks } from "../world/toon/fireworks";
