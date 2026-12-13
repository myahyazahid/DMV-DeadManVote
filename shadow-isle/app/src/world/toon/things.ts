// Benda-benda untuk menghidupkan peta: kemah, kuburan, kincir, mercusuar, perahu, dan benda yang bisa disentuh.
import { banner } from "./zama";
import * as T from "three";
import { G, M, V, bake, blob, extrude, flat, glow, lathe, metal, noCast, random, rrect, tube, box, capsule, cylinder, torus } from "./geo";
import { crate, fence, post, rock, signBoard } from "./props";

const PI = Math.PI;
const WOOD = "#7a4a2b";
const PLANK = "#c98f56";
const clothMat = (c: string) => {
  const m = flat(c, 0.95) as T.MeshStandardMaterial;
  m.side = T.DoubleSide;
  return m;
};

// ---------------------------------------------------------------- kemah
export function tent(parent: T.Object3D, x: number, z: number, rot = 0, color = "#f2e2c0") {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  const s = new T.Shape();
  s.moveTo(-1.35, 0);
  s.quadraticCurveTo(-0.55, 0.95, 0, 2.05);
  s.quadraticCurveTo(0.55, 0.95, 1.35, 0);
  s.lineTo(0.55, 0);
  s.quadraticCurveTo(0.2, 0.7, 0, 1.5);
  s.quadraticCurveTo(-0.2, 0.7, -0.55, 0);
  s.closePath();
  const back = new T.Shape();
  back.moveTo(-1.35, 0);
  back.quadraticCurveTo(-0.55, 0.95, 0, 2.05);
  back.quadraticCurveTo(0.55, 0.95, 1.35, 0);
  back.closePath();
  M(g, extrude(s, 0.05, 0.02), clothMat(color), [0, 0, 1.15]);
  M(g, extrude(back, 2.1, 0.03), clothMat(color), [0, 0, -1.05]);
  noCast(M(g, new T.ShapeGeometry(back), flat("#4a3226", 1), [0, 0.01, 1.1], [0, 0, 0], [0.85, 0.85, 1]));
  for (const q of [-1.3, 1.35]) M(g, cylinder(0.045, 0.045, 2.25, 8), flat(WOOD), [0, 1.1, q]);
}
/** Lingkaran batu dan kayu; apinya sendiri bergerak (lihat Flame di places/kit.tsx). */
export function firepit(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  M(g, cylinder(.64, .68, .055, 18), flat("#513932"), [0, .027, 0]);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI;
    rock(g, Math.sin(a) * .68, Math.cos(a) * .68, .31 + .048 * Math.cos(i * 7),
      ["#88756b", "#655451", "#a58e7d"][i % 3], [1.13, .94, 1]);
  }
  for (let i = 0; i < 4; i++) {
    const log = G(g, [0, .17 + .165 * Math.floor(i / 2), 0], [0, .36 + Math.floor(i / 2) * PI / 2, 0]);
    const offset = i % 2 ? .16 : -.16;
    M(log, cylinder(.11, .095, 1.01, 9), flat("#512c20"), [offset, 0, 0], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) M(log, cylinder(.076, .076, .02, 9), flat("#c27842"), [offset, 0, s * .51], [PI / 2, 0, 0]);
  }
  for (let i = 0; i < 12; i++) noCast(M(g, new T.IcosahedronGeometry(.062), glow(i % 3 ? "#f04a19" : "#ffac39"),
    [.39 * Math.cos(i * 2.4), .105, .39 * Math.sin(i * 2.4)]));
}
/** Kayu gelondong untuk duduk. */
export const log = (parent: T.Object3D, x: number, z: number, rot: number) => {
  const g = G(parent, [x, 0.24, z], [0, rot, 0]);
  M(g, cylinder(0.25, 0.25, 1.7, 16), flat("#8a5632"), [0, 0, 0], [0, 0, PI / 2]);
  for (const s of [-1, 1]) M(g, cylinder(0.2, 0.2, 0.02, 16), flat("#e0b27a"), [s * 0.86, 0, 0], [0, 0, PI / 2]);
};
/** Gerobak bertutup kanvas. */
export function wagon(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(1.5, 0.5, 3, 0.08), flat("#b8663a"), [0, 0.95, 0]);
  M(g, cylinder(0.95, 0.95, 2.8, 24, 1, true, 0, PI), clothMat("#fff3dc"), [0, 1.2, 0], [0, PI / 2, PI / 2]);
  for (const q of [-1.3, 0, 1.3]) M(g, torus(0.96, 0.035, 8, 24, PI), flat(WOOD), [0, 1.2, q]);
  for (const sx of [-1, 1])
    for (const q of [-0.95, 0.95]) {
      const w = G(g, [sx * 0.9, 0.5, q], [0, PI / 2, 0]);
      M(w, torus(0.45, 0.06, 8, 28), flat("#54321d"));
      for (let i = 0; i < 4; i++) M(w, box(0.05, 0.86, 0.05, 0.02), flat("#e8c07a"), [0, 0, 0], [0, 0, (i * PI) / 4]);
      M(w, blob(0.1, [], [1, 1, 0.8], 3), flat("#54321d"));
    }
}

