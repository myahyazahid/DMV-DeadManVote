// Hewan gaya kartun bulat, dibuat dari kode. Satu material berwarna per titik, jadi tiap bagian cuma satu draw call.
import * as T from "three";
import { G, V, bake, blob, detail, joint, lathe, tube, type P3, capsule, cylinder, torus } from "./geo";

const PI = Math.PI;
export type Beast = {
  root: T.Group;
  body: T.Group;
  head: T.Group;
  legs: T.Group[];
  wings: T.Group[];
  tail?: T.Group;
  /** tinggi, untuk label dan hati */
  top: number;
  /** kerapatan langkah */
  gait: number;
};

const fur = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
/** Tambah bentuk berwarna. */
function C(parent: T.Object3D, geo: T.BufferGeometry, color: string, p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1) {
  const g = geo.clone();
  const c = new T.Color(color);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  const m = new T.Mesh(g, fur);
  m.position.set(...p);
  m.rotation.set(...r);
  if (typeof s === "number") m.scale.setScalar(s);
  else m.scale.set(...s);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const ball = (parent: T.Object3D, r: number, color: string, p: P3, s: P3 = [1, 1, 1], rot: P3 = [0, 0, 0], detail = 5) =>
  C(parent, blob(1, [], [1, 1, 1], detail), color, p, rot, [r * s[0], r * s[1], r * s[2]]);

function start(top: number, gait: number): Beast {
  const root = new T.Group();
  const body = joint(G(root));
  const head = joint(G(body));
  return { root, body, head, legs: [], wings: [], gait, top };
}
const eyes = (h: T.Object3D, x: number, y: number, z: number, r: number) => {
  for (const s of [-1, 1]) {
    ball(h, r, "#1b1210", [s * x, y, z], [0.8, 1.15, 0.7], [0, s * 0.5, 0], 4);
    ball(h, r * 0.32, "#ffffff", [s * x * 1.04 - r * 0.2, y + r * 0.45, z + r * 0.62], [1, 1, 1], [0, 0, 0], 2);
  }
};
const four = (b: Beast, x: number, z: number, h: number, r: number, color: string, hoof: string) => {
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = joint(G(b.body, [sx * x, h, sz * z]));
    C(l, lathe([[0, 0.12], [r * 1.25, 0.04], [r * 1.05, -h * 0.4], [r * 0.82, -h * 0.75], [r * 0.95, -h + 0.02], [0, -h + 0.02]], { seg: 12, n: 10 }), color);
    C(l, lathe([[0, -h + 0.16], [r * 0.98, -h + 0.15], [r * 1.18, -h], [0, -h]], { seg: 12, curve: false }), hoof);
    b.legs.push(l);
  }
};

