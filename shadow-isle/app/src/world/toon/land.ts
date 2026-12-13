// Permukaan tanah satu peta: datar di kota, berbukit di alam sekitarnya, dengan danau, sungai, dan jalan setapak.
// Gambar dan pijakan kaki memakai grid yang sama, jadi kaki selalu tepat menempel di tanah.
import * as T from "three";
import { ease, G, joint, M, noCast } from "./geo";
import type { Bounds } from "./props";

export type XZ = [x: number, z: number];
type Spec = {
  /** area kota yang datar */
  core: Bounds;
  /** batas jelajah; di luarnya tanah naik jadi pegunungan */
  walk: Bounds;
  hill: number;
  /** puncak yang bisa didaki: [x, z, jari-jari, tinggi] */
  peaks: [number, number, number, number][];
  /** danau dan mata air: [x, z, jari-jari] */
  lakes?: [number, number, number][];
  /** sungai: titik-titik dan lebarnya */
  river?: { pts: XZ[]; width: number };
  trails: XZ[][];
  colors: { base: string; alt: string; trail: string; high: string; shore?: string };
  /** bentuk khusus (pantai): menerima tinggi biasa, mengembalikan tinggi akhir */
  shape?: (x: number, z: number, h: number) => number;
};
export type Land = {
  spec: Spec;
  /** tinggi tanah */
  at: (x: number, z: number) => number;
  /** benar kalau titik itu di danau atau sungai */
  wet: (x: number, z: number) => boolean;
  /** jarak ke tepi air terdekat, dan ke jalan setapak terdekat */
  toWater: (x: number, z: number) => number;
  toTrail: (x: number, z: number) => number;
  build: (parent: T.Object3D) => void;
};

const HALF = 136;
const SEG = 152;
const STEP = (HALF * 2) / SEG;
const TILES = 4;

const outside = ([x0, x1, z0, z1]: Bounds, x: number, z: number, pad = 0) =>
  Math.hypot(Math.max(0, x0 - pad - x, x - x1 - pad), Math.max(0, z0 - pad - z, z - z1 - pad));
/** Jarak titik ke garis patah. */
export function toLine(pts: XZ[], x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = [pts[i][0] - ax, pts[i][1] - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t));
  }
  return best;
}

export function land(spec: Spec): Land {
  const { core, walk, hill, peaks, lakes = [], river, trails } = spec;
  const toWater = (x: number, z: number) =>
    Math.min(river ? toLine(river.pts, x, z) - river.width / 2 : Infinity, ...lakes.map(([a, b, r]) => Math.hypot(x - a, z - b) - r));
  const toTrail = (x: number, z: number) => Math.min(...trails.map((t) => toLine(t, x, z)));
  const raw = (x: number, z: number) => {
    const d = outside(core, x, z, 2);
    const wave = 0.65 + 0.35 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.13 + 0.6);
    let h = ease(0, 18, d) * hill * wave + ease(18, 60, d) * hill * 2.2 * wave;
    for (const [a, b, r, top] of peaks) h += ease(0, 12, d) * top * Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / (r * r)));
    const rim = outside(walk, x, z);
    h += ease(2, 34, rim) * (13 + 7 * Math.sin(x * 0.09 + z * 0.05) + 4 * Math.sin(z * 0.17 - x * 0.12));
    h *= ease(1.5, 13, toWater(x, z)); // lembah di sekitar air
    return spec.shape ? spec.shape(x, z, h) : h;
  };

  let grid: Float32Array | undefined;
  const heights = () => {
    if (grid) return grid;
    grid = new Float32Array((SEG + 1) ** 2);
    for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) grid[j * (SEG + 1) + i] = raw(i * STEP - HALF, j * STEP - HALF);
    return grid;
  };
  const at = (x: number, z: number) => {
    const g = heights();
    const u = Math.max(0, Math.min(SEG - 0.001, (x + HALF) / STEP));
    const v = Math.max(0, Math.min(SEG - 0.001, (z + HALF) / STEP));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [fu, fv] = [u - i, v - j];
    const k = j * (SEG + 1) + i;
    const [a, b, c, d] = [g[k], g[k + SEG + 1], g[k + SEG + 2], g[k + 1]];
    return fu + fv <= 1 ? a + (d - a) * fu + (b - a) * fv : c + (b - c) * (1 - fu) + (d - c) * (1 - fv);
  };

  const build = (parent: T.Object3D) => {
    const n = SEG + 1;
    const g = heights();
    const pos = new Float32Array(n * n * 3);
    const col = new Float32Array(n * n * 3);
    const [base, alt, trail, high, shore] = [spec.colors.base, spec.colors.alt, spec.colors.trail, spec.colors.high, spec.colors.shore ?? spec.colors.trail].map((c) => new T.Color(c));
    const c = new T.Color();
    const index: number[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        const [x, z, y] = [i * STEP - HALF, j * STEP - HALF, g[k]];
        pos.set([x, y, z], k * 3);
        c.copy(base).lerp(alt, 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27));
        c.lerp(high, ease(5, 13, y) * 0.75);
        const out = ease(0, 5, outside(core, x, z));
        c.lerp(trail, out * (1 - ease(0.9, 2.7, toTrail(x, z))) * 0.9);
        c.lerp(shore, out * (1 - ease(0.6, 3.2, toWater(x, z))));
        c.toArray(col, k * 3);
        if (i < SEG && j < SEG) index.push(k, k + n, k + 1, k + n, k + n + 1, k + 1);
      }
    const whole = new T.BufferGeometry();
    whole.setAttribute("position", new T.BufferAttribute(pos, 3));
    whole.setAttribute("color", new T.BufferAttribute(col, 3));
    whole.setIndex(index);
    whole.computeVertexNormals();
    // dipecah per petak supaya yang di belakang kamera tidak digambar
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    const side = SEG / TILES;
    for (let tj = 0; tj < TILES; tj++)
      for (let ti = 0; ti < TILES; ti++) {
        const part: number[] = [];
        for (let j = tj * side; j < (tj + 1) * side; j++) part.push(...index.slice((j * SEG + ti * side) * 6, (j * SEG + (ti + 1) * side) * 6));
        const t = new T.BufferGeometry();
        for (const name of ["position", "color", "normal"]) t.setAttribute(name, whole.attributes[name]);
        t.setIndex(part);
        const w = side * STEP;
        t.boundingSphere = new T.Sphere(new T.Vector3((ti + 0.5) * w - HALF, 8, (tj + 0.5) * w - HALF), w * 0.75 + 12);
        noCast(joint(M(parent, t, mat)));
      }
  };
  return { spec, at, wet: (x, z) => toWater(x, z) < -0.05, toWater, toTrail, build };
}

/** Grup yang berdiri di atas tanah, untuk benda di lereng. `sink` menanam kakinya sedikit. */
export const onLand = (parent: T.Object3D, l: Land, x: number, z: number, rot = 0, sink = 0.05) => G(parent, [x, l.at(x, z) - sink, z], [0, rot, 0]);