// ---------------------------------------------------------------- kota
export function waterTower(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M(g, cylinder(0.09, 0.11, 3.1, 10), flat(WOOD), [sx * 0.95, 1.5, sz * 0.95], [-sz * 0.06, 0, sx * 0.06]);
  for (const a of [0, 1]) for (const s of [-1, 1]) M(g, box(2.35, 0.1, 0.08, 0.03), flat(WOOD), [a ? s * 0.98 : 0, 1.4, a ? 0 : s * 0.98], [0, (a * PI) / 2, 0.55 * s]);
  M(g, box(3.2, 0.16, 3.2, 0.06), flat(PLANK), [0, 3.0, 0]);
  M(g, lathe([[0, 0], [1.12, 0], [1.2, 0.9], [1.1, 1.9], [0, 1.9]], { seg: 28, n: 18 }), flat("#b5683c"), [0, 3.08, 0]);
  for (const y of [0.35, 1.5]) M(g, torus(1.17, 0.045, 6, 32), flat("#5e6168", 0.5), [0, 3.08 + y, 0], [PI / 2, 0, 0]);
  M(g, lathe([[0, 0.95], [0.1, 0.9], [1.35, 0.04], [1.35, 0], [0, 0]], { curve: false, seg: 28 }), flat("#1f8a7d"), [0, 4.96, 0]);
}
/** Menara lonceng terbuka. Loncengnya dikembalikan supaya bisa diayun. */
export function belfry(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M(g, box(0.16, 3.6, 0.16, 0.05), flat("#fff3dc"), [sx * 0.75, 1.8, sz * 0.75]);
  M(g, box(1.9, 0.14, 1.9, 0.06), flat("#1f8a7d"), [0, 2.35, 0]);
  M(g, lathe([[0, 1.5], [0.12, 1.3], [1.35, 0.05], [1.35, 0], [0, 0]], { curve: false, seg: 4 }), flat("#b8452f"), [0, 3.6, 0], [0, PI / 4, 0]);
  M(g, blob(0.11, [], [1, 1, 1], 4), metal("#f2c14e"), [0, 5.12, 0]);
}
export function bellModel() {
  const g = new T.Group();
  M(g, lathe([[0.04, 0], [0.16, -0.06], [0.22, -0.4], [0.38, -0.66], [0.34, -0.66], [0, -0.3]], { seg: 24, n: 20 }), metal("#e0a93f", 0.35));
  M(g, blob(0.08, [], [1, 1, 1], 3), flat("#54321d"), [0, -0.68, 0]);
  M(g, cylinder(0.014, 0.014, 2.1, 6), flat("#e8d7a8"), [0, -1.72, 0]);
  return bake(g);
}
export function gravestone(parent: T.Object3D, x: number, z: number, k = 0) {
  const g = G(parent, [x, 0, z], [0.05 * Math.sin(x * 3), 0.2 * Math.sin(z * 2), 0.07 * Math.sin(x + z)]);
  const stone = flat(k % 2 ? "#b4ada4" : "#a39b94", 1);
  if (k % 3 === 2) {
    M(g, box(0.2, 1.25, 0.16, 0.05), flat(WOOD), [0, 0.6, 0]);
    M(g, box(0.8, 0.2, 0.16, 0.05), flat(WOOD), [0, 0.85, 0]);
  } else {
    M(g, extrude(rrect(0.72, 1.1, 0.3), 0.14, 0.04), stone, [0, 0.45, -0.07]);
    for (let i = 0; i < 3; i++) noCast(M(g, box(0.4 - i * 0.07, 0.035, 0.02, 0.008), flat("#6d665f"), [0, 0.66 - i * 0.13, 0.12]));
  }
  M(g, blob(0.5, [], [0.85, 0.22, 1.35], 4), flat("#b98a5c", 1), [0, 0.02, 0.75]);
}
export function noticeBoard(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  for (const s of [-1, 1]) post(g, s * 0.95, 0, 2.1);
  M(g, box(1.9, 1.15, 0.1, 0.04), flat("#a06a3f"), [0, 1.45, 0]);
  M(g, box(2.2, 0.12, 0.4, 0.05), flat("#b8452f"), [0, 2.14, 0.04], [0.2, 0, 0]);
  const papers: [number, number, string, number][] = [[-0.6, 1.55, "#fff6df", 0.06], [-0.05, 1.4, "#f6d98a", -0.05], [0.5, 1.6, "#fff6df", 0.1], [0.58, 1.16, "#f3c9b0", -0.08]];
  for (const [px, py, c, r] of papers) {
    noCast(M(g, box(0.42, 0.54, 0.02, 0.008), flat(c), [px, py, 0.065], [0, 0, r]));
    for (let i = 0; i < 3; i++) noCast(M(g, box(0.28, 0.03, 0.01, 0.004), flat("#7a5a4a"), [px, py + 0.12 - i * 0.12, 0.082], [0, 0, r]));
  }
}
/** Poster kampanye Fatwell berukuran besar. */
export function billboard(parent: T.Object3D, x: number, z: number, rot: number, text: string, sub: string) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  for (const s of [-1, 1]) post(g, s * 1.7, -0.06, 3.4);
  M(g, box(4.2, 1.9, 0.12, 0.06), flat("#7a1a2a"), [0, 2.35, 0]);
  signBoard(g, text, 3.9, [0, 2.72, 0.08], { ink: "#fff3d6", bg: "#b3263e", edge: "#7a1a2a" });
  signBoard(g, sub, 3.4, [0, 1.86, 0.08], { ink: "#5a2718", bg: "#fff3d6", edge: "#7a1a2a" });
}
export function trough(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(1.9, 0.5, 0.7, 0.08), flat("#a5683a"), [0, 0.32, 0]);
  noCast(M(g, box(1.65, 0.05, 0.48, 0.02), flat("#6cc0da", 0.2), [0, 0.57, 0]));
}
export function piano(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(1.5, 1.25, 0.5, 0.08), flat("#6b3a24"), [0, 0.68, -0.1]);
  M(g, box(1.5, 0.12, 0.45, 0.04), flat("#54321d"), [0, 0.72, 0.32]);
  noCast(M(g, box(1.3, 0.04, 0.24, 0.015), flat("#fffaf0"), [0, 0.79, 0.36]));
  for (let i = 0; i < 10; i++) if (i % 7 !== 2 && i % 7 !== 6) noCast(M(g, box(0.05, 0.05, 0.14, 0.01), flat("#1c1412"), [-0.56 + i * 0.125, 0.82, 0.31]));
  for (const s of [-1, 1]) M(g, box(0.1, 0.68, 0.1, 0.03), flat("#54321d"), [s * 0.66, 0.34, 0.46]);
  M(g, cylinder(0.24, 0.2, 0.46, 18), flat("#b3263e"), [0, 0.23, 1.0]);
}
export function forge(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(1.5, 0.95, 1.1, 0.14), flat("#9a8f86"), [0, 0.47, 0]);
  M(g, box(1.1, 1.5, 0.5, 0.12), flat("#857b73"), [0, 1.6, -0.34]);
  noCast(M(g, blob(0.4, [], [1.1, 0.3, 0.8], 3), glow("#ff8a3c"), [0, 0.95, 0.1]));
  const a = G(g, [1.7, 0, 0.4]);
  M(a, cylinder(0.3, 0.34, 0.6, 18), flat(WOOD), [0, 0.3, 0]);
  M(a, box(0.3, 0.2, 0.22, 0.05), flat("#4a4e57", 0.45), [0, 0.68, 0]);
  M(a, box(0.75, 0.16, 0.3, 0.05), flat("#5b6068", 0.4), [0.05, 0.84, 0]);
}