// ---------------------------------------------------------------- berkaki empat
function equine(coat: string, mane: string, muzzle: string, { k = 1, ear = 0.2, belly = coat, blaze = false } = {}) {
  const b = start(2.25 * k, 1.5);
  b.root.scale.setScalar(k);
  ball(b.body, 0.5, coat, [0, 1.08, 0], [0.86, 0.9, 1.45], [0, 0, 0], 8);
  ball(b.body, 0.44, coat, [0, 1.12, -0.42], [0.95, 0.95, 1]);
  ball(b.body, 0.4, belly, [0, 0.94, 0.05], [0.85, 0.8, 1.35]);
  b.head.position.set(0, 1.36, 0.5);
  C(b.head, lathe([[0, -0.18], [0.27, -0.12], [0.2, 0.28], [0.18, 0.55], [0, 0.62]], { seg: 16, n: 14 }), coat, [0, 0, 0], [0.62, 0, 0]);
  ball(b.head, 0.27, coat, [0, 0.6, 0.42], [0.82, 0.92, 1.1], [0.35, 0, 0], 7);
  ball(b.head, 0.2, muzzle, [0, 0.44, 0.72], [0.9, 0.84, 1.05], [0.35, 0, 0], 6);
  if (blaze) ball(b.head, 0.1, "#fff6e6", [0, 0.68, 0.63], [0.55, 1.5, 0.5], [0.95, 0, 0]);
  for (const s of [-1, 1]) {
    C(b.head, lathe([[0, 0], [0.07, 0.02], [0.075, 0.1], [0, ear + 0.06]], { seg: 10, n: 8 }), coat, [s * 0.13, 0.8, 0.34], [-0.15, 0, -s * 0.28]);
    ball(b.head, 0.028, "#4a2f28", [s * 0.08, 0.45, 0.91], [1, 1, 0.5], [0, 0, 0], 2);
  }
  eyes(b.head, 0.2, 0.66, 0.54, 0.066);
  for (let i = 0; i < 6; i++) ball(b.head, 0.14 - i * 0.008, mane, [0, 0.88 - i * 0.17, 0.3 - i * 0.12], [0.6, 1, 0.85]);
  ball(b.head, 0.11, mane, [0, 0.85, 0.47], [0.75, 0.6, 1]);
  four(b, 0.24, 0.42, 0.85, 0.115, coat, "#4a3527");
  b.tail = joint(G(b.body, [0, 1.3, -0.78], [0.35, 0, 0]));
  C(b.tail, lathe([[0, -0.72], [0.09, -0.6], [0.13, -0.3], [0.06, 0], [0, 0.05]], { seg: 10, n: 10 }), mane);
  return b;
}
function cow() {
  const b = start(1.85, 1.6);
  const [w, brown] = ["#fff8ec", "#6a4632"];
  ball(b.body, 0.56, w, [0, 0.96, 0], [0.92, 0.86, 1.3], [0, 0, 0], 8);
  for (const [x, y, z, r] of [[0.36, 1.12, 0.28, 0.23], [-0.38, 1.08, -0.2, 0.28], [0.3, 1.2, -0.42, 0.2], [0, 1.36, 0.1, 0.2]]) ball(b.body, r, brown, [x, y, z], [0.85, 0.8, 1]);
  ball(b.body, 0.17, "#f5a8a8", [0, 0.5, -0.22], [1, 0.75, 1]);
  b.head.position.set(0, 1.24, 0.68);
  ball(b.head, 0.3, brown, [0, 0.08, 0.1], [0.95, 1, 0.95], [0, 0, 0], 7);
  ball(b.head, 0.13, w, [0, 0.15, 0.33], [0.7, 1.5, 0.5]);
  ball(b.head, 0.22, "#f7b7ad", [0, -0.1, 0.34], [1.12, 0.8, 0.85], [0, 0, 0], 6);
  for (const s of [-1, 1]) {
    ball(b.head, 0.03, "#8a4a44", [s * 0.09, -0.07, 0.52], [1, 1.2, 0.5], [0, 0, 0], 2);
    ball(b.head, 0.13, brown, [s * 0.37, 0.14, 0.02], [1.2, 0.55, 0.5], [0, 0, -s * 0.25]);
    C(b.head, lathe([[0, 0], [0.055, 0], [0.04, 0.1], [0, 0.2]], { seg: 8, n: 6 }), "#f1e2bd", [s * 0.16, 0.32, 0.06], [0, 0, -s * 0.45]);
  }
  eyes(b.head, 0.2, 0.16, 0.3, 0.062);
  C(b.head, torus(0.21, 0.035, 8, 20), "#b8351f", [0, -0.18, -0.08], [1.0, 0, 0]);
  ball(b.head, 0.075, "#f2c14e", [0, -0.38, 0.06], [1, 1.1, 1]);
  four(b, 0.3, 0.42, 0.62, 0.12, w, "#4a3527");
  b.tail = joint(G(b.body, [0, 1.22, -0.7], [0.2, 0, 0]));
  C(b.tail, tube([V(0, 0, 0), V(0, -0.3, -0.06), V(0, -0.6, 0)], 0.03, false, 8, 6), w);
  ball(b.tail, 0.08, brown, [0, -0.66, 0], [1, 1.5, 1]);
  return b;
}
function sheep() {
  const b = start(1.25, 2.2);
  const [wool, dark] = ["#fffaf0", "#4d4047"];
  ball(b.body, 0.36, wool, [0, 0.64, 0], [1, 0.9, 1.2], [0, 0, 0], 4);
  for (let i = 0; i < 26; i++) {
    const y = 1 - (2 * (i + 0.5)) / 26;
    const q = Math.sqrt(1 - y * y);
    ball(b.body, 0.16, wool, [Math.cos(i * 2.4) * q * 0.31, 0.64 + y * 0.28, Math.sin(i * 2.4) * q * 0.4], [1, 1, 1], [0, 0, 0], 3);
  }
  b.head.position.set(0, 0.86, 0.46);
  ball(b.head, 0.18, dark, [0, 0, 0.08], [0.85, 1.05, 1], [0.2, 0, 0]);
  for (const [x, y] of [[0, 0.17], [-0.1, 0.13], [0.1, 0.13]]) ball(b.head, 0.1, wool, [x, y, 0.02], [1, 1, 1], [0, 0, 0], 3);
  for (const s of [-1, 1]) {
    ball(b.head, 0.09, dark, [s * 0.2, 0.06, 0.02], [1.25, 0.5, 0.6], [0, 0, -s * 0.35], 3);
    ball(b.head, 0.05, "#ffffff", [s * 0.085, 0.06, 0.225], [1, 1.1, 0.6], [0, s * 0.3, 0], 3);
    ball(b.head, 0.025, "#1b1210", [s * 0.085, 0.06, 0.255], [1, 1.2, 0.6], [0, 0, 0], 2);
  }
  four(b, 0.17, 0.24, 0.36, 0.065, dark, "#2c2228");
  return b;
}
function deer(young = false) {
  const b = start(1.75, 2);
  const [a, light] = ["#c08a56", "#f6ead2"];
  ball(b.body, 0.33, a, [0, 0.92, 0], [0.82, 0.88, 1.4], [0, 0, 0], 7);
  ball(b.body, 0.24, light, [0, 0.84, 0.1], [0.85, 0.8, 1.2]);
  for (let i = 0; i < 8; i++) ball(b.body, 0.035, light, [(i % 2 ? 1 : -1) * 0.2, 1.1 + (i % 3) * 0.02, -0.34 + i * 0.07], [1, 0.6, 1], [0, 0, 0], 2);
  b.head.position.set(0, 1.12, 0.36);
  C(b.head, lathe([[0, -0.16], [0.15, -0.1], [0.1, 0.2], [0.1, 0.42], [0, 0.46]], { seg: 12, n: 10 }), a, [0, 0, 0], [0.45, 0, 0]);
  ball(b.head, 0.17, a, [0, 0.46, 0.24], [0.9, 0.9, 1.1], [0.25, 0, 0], 6);
  ball(b.head, 0.095, light, [0, 0.38, 0.4], [0.95, 0.8, 1.1], [0.25, 0, 0]);
  ball(b.head, 0.04, "#2a1a16", [0, 0.41, 0.5], [1.2, 0.8, 0.8], [0, 0, 0], 3);
  for (const s of [-1, 1]) {
    ball(b.head, 0.1, a, [s * 0.2, 0.56, 0.16], [1.35, 0.6, 0.45], [0, 0, s * 0.5], 4);
    if (!young) {
      C(b.head, tube([V(s * 0.07, 0.6, 0.18), V(s * 0.16, 0.82, 0.1), V(s * 0.2, 1.02, 0.18)], 0.025, false, 8, 5), "#8a6440");
      C(b.head, tube([V(s * 0.14, 0.78, 0.12), V(s * 0.28, 0.9, 0.16)], 0.02, false, 5, 5), "#8a6440");
    }
  }
  eyes(b.head, 0.13, 0.5, 0.33, 0.045);
  four(b, 0.16, 0.32, 0.72, 0.066, a, "#4a3527");
  b.tail = joint(G(b.body, [0, 1.02, -0.44]));
  ball(b.tail, 0.08, light, [0, 0, -0.03], [0.8, 1.2, 0.8], [0.4, 0, 0], 3);
  return b;
}
function fox() {
  const b = start(0.95, 2.8);
  const [a, light, dark] = ["#e0743a", "#fff3dc", "#4a2f28"];
  ball(b.body, 0.2, a, [0, 0.42, 0], [0.88, 0.9, 1.6], [0, 0, 0], 6);
  ball(b.body, 0.15, light, [0, 0.38, 0.2], [0.9, 0.95, 0.9]);
  b.head.position.set(0, 0.6, 0.32);
  ball(b.head, 0.2, a, [0, 0.04, 0.02], [1.12, 0.88, 0.92], [0, 0, 0], 6);
  C(b.head, lathe([[0, 0], [0.11, 0], [0.05, 0.16], [0, 0.22]], { seg: 10, n: 6 }), light, [0, -0.02, 0.13], [PI / 2, 0, 0]);
  ball(b.head, 0.03, "#2a1a16", [0, -0.01, 0.35], [1.1, 0.9, 0.9], [0, 0, 0], 2);
  for (const s of [-1, 1]) C(b.head, lathe([[0, 0], [0.085, 0], [0.04, 0.12], [0, 0.22]], { seg: 8, n: 6 }), a, [s * 0.12, 0.15, 0], [0, 0, -s * 0.2], [1, 1, 0.6]);
  eyes(b.head, 0.09, 0.07, 0.16, 0.034);
  four(b, 0.1, 0.22, 0.28, 0.045, a, dark);
  b.tail = joint(G(b.body, [0, 0.44, -0.3], [-0.9, 0, 0]));
  C(b.tail, lathe([[0, 0], [0.06, 0.03], [0.14, 0.3], [0.09, 0.5], [0, 0.56]], { seg: 10, n: 8 }), a);
  ball(b.tail, 0.09, light, [0, 0.52, 0], [0.8, 1.2, 0.8], [0, 0, 0], 4);
  return b;
}
function pig() {
  const b = start(1.05, 2.4);
  const [pink, deep, spot] = ["#f6a9a0", "#ee8d86", "#b9756a"];
  ball(b.body, 0.38, pink, [0, 0.56, 0], [0.92, 0.86, 1.3], [0, 0, 0], 8);
  ball(b.body, 0.16, spot, [0.2, 0.74, -0.14], [0.9, 0.7, 1.1]);
  b.head.position.set(0, 0.68, 0.44);
  ball(b.head, 0.25, pink, [0, 0, 0.04], [1, 0.95, 0.9], [0, 0, 0], 7);
  C(b.head, lathe([[0, 0], [0.105, 0], [0.115, 0.06], [0.095, 0.13], [0, 0.13]], { seg: 16, n: 10 }), deep, [0, -0.04, 0.21], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    ball(b.head, 0.022, "#8a3f3c", [s * 0.04, -0.04, 0.345], [0.8, 1.3, 0.5], [0, 0, 0], 2);
    C(b.head, lathe([[0, 0], [0.08, 0.02], [0.06, 0.1], [0, 0.17]], { seg: 8, n: 6 }), deep, [s * 0.16, 0.17, 0.02], [0.75, 0, -s * 0.5], [1, 1, 0.5]);
  }
  eyes(b.head, 0.12, 0.07, 0.22, 0.04);
  four(b, 0.18, 0.25, 0.28, 0.075, pink, spot);
  b.tail = joint(G(b.body, [0, 0.68, -0.48]));
  C(b.tail, tube(Array.from({ length: 12 }, (_, i) => V(Math.sin(i * 0.9) * 0.05, Math.cos(i * 0.9) * 0.05, -i * 0.012)), 0.018, false, 24, 5), deep);
  return b;
}
function dog() {
  const b = start(1.2, 2.6);
  const [a, w] = ["#c98544", "#fff3dc"];
  ball(b.body, 0.25, a, [0, 0.52, 0], [0.9, 0.9, 1.5], [0, 0, 0], 7);
  ball(b.body, 0.2, w, [0, 0.47, 0.22], [0.95, 0.95, 0.95]);
  b.head.position.set(0, 0.76, 0.36);
  ball(b.head, 0.25, a, [0, 0.06, 0.04], [1, 0.94, 0.94], [0, 0, 0], 7);
  ball(b.head, 0.14, w, [0, -0.03, 0.24], [0.95, 0.78, 1]);
  ball(b.head, 0.05, "#2a1a16", [0, 0.03, 0.375], [1.2, 0.85, 0.8], [0, 0, 0], 3);
  ball(b.head, 0.045, "#ef6f78", [0.03, -0.13, 0.31], [1, 1.2, 0.5], [0.3, 0, 0], 3);
  for (const s of [-1, 1]) ball(b.head, 0.13, "#7d4a26", [s * 0.235, 0.05, 0], [0.5, 1.35, 0.85], [0, 0, s * 0.2]);
  eyes(b.head, 0.1, 0.11, 0.245, 0.044);
  C(b.body, torus(0.165, 0.045, 8, 20), "#d8402f", [0, 0.63, 0.29], [0.95, 0, 0]);
  four(b, 0.13, 0.25, 0.32, 0.062, a, w);
  b.tail = joint(G(b.body, [0, 0.64, -0.34], [-0.7, 0, 0]));
  C(b.tail, lathe([[0, -0.02], [0.05, 0.02], [0.06, 0.18], [0, 0.34]], { seg: 8, n: 8 }), a);
  return b;
}
function cat(coat = "#57515e", light = "#f3ece2") {
  const b = start(0.95, 3);
  ball(b.body, 0.19, coat, [0, 0.4, 0], [0.9, 0.92, 1.5], [0, 0, 0], 6);
  ball(b.body, 0.14, light, [0, 0.37, 0.18], [0.9, 0.95, 0.9]);
  b.head.position.set(0, 0.6, 0.27);
  ball(b.head, 0.21, coat, [0, 0.04, 0.02], [1.08, 0.9, 0.9], [0, 0, 0], 7);
  ball(b.head, 0.09, light, [0, -0.03, 0.18], [1.25, 0.75, 0.7]);
  ball(b.head, 0.02, "#f08a8a", [0, 0, 0.25], [1.3, 0.8, 0.8], [0, 0, 0], 2);
  for (const s of [-1, 1]) {
    C(b.head, lathe([[0, 0], [0.075, 0], [0.04, 0.09], [0, 0.17]], { seg: 8, n: 6 }), coat, [s * 0.12, 0.16, 0], [0, 0, -s * 0.25], [1, 1, 0.6]);
    ball(b.head, 0.05, "#e9d24a", [s * 0.085, 0.06, 0.18], [1, 1.1, 0.6], [0, s * 0.35, 0], 4);
    ball(b.head, 0.034, "#17110f", [s * 0.088, 0.06, 0.2], [0.55, 1.2, 0.5], [0, s * 0.35, 0], 3);
  }
  four(b, 0.09, 0.2, 0.26, 0.045, coat, light);
  b.tail = joint(G(b.body, [0, 0.46, -0.26], [-0.5, 0, 0]));
  C(b.tail, tube([V(0, 0, 0), V(0, 0.2, -0.08), V(0, 0.4, 0.02), V(0, 0.5, 0.12)], 0.035, false, 14, 7), coat);
  return b;
}
function rabbit() {
  const b = start(0.8, 2.2);
  const a = "#c9ab87";
  ball(b.body, 0.2, a, [0, 0.23, -0.03], [0.95, 0.95, 1.2], [0, 0, 0], 6);
  ball(b.body, 0.075, "#fffaf0", [0, 0.26, -0.27], [1, 1, 1], [0, 0, 0], 3);
  b.head.position.set(0, 0.37, 0.17);
  ball(b.head, 0.15, a, [0, 0.03, 0.03], [0.95, 0.95, 1], [0, 0, 0], 6);
  ball(b.head, 0.07, "#f4e7d2", [0, -0.02, 0.14], [1.1, 0.8, 0.8], [0, 0, 0], 3);
  ball(b.head, 0.018, "#e58a8a", [0, 0.015, 0.195], [1.2, 0.8, 1], [0, 0, 0], 2);
  for (const s of [-1, 1]) {
    ball(b.head, 0.06, a, [s * 0.065, 0.27, -0.02], [0.75, 2.6, 0.5], [-0.15, 0, -s * 0.14], 4);
    ball(b.head, 0.035, "#eeb3a6", [s * 0.066, 0.27, 0.013], [0.7, 3.2, 0.4], [-0.15, 0, -s * 0.14], 3);
  }
  eyes(b.head, 0.09, 0.06, 0.125, 0.03);
  four(b, 0.1, 0.12, 0.12, 0.05, a, a);
  return b;
}

