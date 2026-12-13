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
/** Quill Engine: mesin hitung kuningan dengan lima lubang kunci. */
function engine() {
  const g = new T.Group();
  const body = new T.Group();
  const brass = metal("#d9a441", 0.35);
  M(body, box(2.3, 0.3, 1.3, 0.08), flat("#54321d"), [0, 0.15, 0]);
  M(body, box(2.0, 1.15, 1.0, 0.14), flat("#7a4a2b"), [0, 0.85, 0]);
  M(body, box(1.8, 0.3, 0.1, 0.04), brass, [0, 0.62, 0.5]);
  M(body, lathe([[0, 0], [0.62, 0], [0.6, 0.12], [0.42, 0.46], [0.16, 0.66], [0, 0.68]], { seg: 28 }), brass, [0, 1.42, 0]);
  M(body, blob(0.1, [], [1, 1, 1], 4), metal("#fff0b0"), [0, 2.16, 0]);
  M(body, box(0.9, 0.07, 0.2, 0.03), flat("#1c100a"), [0, 1.43, 0.36]);
  for (const s of [-1, 1]) M(body, torus(0.3, 0.06, 8, 24), brass, [s * 1.06, 0.95, 0], [0, PI / 2, 0]);
  g.add(bake(body));
  const lights: T.Mesh[] = [];
  const keys: T.Object3D[] = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.36;
    lights.push(noCast(M(g, sphere(0.085, 16, 12), glow("#3a2318"), [x, 1.08, 0.52])));
    const k = key();
    k.position.set(x, 0.62, 0.64);
    k.scale.setScalar(0.62);
    k.rotation.y = PI / 2;
    k.visible = false;
    g.add(k);
    keys.push(k);
  }
  g.userData.lit = (n: number) => {
    lights.forEach((l, i) => (l.material = i < n ? glow("#7dffa6") : glow("#3a2318")));
    keys.forEach((k, i) => (k.visible = i < n));
  };
  g.userData.lit(0);
  return g;
}

export function key() {
  const g = new T.Group();
  const m = metal("#ffd257", 0.25);
  M(g, torus(0.17, 0.05, 10, 24), m, [0, 0, 0.3], [0, PI / 2, 0]);
  M(g, cylinder(0.04, 0.04, 0.5, 10), m, [0, 0, -0.08], [PI / 2, 0, 0]);
  for (const z of [-0.2, -0.3]) M(g, box(0.05, 0.14, 0.05, 0.01), m, [0, -0.09, z]);
  return bake(g);
}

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

/** Wadah untuk semua kembang api satu adegan: titik-titik yang meledak bergantian. */
export function fireworks() {
  const BURSTS = 5;
  const N = 70;
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(BURSTS * N * 3);
  const col = new Float32Array(BURSTS * N * 3);
  const dirs: T.Vector3[] = [];
  const r = random(11);
  const palette = ["#ffd257", "#ff7a5c", "#7de0ff", "#b6ff8a", "#ff9ad5"].map((c) => new T.Color(c));
  for (let i = 0; i < BURSTS * N; i++) dirs.push(V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(2.6 + r() * 1.2));
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.BufferAttribute(col, 3));
  const points = new T.Points(geo, new T.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  points.frustumCulled = false;
  const group = G(new T.Group());
  group.add(points);
  const update = (t: number) => {
    for (let b = 0; b < BURSTS; b++) {
      const u = ((t + b * 0.43) / 2.1) % 1;
      const turn = Math.floor((t + b * 0.43) / 2.1);
      const cx = Math.sin(b * 2.4 + turn * 1.7) * 8;
      const cy = 9 + ((b * 3 + turn * 2) % 5);
      const k = 1 - (1 - u) ** 3;
      const fade = (1 - u) ** 1.4;
      const c = palette[(b + turn) % palette.length];
      for (let i = 0; i < N; i++) {
        const d = dirs[b * N + i];
        const j = (b * N + i) * 3;
        pos.set([cx + d.x * k, cy + d.y * k - u * u * 1.6, -15 + d.z * k], j);
        col.set([c.r * fade, c.g * fade, c.b * fade], j);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  return { group, update };
}