// ---------------------------------------------------------------- ladang
/** Kebun jagung (instanced): batang dan tongkol. `gap` melubangi barisan untuk jalan. */
export function corn(parent: T.Object3D, x0: number, z0: number, x1: number, z1: number, gap: (x: number, z: number) => boolean) {
  const r = random(19);
  const stalk = lathe([[0, 0], [0.045, 0], [0.03, 1.7], [0, 1.9]], { seg: 5, n: 2, curve: false });
  const leaf = new T.OctahedronGeometry(0.4, 1).scale(0.12, 1, 0.28);
  const ear = new T.IcosahedronGeometry(0.12, 1).scale(0.8, 1.9, 0.8);
  const spots: [number, number][] = [];
  for (let x = x0; x <= x1; x += 0.95) for (let z = z0; z <= z1; z += 0.8) if (!gap(x, z)) spots.push([x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.25]);
  const o = new T.Object3D();
  const add = (geo: T.BufferGeometry, color: string, n: number, place: (k: number) => void) => {
    const im = new T.InstancedMesh(geo, flat(color, 1), spots.length * n);
    spots.forEach(([x, z], i) => {
      for (let k = 0; k < n; k++) {
        o.position.set(x, 0, z);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(0.9 + ((i * 7) % 5) * 0.05);
        place(k + i * 3);
        o.updateMatrix();
        im.setMatrixAt(i * n + k, o.matrix);
      }
    });
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    parent.add(im);
  };
  add(stalk, "#6f9a3f", 1, () => undefined);
  add(leaf, "#7fb04a", 3, (k) => {
    const a = k * 2.1;
    o.position.add(V(Math.sin(a) * 0.2, 0.75 + (k % 3) * 0.32, Math.cos(a) * 0.2));
    o.rotation.set(0, a, -0.5);
  });
  add(ear, "#f2c14e", 1, (k) => o.position.add(V(Math.sin(k) * 0.13, 1.15, Math.cos(k) * 0.13)));
}
export function scarecrow(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, cylinder(0.05, 0.06, 2, 8), flat(WOOD), [0, 1, 0]);
  M(g, cylinder(0.05, 0.05, 1.9, 8), flat(WOOD), [0, 1.45, 0], [0, 0, PI / 2]);
  M(g, lathe([[0, 0.8], [0.38, 0.78], [0.32, 1.2], [0.2, 1.6], [0, 1.62]], { seg: 16, n: 12 }), flat("#3a2f4f"));
  for (const s of [-1, 1]) {
    M(g, capsule(0.12, 0.45, 4, 10), flat("#3a2f4f"), [s * 0.5, 1.45, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 4; i++) M(g, cylinder(0.012, 0.012, 0.3, 4), flat("#e3b94e", 1), [s * 0.95, 1.42 + i * 0.02, (i - 1.5) * 0.04], [0, 0, PI / 2 + (i - 1.5) * 0.25]);
  }
  M(g, blob(0.3, [], [1, 1.05, 0.95], 5), flat("#e6cf95"), [0, 1.88, 0]);
  for (const s of [-1, 1]) noCast(M(g, blob(0.045, [], [1, 1, 0.5], 2), flat("#2a1a14"), [s * 0.11, 1.93, 0.27]));
  noCast(M(g, tube([V(-0.14, 1.8, 0.27), V(0, 1.74, 0.29), V(0.14, 1.8, 0.27)], 0.016, false, 10, 5), flat("#2a1a14")));
  // topi tinggi bekas, sindiran untuk Fatwell
  M(g, lathe([[0, 0], [0.44, 0], [0.44, 0.05], [0.25, 0.07], [0.24, 0.5], [0, 0.5]], { curve: false, seg: 20 }), flat("#2b2238"), [0.02, 2.1, 0], [0, 0, -0.12]);
}
export function windmill(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  M(g, lathe([[0, 0], [1.5, 0], [1.35, 1.2], [1.05, 4.2], [0.95, 5], [0, 5.02]], { seg: 28, n: 18 }), flat("#fff3dc"));
  for (const [y, r] of [[0.16, 1.53], [2.4, 1.27], [4.9, 1.0]]) M(g, torus(r, 0.07, 8, 32), flat("#cf4636"), [0, y, 0], [PI / 2, 0, 0]);
  M(g, lathe([[0, 1.5], [0.2, 1.3], [1.25, 0.06], [1.25, 0], [0, 0]], { curve: false, seg: 24 }), flat("#cf4636"), [0, 5, 0]);
  M(g, extrude(rrect(0.95, 1.7, 0.4), 0.1, 0.04), flat("#8a4f2a"), [0, 0.85, 1.36], [-0.08, 0, 0]);
  for (const y of [2.9, 4.0]) noCast(M(g, new T.CircleGeometry(0.24, 20), glow("#ffd98a"), [0, y, 1.24 - (y - 2.9) * 0.1], [-0.1, 0, 0]));
}
/** Baling-baling kincir, berputar sendiri. */
export function sails() {
  const g = new T.Group();
  for (let i = 0; i < 4; i++) {
    const s = G(g, [0, 0, 0], [0, 0, (i * PI) / 2]);
    M(s, box(0.1, 2.9, 0.08, 0.03), flat(WOOD), [0, 1.45, 0]);
    M(s, box(0.62, 2.1, 0.03, 0.01), clothMat("#fff9ec"), [0.34, 1.75, 0], [0, 0.18, 0]);
    for (let k = 0; k < 5; k++) M(s, box(0.64, 0.05, 0.06, 0.02), flat("#c98f56"), [0.34, 0.78 + k * 0.48, 0.02], [0, 0.18, 0]);
  }
  M(g, blob(0.2, [], [1, 1, 0.8], 4), flat("#cf4636"), [0, 0, 0.06]);
  return bake(g);
}
/** Kolam bulat dengan tepi pasir. */
export function pond(parent: T.Object3D, x: number, z: number, r: number, plain = false, [edge, water, shine] = ["#e6d29a", "#4fb0cf", "#6fc3da"]) {
  const disk = (k: number, c: string, y: number) => {
    const s = new T.Shape();
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * 2 * PI;
      const q = r * k * (1 + 0.06 * Math.sin(a * 3 + x) + 0.04 * Math.sin(a * 5));
      if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    noCast(M(parent, new T.ShapeGeometry(s), flat(c, k < 1.1 ? 0.35 : 1), [x, y, z], [-PI / 2, 0, 0]));
  };
  disk(1.18, edge, 0.018);
  disk(1, water, 0.028);
  disk(0.62, shine, 0.036);
  if (plain) return;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9 + 0.6;
    noCast(M(parent, cylinder(0.28, 0.28, 0.03, 18, 1, false, 0.3, 5.6), flat("#5aa04c"), [x + Math.cos(a) * r * 0.66, 0.05, z + Math.sin(a) * r * 0.66], [0, a, 0]));
    if (i % 2) M(parent, blob(0.1, [], [1, 0.8, 1], 3), flat("#ffb0cb"), [x + Math.cos(a) * r * 0.66, 0.13, z + Math.sin(a) * r * 0.66]);
  }
  for (let i = 0; i < 12; i++) {
    const a = 2.6 + i * 0.13;
    const q = r * (1.04 + (i % 3) * 0.06);
    M(parent, cylinder(0.02, 0.03, 1.1 + (i % 4) * 0.15, 5), flat("#6f9a3f"), [x + Math.cos(a) * q, 0.5, z + Math.sin(a) * q], [0.06 * Math.sin(i), 0, 0.08 * Math.cos(i * 2)]);
    M(parent, capsule(0.055, 0.2, 3, 8), flat("#6b4426"), [x + Math.cos(a) * q, 1.05 + (i % 4) * 0.08, z + Math.sin(a) * q]);
  }
}
export function beehive(parent: T.Object3D, x: number, z: number) {
  M(parent, box(0.7, 0.4, 0.7, 0.05), flat(WOOD), [x, 0.2, z]);
  for (let i = 0; i < 5; i++) M(parent, torus(0.3 - i * i * 0.013, 0.1, 8, 20), flat("#e8b04a"), [x, 0.48 + i * 0.15, z], [PI / 2, 0, 0]);
  noCast(M(parent, new T.CircleGeometry(0.08, 12), flat("#2a1a14"), [x, 0.6, z + 0.39]));
}
export function pumpkin(parent: T.Object3D, x: number, z: number, s = 1) {
  const g = G(parent, [x, 0, z], [0, x * 5, 0]);
  g.scale.setScalar(s);
  for (let i = 0; i < 7; i++) M(g, blob(0.2, [], [0.7, 1, 1.1], 3), flat(i % 2 ? "#ee8a2c" : "#e07a22"), [Math.sin((i / 7) * 2 * PI) * 0.15, 0.2, Math.cos((i / 7) * 2 * PI) * 0.15], [0, (i / 7) * 2 * PI, 0]);
  M(g, cylinder(0.03, 0.045, 0.16, 6), flat("#5a8a3a"), [0, 0.42, 0], [0.2, 0, 0.2]);
}