// ---------------------------------------------------------------- burung
type BirdOpts = {
  y: number; r: number; body: string; breast?: string; wing: string; beak: string; legs?: string;
  neck?: number; comb?: boolean; head?: string; flat?: boolean; tailUp?: boolean;
};
function bird(o: BirdOpts) {
  const { r, y } = o;
  const b = start(y + r * 2.6, 3.2);
  const hc = o.head ?? o.body;
  ball(b.body, r, o.body, [0, y, 0], [0.92, 0.92, 1.22], [0.12, 0, 0], 6);
  if (o.breast) ball(b.body, r * 0.72, o.breast, [0, y - r * 0.1, r * 0.5], [0.95, 1, 0.9]);
  ball(b.body, r * 0.5, o.wing, [0, y + r * (o.tailUp ? 0.6 : 0.15), -r * 1.15], [0.7, o.tailUp ? 1.25 : 0.45, 1], [o.tailUp ? -0.4 : 0.1, 0, 0]);
  const neck = o.neck ?? r * 0.9;
  b.head.position.set(0, y + r * 0.45, r * 0.85);
  C(b.head, lathe([[0, -r * 0.5], [r * 0.5, -r * 0.4], [r * 0.4, neck], [0, neck + 0.02]], { seg: 12, n: 8 }), hc);
  ball(b.head, r * 0.52, hc, [0, neck + r * 0.1, r * 0.08]);
  if (o.flat) ball(b.head, r * 0.3, o.beak, [0, neck + r * 0.02, r * 0.66], [0.95, 0.35, 1.3], [0.1, 0, 0], 4);
  else C(b.head, lathe([[0, 0], [r * 0.17, 0], [r * 0.1, r * 0.3], [0, r * 0.52]], { seg: 8, n: 6 }), o.beak, [0, neck + r * 0.06, r * 0.5], [PI / 2 + 0.1, 0, 0]);
  if (o.comb) {
    for (let i = 0; i < 3; i++) ball(b.head, r * 0.17, "#d8352f", [0, neck + r * (0.62 - Math.abs(i - 1) * 0.08), r * (0.3 - i * 0.2)], [0.5, 1.1, 1], [0, 0, 0], 3);
    ball(b.head, r * 0.13, "#d8352f", [0, neck - r * 0.2, r * 0.56], [0.7, 1.4, 0.7], [0, 0, 0], 3);
  }
  eyes(b.head, r * 0.3, neck + r * 0.2, r * 0.42, r * 0.11);
  for (const s of [-1, 1]) {
    const w = joint(G(b.body, [s * r * 0.8, y + r * 0.28, 0.02]));
    w.userData.side = s;
    ball(w, r * 0.72, o.wing, [s * r * 0.14, -r * 0.2, -r * 0.14], [0.24, 0.66, 1.2], [0.1, 0, s * 0.12], 4);
    b.wings.push(w);
    if (!o.legs) continue;
    const h = y - r * 0.6;
    const l = joint(G(b.body, [s * r * 0.42, h, 0]));
    C(l, cylinder(r * 0.08, r * 0.08, h, 6), o.legs, [0, -h / 2, 0]);
    for (const a of [-0.5, 0, 0.5]) C(l, capsule(r * 0.07, r * 0.4, 3, 6), o.legs, [Math.sin(a) * r * 0.25, -h + r * 0.07, r * 0.22], [PI / 2, 0, -a]);
    b.legs.push(l);
  }
  return b;
}
/** Hewan yang selalu terbang dengan sayap membentang: camar, burung bangkai, kelelawar. */
function flyer(body: string, wing: string, beak: string, span: number, tip = wing, bat = false) {
  const b = start(0.4, 1);
  const r = span * 0.13;
  ball(b.body, r, body, [0, 0, 0], [0.8, 0.8, bat ? 1.2 : 1.9]);
  ball(b.body, r * 0.7, body, [0, r * 0.25, r * 1.7]);
  if (!bat) C(b.body, lathe([[0, 0], [r * 0.2, 0], [0, r * 0.8]], { seg: 6, curve: false }), beak, [0, r * 0.2, r * 2.2], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    if (bat) C(b.body, lathe([[0, 0], [r * 0.3, 0], [0, r * 0.7]], { seg: 6, curve: false }), body, [s * r * 0.35, r * 0.7, r * 1.7]);
    const w = joint(G(b.body, [s * r * 0.6, 0.02, 0.05]));
    w.userData.side = s;
    ball(w, span * 0.2, wing, [s * span * 0.2, 0, 0], [1.2, 0.1, 0.62], [0, -s * 0.2, 0], 4);
    ball(w, span * 0.14, tip, [s * span * 0.42, 0, -span * 0.06], [1.1, 0.09, 0.55], [0, -s * 0.45, 0], 4);
    b.wings.push(w);
  }
  return b;
}