// ---------------------------------------------------------------- tambang & dermaga
export function detonator(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(0.62, 0.55, 0.5, 0.05), flat("#b8351f"), [0, 0.28, 0]);
  signBoard(g, "TNT", 0.5, [0, 0.3, 0.27], { edge: "#7a1a2a" });
  for (const s of [-1, 1]) M(g, cylinder(0.03, 0.03, 0.12, 8), metal("#d9a441"), [s * 0.2, 0.6, 0]);
}
/** Gagang detonator yang turun saat ditekan. */
export function plunger() {
  const g = new T.Group();
  M(g, cylinder(0.03, 0.03, 0.6, 8), flat("#4a4e57", 0.4), [0, 0.3, 0]);
  M(g, capsule(0.045, 0.4, 4, 10), flat("#f2c14e"), [0, 0.6, 0], [0, 0, PI / 2]);
  return bake(g);
}
export function tntPile(parent: T.Object3D, x: number, z: number) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    M(parent, cylinder(0.09, 0.09, 0.6, 12), flat("#cf3a26"), [x + Math.sin(a) * 0.16 * (i ? 1 : 0), 0.3, z + Math.cos(a) * 0.16 * (i ? 1 : 0)]);
  }
  M(parent, torus(0.26, 0.04, 6, 20), flat("#2a1a14"), [x, 0.32, z], [PI / 2, 0, 0]);
}
export function cage(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  post(g, 0, 0, 2.3);
  M(g, tube([V(0, 2.15, 0), V(0.3, 2.35, 0), V(0.5, 2.2, 0)], 0.035, false, 10, 6), flat(WOOD));
  const c = G(g, [0.5, 1.5, 0]);
  M(c, cylinder(0.28, 0.28, 0.06, 18), flat("#d9a441"));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * PI;
    M(c, tube([V(Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26), V(Math.sin(a) * 0.26, 0.4, Math.cos(a) * 0.26), V(0, 0.65, 0)], 0.012, false, 10, 4), metal("#d9a441", 0.4));
  }
}
export function lighthouse(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  const H = 8.4;
  M(g, lathe([[0, 0], [1.85, 0], [1.8, 0.5], [1.45, 0.75], [0, 0.76]], { curve: false, seg: 28 }), flat("#a39a8c"));
  for (let i = 0; i < 6; i++) {
    const r = (k: number) => 1.4 - k * 0.08;
    M(g, lathe([[0, 0], [r(i), 0], [r(i + 1), H / 6], [0, H / 6]], { curve: false, seg: 32 }), flat(i % 2 ? "#cf4636" : "#fff6e6"), [0, 0.7 + (i * H) / 6, 0]);
  }
  M(g, cylinder(1.35, 1.2, 0.18, 28), flat("#54321d"), [0, 0.7 + H, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI;
    M(g, cylinder(0.025, 0.025, 0.55, 6), flat("#fff6e6"), [Math.sin(a) * 1.25, 1.05 + H, Math.cos(a) * 1.25]);
  }
  M(g, torus(1.25, 0.035, 6, 32), flat("#fff6e6"), [0, 1.33 + H, 0], [PI / 2, 0, 0]);
  noCast(M(g, cylinder(0.62, 0.62, 1.1, 20), glow("#ffe9a8"), [0, 1.3 + H, 0]));
  M(g, lathe([[0, 0.95], [0.12, 0.8], [0.95, 0.04], [0.95, 0], [0, 0]], { curve: false, seg: 24 }), flat("#cf4636"), [0, 1.85 + H, 0]);
  M(g, extrude(rrect(0.95, 1.9, 0.4), 0.14, 0.05), flat("#1f8a7d"), [0, 1.55, 1.3], [-0.05, 0, 0]);
  for (const y of [3.9, 6.2]) noCast(M(g, new T.CircleGeometry(0.24, 18), glow("#ffd98a"), [0, y, 1.35 - y * 0.035], [-0.05, 0, 0]));
}
export function rowboat(color = "#1f8a7d") {
  const g = new T.Group();
  const geo = blob(1, [], [0.62, 0.5, 1.55], 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.06) p.setY(i, 0.06 + Math.abs(p.getZ(i)) ** 3 * 0.06); // dek datar, haluan naik
  geo.computeVertexNormals();
  M(g, geo, flat(color), [0, 0.28, 0]);
  noCast(M(g, blob(1, [], [0.5, 0.02, 1.3], 6), flat("#5a3a24"), [0, 0.37, 0]));
  for (const z of [-0.55, 0.35]) M(g, box(1.05, 0.07, 0.26, 0.03), flat(PLANK), [0, 0.42, z]);
  M(g, cylinder(0.025, 0.025, 1.9, 8), flat(PLANK), [0.1, 0.5, 0.1], [1.35, 0.35, 0]);
  return bake(g);
}
export function telescope(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  for (let i = 0; i < 3; i++) M(g, cylinder(0.03, 0.035, 1.45, 8), flat(WOOD), [Math.sin(i * 2.09) * 0.25, 0.68, Math.cos(i * 2.09) * 0.25], [Math.cos(i * 2.09) * -0.36, 0, Math.sin(i * 2.09) * 0.36]);
  const t = G(g, [0, 1.42, 0], [PI / 2 - 0.12, 0, 0]);
  M(t, cylinder(0.13, 0.11, 0.6, 18), metal("#d9a441", 0.35), [0, 0.28, 0]);
  M(t, cylinder(0.09, 0.08, 0.5, 18), metal("#b8862f", 0.35), [0, -0.22, 0]);
}
export function bottle(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0.1, z], [PI / 2 - 0.25, 0, 0.7]);
  M(g, lathe([[0, -0.24], [0.11, -0.22], [0.11, 0.08], [0.045, 0.18], [0.045, 0.3], [0, 0.3]], { seg: 16, n: 18 }), flat("#4f9a7a", 0.2));
  M(g, cylinder(0.045, 0.04, 0.08, 10), flat("#c98f56"), [0, 0.33, 0]);
}
/** Rak jala dan ikan kering. */
export function netRack(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  for (const s of [-1, 1]) post(g, s * 1.2, 0, 1.9);
  M(g, cylinder(0.04, 0.04, 2.5, 8), flat(WOOD), [0, 1.75, 0], [0, 0, PI / 2]);
  for (let i = 0; i < 5; i++) {
    const fx = -0.9 + i * 0.45;
    M(g, blob(0.16, [], [0.45, 1.5, 0.9], 4), flat(i % 2 ? "#8fb3bd" : "#e0927a"), [fx, 1.42, 0]);
    M(g, blob(0.09, [], [0.35, 0.8, 1.3], 3), flat(i % 2 ? "#6f97a3" : "#c9745c"), [fx, 1.15, 0]);
  }
}
/** Tangga peti untuk dipanjat. `steps` = jumlah tumpukan. */
export function crateStairs(parent: T.Object3D, spots: [x: number, z: number, n: number][]) {
  for (const [x, z, n] of spots) for (let i = 0; i < n; i++) crate(parent, x, z, 1, i * 0.98, 0.12 * Math.sin(x * 3 + i * 2));
}
/** Kandang persegi dengan celah masuk di sisi barat. */
export function corral(parent: T.Object3D, x0: number, z0: number, x1: number, z1: number, gate: number, color = "#b98a5c") {
  const mid = (z0 + z1) / 2;
  fence(parent, [x0, z0], [x1, z0], color);
  fence(parent, [x0, z1], [x1, z1], color);
  fence(parent, [x1, z0], [x1, z1], color);
  fence(parent, [x0, z0], [x0, mid - gate / 2], color);
  fence(parent, [x0, mid + gate / 2], [x0, z1], color);
}
export const tinCan = () => {
  const g = new T.Group();
  M(g, cylinder(0.12, 0.12, 0.28, 16), metal("#c9ccd2", 0.4), [0, 0.14, 0]);
  M(g, cylinder(0.124, 0.124, 0.16, 16), flat("#d8402f"), [0, 0.14, 0]);
  return bake(g);
};