// ---------------------------------------------------------------- pantai & serangga
function crab() {
  const b = start(0.5, 4);
  const red = "#e2553a";
  ball(b.body, 0.2, red, [0, 0.19, 0], [1.3, 0.62, 0.95], [0, 0, 0], 6);
  ball(b.body, 0.16, "#f6b48c", [0, 0.14, 0.08], [1.2, 0.5, 0.8]);
  for (const s of [-1, 1]) {
    C(b.body, cylinder(0.018, 0.018, 0.16, 6), red, [s * 0.08, 0.33, 0.1]);
    ball(b.body, 0.05, "#ffffff", [s * 0.08, 0.42, 0.11], [1, 1, 1], [0, 0, 0], 3);
    ball(b.body, 0.026, "#17110f", [s * 0.08, 0.425, 0.15], [1, 1.2, 0.6], [0, 0, 0], 2);
    const arm = joint(G(b.body, [s * 0.24, 0.22, 0.1]));
    arm.userData.side = s;
    ball(arm, 0.1, red, [s * 0.12, 0.07, 0.07], [0.85, 1, 0.6], [0, 0, -s * 0.5]);
    ball(arm, 0.05, red, [s * 0.17, 0.17, 0.07], [0.6, 1.4, 0.6], [0, 0, -s * 0.2], 3);
    ball(arm, 0.05, red, [s * 0.08, 0.17, 0.07], [0.6, 1.3, 0.6], [0, 0, s * 0.35], 3);
    b.wings.push(arm);
    const l = joint(G(b.body, [s * 0.18, 0.16, -0.02]));
    for (const z of [-0.13, -0.02, 0.09]) C(l, tube([V(0, 0, z), V(s * 0.14, 0.05, z * 1.2), V(s * 0.22, -0.15, z * 1.4)], 0.022, false, 8, 5), red);
    b.legs.push(l);
  }
  return b;
}
function seal() {
  const b = start(1.2, 1.2);
  const [a, light] = ["#6f7f90", "#dfe6ea"];
  ball(b.body, 0.42, a, [0, 0.36, -0.12], [0.95, 0.82, 1.75], [-0.22, 0, 0], 8);
  ball(b.body, 0.3, light, [0, 0.36, 0.32], [0.9, 1.05, 0.85], [-0.2, 0, 0]);
  b.head.position.set(0, 0.74, 0.42);
  ball(b.head, 0.27, a, [0, 0.08, 0.02], [1, 0.95, 0.98], [0, 0, 0], 7);
  for (const s of [-1, 1]) {
    const fin = joint(G(b.body,[s*.31,.12,.2]));
    fin.userData.side=s;
    b.wings.push(fin);
    ball(fin, 0.2, a, [s*.09,0,0], [1.2, 0.3, 0.7], [0, s * 0.5, -s * 0.3]);
    ball(b.body, 0.17, a, [s * 0.14, 0.12, -0.92], [0.7, 0.3, 1.3], [0, s * 0.35, 0]);
    ball(b.head, 0.1, light, [s * 0.065, 0, 0.25], [1, 0.8, 0.8]);
    for (const y of [-0.02, 0.02]) C(b.head, cylinder(0.006, 0.006, 0.24, 4), "#f6f2ea", [s * 0.22, y, 0.28], [0, 0, PI / 2 + s * y * 5]);
  }
  ball(b.head, 0.045, "#2a2226", [0, 0.07, 0.33], [1.2, 0.8, 0.8], [0, 0, 0], 3);
  eyes(b.head, 0.12, 0.15, 0.22, 0.055);
  return b;
}
function butterfly(c: string) {
  const b = start(0.2, 1);
  C(b.body, capsule(0.014, 0.1, 3, 6), "#3a2a24", [0, 0, 0], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    const w = joint(G(b.body));
    w.userData.side = s;
    ball(w, 0.1, c, [s * 0.095, 0, 0.045], [1, 0.08, 0.85], [0, 0, 0], 2);
    ball(w, 0.07, "#fff3dc", [s * 0.075, 0, -0.06], [1, 0.08, 0.85], [0, 0, 0], 2);
    b.wings.push(w);
  }
  return b;
}

export const BEASTS = {
  horse: () => equine("#a8643a", "#4a2a1c", "#d9b08c", { blaze: true }),
  palomino: () => equine("#e6bd7c", "#fff3dc", "#f2dcc0"),
  donkey: () => equine("#8f8580", "#4a4240", "#e9e1d6", { k: 0.78, ear: 0.42, belly: "#d8cfc4" }),
  deer: () => deer(),
  fawn: () => deer(true),
  cow, sheep, fox, pig, dog, rabbit, crab, seal,
  cat: () => cat(),
  gingercat: () => cat("#e08a3c", "#fff3dc"),
  chicken: () => bird({ y: 0.34, r: 0.2, body: "#fffaf0", wing: "#f0e2c8", beak: "#f0a63c", legs: "#f0a63c", comb: true, tailUp: true }),
  hen: () => bird({ y: 0.33, r: 0.19, body: "#b5622f", breast: "#d58a4a", wing: "#8a4522", beak: "#f0a63c", legs: "#f0a63c", comb: true, tailUp: true }),
  chick: () => bird({ y: 0.15, r: 0.1, body: "#ffd84f", wing: "#f4bf33", beak: "#f08a2c", legs: "#f08a2c", neck: 0.03 }),
  duck: () => bird({ y: 0.2, r: 0.21, body: "#d9cdbb", breast: "#8a5638", wing: "#a3917c", beak: "#f0b23c", head: "#2f7a55", flat: true, neck: 0.17 }),
  duckling: () => bird({ y: 0.11, r: 0.1, body: "#ffe06a", wing: "#e8bf45", beak: "#f08a2c", flat: true, neck: 0.05 }),
  crow: () => bird({ y: 0.28, r: 0.15, body: "#2f2b38", wing: "#211e29", beak: "#6a6472", legs: "#4a4552", neck: 0.06 }),
  songbird: () => bird({ y: 0.14, r: 0.085, body: "#5fa8d8", breast: "#ffb46a", wing: "#3f7fb0", beak: "#f0a63c", legs: "#7a5a3c", neck: 0.02 }),
  gull: () => bird({ y: 0.32, r: 0.16, body: "#ffffff", wing: "#b9c4cc", beak: "#f0a63c", legs: "#f0a63c", neck: 0.08 }),
  flamingo: () => bird({ y: 0.92, r: 0.2, body: "#ff9db0", breast: "#ffb9c4", wing: "#f27e98", beak: "#4a3a3a", legs: "#e8708a", neck: 0.5 }),
  eagle: () => flyer("#6a4a32", "#7d5a3c", "#f2c14e", 2.4, "#4a3322"),
  flyingGull: () => flyer("#ffffff", "#dfe6ea", "#f0a63c", 1.5, "#6f7b86"),
  vulture: () => flyer("#3a2f30", "#4a3a38", "#d9b06a", 2.1, "#2a2224"),
  bat: () => flyer("#4a3a4c", "#6a4f66", "#4a3a4c", 0.8, "#5a4358", true),
  butterflyA: () => butterfly("#ff9f43"),
  butterflyB: () => butterfly("#9d7be8"),
};
export type BeastId = keyof typeof BEASTS;
export function buildBeast(id: BeastId): Beast {
  return detail(0.7, () => {
    const b = BEASTS[id]();
    bake(b.root);
    return b;
  });
}