// ---------------------------------------------------------------- dipakai juga oleh cutscene
export function ship() {
  const g = new T.Group();
  const s = new T.Shape();
  s.moveTo(-1.5, -4);
  s.lineTo(1.5, -4);
  s.quadraticCurveTo(1.9, 0.5, 0, 4.6);
  s.quadraticCurveTo(-1.9, 0.5, -1.5, -4);
  const hull = (h: number) => extrude(s, h, 0.12).rotateX(PI / 2);
  M(g, hull(1.2), flat("#7d3b2a"), [0, 0.95, 0]);
  M(g, hull(0.14), flat("#fff0d0"), [0, 1.12, 0], [0, 0, 0], [1.04, 1, 1.03]);
  M(g, box(2.1, 1.4, 2.2, 0.15), flat("#f2d9a0"), [0, 1.85, 1.6]);
  M(g, box(2.5, 0.16, 2.6, 0.07), flat("#1f8a7d"), [0, 2.62, 1.6]);
  for (const x of [-0.55, 0.55]) noCast(M(g, new T.CircleGeometry(0.24, 20), glow("#ffd98a"), [x, 1.95, 0.49], [0, PI, 0]));
  M(g, lathe([[0, 0], [0.34, 0], [0.3, 1.3], [0.36, 1.35], [0.34, 1.5], [0, 1.4]], { seg: 20 }), flat("#b8452f"), [0, 2.7, 1.9]);
  M(g, cylinder(0.07, 0.1, 4.6, 10), flat("#7a4a2b"), [0, 3.2, -1.4]);
  M(g, tube([V(0, 5.3, -1.4), V(0.2, 3.4, -2.9), V(0, 1.2, -4)], 0.02, false, 12, 5), flat("#e8dcc0"));
  for (let i = 0; i < 3; i++) noCast(M(g, blob(0.4 + i * 0.17, [], [1, 0.85, 1], 4), flat("#f5f0e6", 1), [0.25 * i, 4.6 + i * 0.75, 2.0 + i * 0.5]));
  banner(g,[0,5.46,-1.4],.2,.76);
  g.rotation.order = "YXZ";
  return bake(g);
}