export type BeastMotion = { phase: number; offset: number; /** 0 biasa .. 1 kepala di tanah */ graze: number };
type Act = {
  /** m/detik */
  speed?: number;
  graze?: boolean;
  /** kepak sayap 0..1 */
  flap?: number;
  /** detik sejak dielus: kepala terangkat, ekor kencang */
  happy?: number;
  /** arah menoleh */
  yaw?: number;
  hop?: boolean;
};
export function animateBeast(b: Beast, t: number, dt: number, m: BeastMotion, { speed = 0, graze = false, flap = 0, happy = 9, yaw = 0, hop = false }: Act = {}) {
  t += m.offset;
  m.phase += speed * dt * b.gait * (hop ? 2.6 : 2.2);
  const moving = Math.min(1, speed / 0.6);
  // kaki silang bergerak bersama (0 & 3, 1 & 2)
  b.legs.forEach((l, i) => (l.rotation.x = Math.sin(m.phase + (i === 0 || i === 3 ? 0 : PI)) * 0.6 * moving));
  const glad = happy < 1.6;
  m.graze += ((graze && !glad ? 1 : 0) - m.graze) * (1 - Math.exp(-dt * 4));
  const peck = b.wings.length ? Math.max(0, Math.sin(t * 7)) * 0.5 : Math.sin(t * 3.4) * 0.06;
  b.head.rotation.x = m.graze * (0.95 + peck) + (glad ? -0.2 + Math.sin(t * 12) * 0.12 : Math.sin(t * 1.3) * 0.05);
  const look = m.graze > 0.5 ? 0 : yaw || Math.sin(t * 0.43) * 0.3;
  b.head.rotation.y += (look - b.head.rotation.y) * (1 - Math.exp(-dt * 5));
  b.body.position.y = Math.abs(Math.sin(m.phase)) * (hop ? 0.22 : 0.04) * moving + (glad ? Math.abs(Math.sin(t * 9)) * 0.06 : 0);
  b.body.scale.y = 1 + Math.sin(t * 2.1) * 0.012;
  if (b.tail) b.tail.rotation.z = Math.sin(t * (glad ? 16 : 2.4)) * (glad ? 0.6 : 0.25);
  for (const w of b.wings) w.rotation.z = (w.userData.side as number) * (flap ? Math.sin(t * 13) * 0.75 * flap + 0.15 * flap : glad ? Math.abs(Math.sin(t * 14)) * 0.8 : 0);
}