export function tumbleweed() {
  const g = new T.Group();
  const r = random(7);
  for (let i = 0; i < 12; i++) {
    const pts = Array.from({ length: 5 }, () => V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.36 + r() * 0.08));
    M(g, tube(pts, 0.02, true, 26, 5), flat(i % 2 ? "#b08a4a" : "#c9a45c", 1));
  }
  const out = new T.Group();
  const inner = bake(g);
  inner.position.y = 0.42;
  out.add(inner);
  out.userData.roll = inner;
  return out;
}

/** Surat suara hangus: kertas bertepi gosong dengan tinta ungu yang menyala. */
export function ballot() {
  const g = new T.Group();
  const s = new T.Shape();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * 2 * PI;
    const r = 1 + Math.sin(i * 5.3) * 0.05 + Math.sin(i * 2.1) * 0.05;
    // kotak membulat dengan tepi bergerigi
    const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4 * 0.27 * r;
    const y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.4 * 0.35 * r;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  M(g, extrude(s, 0.02, 0.01), flat("#2a1a12", 1));
  M(g, extrude(s, 0.02, 0.01), flat("#f3e2bd", 0.9), [0, 0, 0.014], [0, 0, 0], [0.88, 0.9, 1]);
  M(g, extrude(s, 0.02, 0.01), flat("#f3e2bd", 0.9), [0, 0, -0.014], [0, 0, 0], [0.8, 0.82, 1]);
  const ink = glow("#8f5bff");
  for (let i = 0; i < 4; i++) noCast(M(g, box(0.3 - (i % 2) * 0.09, 0.035, 0.012, 0.005), ink, [-(i % 2) * 0.04, 0.19 - i * 0.1, 0.055]));
  noCast(M(g, torus(0.06, 0.014, 8, 20), ink, [0.1, -0.2, 0.055]));
  return bake(g);
}
