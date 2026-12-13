// Bangunan, tanaman, batu, dan properti gaya kartun bulat. Semua fungsi menambahkan mesh ke `parent`.
import * as T from "three";
import { stone } from "./stone";
import { joint } from "./geo";
import { breeze, pane, lamp } from "./breeze";
import { G, M, V, blob, canvasTex, ease, extrude, flat, frame, glow, lathe, metal, noCast, planks, random, rrect, star, tube, type P3, box, capsule, cylinder, sphere, torus } from "./geo";

const PI = Math.PI;
const WOOD = "#7a4a2b";
const WOOD_DARK = "#54321d";

// ---------------------------------------------------------------- medan & langit
/** Kotak di peta: [x kiri, x kanan, z belakang, z depan]. Permukaan tanahnya ada di land.ts. */
export type Bounds = [minX: number, maxX: number, minZ: number, maxZ: number];

/** Kubah langit bergradasi. Tidak terkena kabut. */
export function skyDome(top: string, bottom: string) {
  const g = sphere(120, 24, 16);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const a = new T.Color(bottom);
  const b = new T.Color(top);
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(a).lerp(b, ease(0.02, 0.62, p.getY(i) / 120));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
}

const cloudMat = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#fff1e0", emissiveIntensity: 0.35, fog: false });
export function cloud(parent: T.Object3D, p: P3, s: number, seed: number) {
  const g = G(parent, p);
  g.scale.setScalar(s);
  const r = random(seed);
  for (let i = 0; i < 6; i++) {
    const m = noCast(M(g, blob(1, [], [1.25, 0.8, 1], 4), cloudMat, [(i - 2.5) * 0.95, r() * 0.35 + (i % 5 ? 0.3 : 0), (r() - 0.5) * 0.8], [0, 0, 0], 0.65 + r() * 0.5 + (i > 1 && i < 4 ? 0.35 : 0)));
    m.receiveShadow = false;
  }
}

/** Jalan tanah dengan tepi bergelombang. */
export function path(parent: T.Object3D, pts: [number, number][], width: number, color: string, y = 0.014) {
  const c = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)));
  const n = Math.round(c.getLength() * 6);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const q = c.getPoint(i / n);
    const t = c.getTangent(i / n);
    const w = width / 2 + Math.sin(i * 0.17) * 0.16 + Math.sin(i * 0.41 + 1) * 0.07;
    const e = Math.min(1, Math.min(i, n - i) / (width * 3)); // ujung membulat
    const end = Math.sqrt(1 - (1 - e) ** 2);
    pos.push(q.x - t.z * w * end, y, q.z + t.x * w * end, q.x + t.z * w * end, y, q.z - t.x * w * end);
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]));
    g.computeVertexNormals();
  }
  noCast(M(parent, g, flat(color, 1)));
}

// ---------------------------------------------------------------- tanaman & batu
export function cactus(parent: T.Object3D, x: number, z: number, s = 1, flower = true) {
  const c = G(parent, [x, 0, z], [0, x * 0.7, 0]);
  c.scale.setScalar(s);
  const m = flat("#5aa564", 0.7);
  M(c, capsule(0.27, 1.5, 6, 18), m, [0, 0.95, 0]);
  for (const q of [-1, 1]) {
    const y = 0.8 + q * 0.16;
    M(c, tube([V(q * 0.1, y, 0), V(q * 0.5, y, 0), V(q * 0.62, y + 0.14, 0), V(q * 0.62, y + 0.55, 0)], 0.14, false, 18, 10), m);
    M(c, blob(0.14, [], [1, 1, 1], 4), m, [q * 0.62, y + 0.55, 0]);
  }
  if (flower) for (const [fx, fy] of [[0, 1.98], [0.62, 1.66]]) M(c, blob(0.12, [], [1.2, 0.7, 1.2], 4), flat("#ff7fa0"), [fx, fy, 0]);
}
export function rock(parent: T.Object3D, x: number, z: number, s = 1, c = "#c99a70", sc: P3 = [1.25, 0.85, 1]) {
  const seed = x * 31 + z * 17 + s;
  M(parent, stone(seed), flat(c), [x, 0, z], [0, seed, 0], [sc[0] * s * .62, sc[1] * s * .77, sc[2] * s * .62]);
}
export function tree(parent: T.Object3D, x: number, z: number, { s = 1, leaf = "#63a84f", willow = false } = {}) {
  const t = G(parent, [x, 0, z], [0, x, 0]);
  t.scale.setScalar(s);
  M(t, lathe([[0, 0], [0.42, 0], [0.26, 0.25], [0.2, 1.2], [0.24, 2.2], [0, 2.3]], { seg: 14, n: 12 }), flat(WOOD));
  for (const side of [-1, 1]) {
    M(t, tube([V(0, 1.32, 0), V(side * .29, 1.78, .06), V(side * .8, 2.25, .12)], .115, false, 5, 7), flat(WOOD));
  }
  const m = breeze(leaf);
  const puffs = willow ? [[0, 3.1, 0, 1.25], [0.85, 2.8, 0.2, 0.85], [-0.8, 2.85, -0.2, 0.9], [0.1, 2.8, 0.85, 0.85], [0, 2.8, -0.85, 0.8]] : [[0, 3.2, 0, 1.15], [0.75, 2.7, 0.25, 0.8], [-0.75, 2.75, 0.1, 0.85], [0.1, 2.6, 0.75, 0.75], [0, 2.7, -0.7, 0.8]];
  for (const [a, b, c, q] of puffs) {
    const lobes: [T.Vector3, number, number][] = [[V(.7, .6, .4).normalize(), .19, 9], [V(-.8, .1, .6).normalize(), .18, 7]];
    M(t, blob(q, lobes, [1, .86, 1], 6), m, [a, b, c], [0, a * 3 + c, 0]);
  }
  if (willow)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI;
      const r = 1.35 + (i % 3) * 0.12;
      const L = 1.15 + (i % 4) * 0.22;
      M(t, capsule(0.13, L, 4, 10), flat(i % 2 ? leaf : "#93c766", 0.9), [Math.cos(a) * r, 2.7 - L / 2, Math.sin(a) * r], [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]);
    }
}
/** Rumpun rumput (instanced) tersebar acak, menghindari area `skip`. */
export function grass(parent: T.Object3D, n: number, [x0, x1, z0, z1]: Bounds, color: string, skip: (x: number, z: number) => boolean, seed = 5, ground: (x: number, z: number) => number = () => 0) {
  const r = random(seed);
  const blade = lathe([[0.07, 0], [0.06, 0.14], [0.02, 0.32], [0, 0.36]], { seg: 3, n: 2, curve: false });
  const im = new T.InstancedMesh(blade, breeze(color, true), n * 3);
  const o = new T.Object3D();
  let i = 0;
  for (let t = 0; t < n * 6 && i < n * 3; t++) {
    const x = x0 + r() * (x1 - x0);
    const z = z0 + r() * (z1 - z0);
    if (skip(x, z)) continue;
    for (let k = 0; k < 3; k++) {
      o.position.set(x + (k - 1) * 0.09, ground(x, z) - 0.02, z + (r() - 0.5) * 0.1);
      o.rotation.set((r() - 0.5) * 0.5, r() * 6, (k - 1) * -0.35);
      o.scale.setScalar(0.7 + r() * 0.6);
      o.updateMatrix();
      im.setMatrixAt(i++, o.matrix);
    }
  }
  im.count = i;
  im.receiveShadow = true;
  im.computeBoundingSphere();
  parent.add(im);
}
export function flower(parent: T.Object3D, x: number, z: number, c: string) {
  const g = G(parent, [x, 0, z], [0, x * 3, 0]);
  M(g, tube([V(0, 0, 0), V(0.02, 0.16, 0), V(0, 0.3, 0.02)], 0.018, false, 6, 5), flat("#5a9a4a"));
  for (let i = 0; i < 5; i++) M(g, blob(0.06, [], [1, 0.5, 1], 2), flat(c), [Math.cos(i * 1.257) * 0.075, 0.32, Math.sin(i * 1.257) * 0.075]);
  M(g, blob(0.045, [], [1, 0.8, 1], 2), flat("#f2c14e"), [0, 0.34, 0]);
}
/** Punggung tebing dengan tonjolan batu yang tingginya berbeda. */
export function butte(parent: T.Object3D, x: number, z: number, r: number, h: number, c: string, band: string, far = false) {
  const seed = x * .7 + z;
  const g = G(parent, [x, -.14, z], [0, seed, 0]);
  const rnd = random(1 + Math.abs(Math.round(seed * 173)));
  const count = far ? 4 : 3;
  for (let i = 0; i <= count; i++) {
    const a = i * 2 * PI / count + rnd() * .5;
    const d = i ? r * .63 : 0;
    const size = i ? .27 + rnd() * .19 : 1;
    const rise = i ? .22 + rnd() * .58 : 1;
    const face = M(g, stone(seed + i, true), flat(i && i % 3 === 0 ? band : c, 1),
      [d * Math.sin(a), 0, d * Math.cos(a)], [0, a, 0], [r * size, h * rise, r * size * .92]);
    if (far) noCast(face);
  }
}

// ---------------------------------------------------------------- bangunan
const flagMat = new T.MeshStandardMaterial({ color: "#d8402f", roughness: 0.9, side: T.DoubleSide });
const signTex = (text: string, ink: string, bg: string) => {
  const c = canvasTex(1024, 192, (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, 1024, 192);
    x.fillStyle = ink;
    x.textAlign = "center";
    x.textBaseline = "middle";
    let px = 128;
    do x.font = `700 ${px}px Georgia, "Times New Roman", serif`;
    while (x.measureText(text).width > 940 && (px -= 6) > 30);
    x.fillText(text, 512, 102);
  });
  return new T.MeshStandardMaterial({ map: c, roughness: 0.8 });
};
/** Papan nama dengan bingkai, menghadap +z. */
export function signBoard(parent: T.Object3D, text: string, w: number, p: P3, { ink = "#5a2718", bg = "#fff3d6", edge = WOOD_DARK } = {}) {
  const h = w * 0.1875;
  const g = G(parent, p);
  M(g, extrude(rrect(w + 0.16, h + 0.16, 0.12), 0.06, 0.025), flat(edge), [0, 0, -0.04]);
  noCast(M(g, new T.PlaneGeometry(w - 0.04, h - 0.02), signTex(text, ink, bg), [0, 0, 0.052]));
}
function windowAt(parent: T.Object3D, p: P3, w: number, h: number, trim: string, flowers?: string) {
  const g = G(parent, p);
  noCast(M(g, new T.ShapeGeometry(rrect(w, h, 0.1)), pane, [0, 0, 0.015]));
  M(g, frame(w, h, 0.1, 0.07, 0.05), flat(trim));
  noCast(M(g, box(0.045, h, 0.05, 0.02), flat(trim), [0, 0, 0.035]));
  noCast(M(g, box(w, 0.045, 0.05, 0.02), flat(trim), [0, 0, 0.035]));
  if (!flowers) return;
  M(g, box(w + 0.2, 0.18, 0.24, 0.06), flat(WOOD), [0, -h / 2 - 0.14, 0.12]);
  for (let i = 0; i < 5; i++) M(g, blob(0.09, [], [1, 1, 1], 3), flat(i % 2 ? flowers : "#6db05a"), [(i - 2) * w * 0.24, -h / 2 - 0.03, 0.14]);
}
function door(parent: T.Object3D, x: number, z: number, color: string, kind: "single" | "double" | "swing") {
  const g = G(parent, [x, 0, z]);
  const w = kind === "single" ? 1.15 : 1.7;
  const H = 2.45;
  M(g, frame(w, H, 0.22, 0.1, 0.08), flat("#fff0d0"), [0, H / 2, 0]);
  noCast(M(g, new T.ShapeGeometry(rrect(w, H, 0.22)), flat("#2a1710"), [0, H / 2, 0.012]));
  if (kind === "single") {
    M(g, extrude(rrect(w - 0.08, H - 0.08, 0.18), 0.05, 0.02), flat(color), [0, H / 2, 0.02]);
    for (const y of [0.62, 1.5]) M(g, extrude(rrect(w - 0.5, 0.6, 0.1), 0.02, 0.015), flat(color, 0.6), [0, y, 0.085]);
    M(g, blob(0.06, [], [1, 1, 1], 4), metal("#f2c14e"), [w / 2 - 0.2, 1.05, 0.14]);
    return;
  }
  for (const s of [-1, 1]) {
    const swing = kind === "swing";
    const h = swing ? 1.05 : H - 0.1;
    const leaf = G(g, [s * (w / 4 + 0.01), swing ? 1.12 : H / 2, 0.03], [0, s * (swing ? 0.22 : 0), 0]);
    M(leaf, extrude(rrect(w / 2 - 0.06, h, 0.14), 0.05, 0.02), flat(color));
    if (swing) for (let i = 0; i < 5; i++) noCast(M(leaf, box(w / 2 - 0.26, 0.07, 0.05, 0.02), flat("#fff0d0"), [0, -0.34 + i * 0.17, 0.08]));
    else M(leaf, blob(0.055, [], [1, 1, 1], 4), metal("#f2c14e"), [-s * 0.26, -0.02, 0.1]);
  }
  if (kind === "swing") noCast(M(g, new T.ShapeGeometry(rrect(w - 0.1, H - 0.1, 0.2)), glow("#e08a3c"), [0, H / 2, 0.014]));
}

export type BuildingOpts = {
  x: number; z: number; w: number; d: number; h: number; rot?: number;
  wall: string; trim: string; door: string; name: string;
  top: "bell" | "arch" | "step" | "gable";
  entry?: "single" | "double" | "swing";
  awning?: [string, string];
  flowers?: string;
  extra?: "star" | "clock" | "lantern";
  facadeSign?: (parent: T.Object3D, name: string, front: number) => void;
};
/** Bangunan western: badan + fasad melengkung + teras. Pintu menghadap +z sebelum diputar `rot`. */
export function building(parent: T.Object3D, o: BuildingOpts) {
  const { w, d, h } = o;
  const g = G(parent, [o.x, 0, o.z], [0, o.rot ?? 0, 0]);
  const f = d / 2;
  const H = h + 1.25;
  M(g, box(w - 0.3, h, d - 0.3, 0.18), flat(o.wall), [0, h / 2, -0.1]);
  M(g, box(w + 0.1, 0.22, d + 0.1, 0.1), flat(o.trim), [0, h + 0.02, -0.15]);
  // siluet fasad
  const s = new T.Shape();
  const x = w / 2;
  s.moveTo(-x, 0);
  s.lineTo(x, 0);
  s.lineTo(x, h + 0.1);
  if (o.top === "bell") {
    s.bezierCurveTo(x, h + 0.45, x * 0.72, h + 0.3, x * 0.62, h + 0.62);
    s.bezierCurveTo(x * 0.45, H + 0.2, -x * 0.45, H + 0.2, -x * 0.62, h + 0.62);
    s.bezierCurveTo(-x * 0.72, h + 0.3, -x, h + 0.45, -x, h + 0.1);
  } else if (o.top === "arch") {
    s.bezierCurveTo(x * 0.9, H + 0.35, -x * 0.9, H + 0.35, -x, h + 0.1);
  } else if (o.top === "step") {
    s.quadraticCurveTo(x, h + 0.4, x * 0.7, h + 0.4);
    s.quadraticCurveTo(x * 0.66, H, x * 0.5, H);
    s.lineTo(-x * 0.5, H);
    s.quadraticCurveTo(-x * 0.66, H, -x * 0.7, h + 0.4);
    s.quadraticCurveTo(-x, h + 0.4, -x, h + 0.1);
  } else {
    s.lineTo(x * 0.72, h + 1.35);
    s.quadraticCurveTo(0.2, H + 1.15, 0, H + 1.2);
    s.quadraticCurveTo(-0.2, H + 1.15, -x * 0.72, h + 1.35);
    s.lineTo(-x, h + 0.1);
  }
  s.closePath();
  M(g, extrude(s, 0.2, 0.05, 12), planks(o.wall), [0, 0, f - 0.25]);
  // lis atas mengikuti siluet
  const rim = s.getPoints(12).filter((p) => p.y > 0.05).map((p) => V(p.x, p.y, f - 0.04));
  M(g, tube(rim, 0.1, false, 64, 8), flat(o.trim));
  for (const q of [-1, 1]) M(g, box(0.22, h + 0.1, 0.2, 0.08), flat(o.trim), [q * (x - 0.04), h / 2, f - 0.06]);
  if (o.facadeSign) o.facadeSign(g, o.name, f);
  else signBoard(g, o.name, Math.min(w * 0.62, 3.6), [0, o.top === "gable" ? h + 0.62 : h + 0.5, f + 0.06]);
  if (o.top === "gable") {
    // atap lumbung dan jendela loteng
    const back = extrude(s, d - 0.5, 0.04, 8);
    M(g, back, flat(o.wall), [0, 0, -f + 0.1]);
    const roof = [[-x - 0.3, h - 0.05], [-x * 0.74, h + 1.46], [0, H + 1.36], [x * 0.74, h + 1.46], [x + 0.3, h - 0.05]];
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = roof[i];
      const [bx, by] = roof[i + 1];
      M(g, box(Math.hypot(bx - ax, by - ay) + 0.14, 0.2, d + 0.5, 0.09), flat("#6b4a3a"), [(ax + bx) / 2, (ay + by) / 2, 0], [0, 0, Math.atan2(by - ay, bx - ax)]);
    }
    M(g, torus(0.42, 0.08, 8, 28), flat(o.trim), [0, h + 1.55, f + 0.04]);
    noCast(M(g, new T.CircleGeometry(0.4, 24), glow("#ffd98a"), [0, h + 1.55, f + 0.02]));
  }
  // teras
  M(g, box(w + 0.1, 0.12, 1.9, 0.05), planks("#a06a3f"), [0, 0.0, f + 0.9]);
  if (o.top !== "gable") {
    const y = 3.08;
    if (o.awning) {
      const n = Math.round(w / 0.55);
      for (let i = 0; i < n; i++) {
        const sw = w / n;
        M(g, box(sw + 0.02, 0.09, 1.9, 0.04), flat(o.awning[i % 2]), [-w / 2 + sw * (i + 0.5), y, f + 0.88], [0.2, 0, 0]);
        M(g, cylinder(sw / 2, sw / 2, 0.07, 16), flat(o.awning[i % 2]), [-w / 2 + sw * (i + 0.5), y - 0.2, f + 1.82], [PI / 2, 0, 0]);
      }
    } else M(g, box(w + 0.15, 0.16, 2.0, 0.07), flat(o.trim), [0, y, f + 0.9], [0.1, 0, 0]);
    for (const q of [-1, 1]) {
      M(g, lathe([[0, 0], [0.15, 0], [0.15, 0.18], [0.08, 0.3], [0.09, 1.5], [0.08, 2.64], [0.15, 2.8], [0.15, 2.95], [0, 2.95]], { curve: false, seg: 14 }), flat(o.trim), [q * (w / 2 - 0.18), 0, f + 1.68]);
    }
  }
  door(g, 0, f, o.door, o.entry ?? "single");
  const wx = w / 2 - 1.12;
  for (const q of [-1, 1]) windowAt(g, [q * Math.max(wx, 1.55), 1.45, f], Math.min(1, w * 0.16), 1.05, "#fff0d0", o.flowers);
  if (o.extra === "star") M(g, star(0.34, 0.05), metal("#f2c14e", 0.35), [0, 3.02, f + 1.95]);
  if (o.extra === "clock") {
    const c = G(g, [0, h + 1.5, f + 0.02]);
    M(c, cylinder(0.62, 0.62, 0.22, 36), flat(o.trim), [0, 0, 0], [PI / 2, 0, 0]);
    noCast(M(c, new T.CircleGeometry(0.5, 32), flat("#fff6df"), [0, 0, 0.115]));
    noCast(M(c, box(0.06, 0.36, 0.03, 0.012), flat("#3a2318"), [0, 0.15, 0.13]));
    noCast(M(c, box(0.06, 0.28, 0.03, 0.012), flat("#b8351f"), [0.1, 0.07, 0.14], [0, 0, -0.95]));
    const pole = G(g, [0, h + 2.1, f - 0.1]);
    M(pole, cylinder(0.04, 0.05, 1.7, 10), flat("#fff0d0"), [0, 0.75, 0]);
    M(pole, blob(0.1, [], [1, 1, 1], 4), metal("#f2c14e"), [0, 1.62, 0]);
    const flag = new T.PlaneGeometry(1.15, 0.62, 12, 1).translate(0.6, 1.2, 0);
    const fp = flag.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 5) * 0.09);
    flag.computeVertexNormals();
    M(pole, flag, flagMat);
  }
  if (o.extra === "lantern")
    for (const q of [-1, 1]) lanternHead(g, [q * (w / 2 - 1.0), 2.6, f + 1.6], 0.8, "#ff8f7a");
}

// ---------------------------------------------------------------- properti kota
export function lanternHead(parent: T.Object3D, p: P3, s = 1, light = "#ffd36e") {
  const hook = joint(G(parent, [p[0],p[1]+.33*s,p[2]]));
  hook.name = "hanging-lamp";
  const g = G(hook, [0,-.33*s,0]);
  g.scale.setScalar(s);
  const l = noCast(M(g, lathe([[0, -0.2], [0.13, -0.19], [0.17, 0], [0.12, 0.17], [0, 0.18]], { seg: 14, n: 10 }), light === "#ffd36e" ? lamp : glow(light)));
  l.receiveShadow = false;
  for (const y of [-0.22, 0.2]) M(g, cylinder(0.13, 0.15, 0.07, 14), flat(WOOD_DARK), [0, y, 0]);
  M(g, torus(0.08, 0.018, 6, 14), flat(WOOD_DARK), [0, 0.29, 0]);
}
export function lampPost(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, lathe([[0, 0], [0.2, 0], [0.18, 0.12], [0.08, 0.25], [0.07, 2.6], [0, 2.65]], { seg: 12, n: 14 }), flat(WOOD_DARK));
  M(g, tube([V(0, 2.5, 0), V(0.22, 2.68, 0), V(0.5, 2.6, 0)], 0.045, false, 10, 8), flat(WOOD_DARK));
  lanternHead(g, [0.5, 2.25, 0]);
}
export function barrel(parent: T.Object3D, x: number, z: number, s = 1, tipped = false) {
  const g = G(parent, [x, tipped ? 0.34 * s : 0, z], tipped ? [PI / 2, 0, 0.5] : [0, x, 0]);
  g.scale.setScalar(s);
  M(g, lathe([[0, 0], [0.31, 0], [0.4, 0.45], [0.31, 0.9], [0, 0.9]], { seg: 20, n: 16 }), flat("#a5683a"));
  for (const y of [0.16, 0.74]) M(g, torus(0.365, 0.03, 6, 24), flat("#6e6e74", 0.5), [0, y, 0], [PI / 2, 0, 0]);
}
export function crate(parent: T.Object3D, x: number, z: number, s = 0.8, y = 0, rot = 0.2) {
  const g = G(parent, [x, y, z], [0, rot, 0]);
  g.scale.setScalar(s);
  M(g, box(0.94, 0.94, 0.94, 0.08), flat("#c98f56"), [0, 0.5, 0]);
  for (const a of [0, 1, 2, 3]) {
    const q = G(g, [0, 0.5, 0], [0, (a * PI) / 2, 0]);
    for (const [bx, by, bw, bh] of [[0, 0.42, 1.02, 0.16], [0, -0.42, 1.02, 0.16], [0.43, 0, 0.16, 0.9], [-0.43, 0, 0.16, 0.9]]) M(q, box(bw, bh, 0.08, 0.03), flat("#a06a3f"), [bx, by, 0.47]);
  }
}
export function signpost(parent: T.Object3D, x: number, z: number) {
  const g = G(parent, [x, 0, z]);
  M(g, lathe([[0, 0], [0.16, 0], [0.1, 0.2], [0.09, 2.05], [0.12, 2.15], [0, 2.25]], { seg: 12, n: 14 }), flat(WOOD));
  const arrow = new T.Shape();
  arrow.moveTo(-0.6, -0.17);
  arrow.lineTo(0.42, -0.17);
  arrow.quadraticCurveTo(0.6, -0.06, 0.7, 0);
  arrow.quadraticCurveTo(0.6, 0.06, 0.42, 0.17);
  arrow.lineTo(-0.6, 0.17);
  arrow.closePath();
  M(g, extrude(arrow, 0.06, 0.035), flat("#f2c14e"), [0.18, 1.78, 0.06], [0, 0.15, 0.05]);
  M(g, extrude(arrow, 0.06, 0.035), flat("#e0764a"), [-0.18, 1.3, 0.12], [0, PI - 0.2, 0.04]);
}
export function well(parent: T.Object3D) {
  const stone = ["#b9b2a6", "#a8a196", "#c9c2b4"];
  for (let ring = 0; ring < 3; ring++)
    for (let i = 0; i < 11; i++) {
      const a = ((i + (ring % 2) / 2) / 11) * 2 * PI;
      M(parent, box(0.48, 0.28, 0.3, 0.1), flat(stone[(i + ring) % 3]), [Math.sin(a) * 0.78, 0.14 + ring * 0.27, Math.cos(a) * 0.78], [0, a, 0]);
    }
  noCast(M(parent, new T.CircleGeometry(0.68, 24), flat("#2c6f88", 0.2), [0, 0.55, 0], [-PI / 2, 0, 0]));
  for (const s of [-1, 1]) {
    M(parent, box(0.14, 1.7, 0.14, 0.05), flat(WOOD), [s * 0.82, 1.5, 0]);
    M(parent, box(2.1, 0.1, 0.95, 0.05), flat("#b8452f"), [0, 2.5, s * 0.36], [s * 0.62, 0, 0]);
  }
  M(parent, cylinder(0.06, 0.06, 1.7, 10), flat(WOOD_DARK), [0, 2.0, 0], [0, 0, PI / 2]);
  M(parent, cylinder(0.012, 0.012, 0.75, 6), flat("#d9c08a"), [0.2, 1.62, 0]);
  M(parent, lathe([[0, 0], [0.14, 0], [0.19, 0.28], [0.17, 0.28], [0, 0.2]], { curve: false, seg: 16 }), flat("#a5683a"), [0.2, 1.02, 0]);
}
/** Untaian bendera segitiga untuk hari pemilu. */
export function bunting(parent: T.Object3D, a: P3, b: P3, sag = 0.8) {
  const c = new T.QuadraticBezierCurve3(V(...a), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2), V(...b));
  M(parent, new T.TubeGeometry(c, 24, 0.018, 5), flat("#fff0d0"));
  const s = new T.Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.17, 0);
  s.quadraticCurveTo(0.05, -0.22, 0, -0.4);
  s.quadraticCurveTo(-0.05, -0.22, -0.17, 0);
  const geo = extrude(s, 0.012, 0.01, 4);
  const n = Math.round(c.getLength() / 0.5);
  const ang = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) M(parent, geo, flat(["#d8402f", "#f2c14e", "#1f9a8c", "#fff3d6"][i % 4]), c.getPoint((i + 0.5) / n).toArray(), [0, ang, 0]);
}
export function bench(parent: T.Object3D, x: number, z: number, rot = 0) {
  const g = G(parent, [x, 0, z], [0, rot, 0]);
  M(g, box(1.5, 0.1, 0.45, 0.04), flat("#c98f56"), [0, 0.45, 0]);
  M(g, box(1.5, 0.32, 0.09, 0.04), flat("#c98f56"), [0, 0.82, -0.22], [-0.12, 0, 0]);
  for (const s of [-1, 1]) M(g, box(0.12, 0.45, 0.4, 0.04), flat(WOOD_DARK), [s * 0.6, 0.22, 0]);
}
export function hay(parent: T.Object3D, x: number, z: number, rot = 0, y = 0) {
  const g = G(parent, [x, y, z], [0, rot, 0]);
  M(g, cylinder(0.5, 0.5, 0.95, 24), flat("#e3b94e", 1), [0, 0.5, 0], [0, 0, PI / 2]);
  for (const s of [-1, 1]) {
    M(g, torus(0.5, 0.03, 6, 28), flat("#b5543a"), [s * 0.24, 0.5, 0], [0, PI / 2, 0]);
    for (const r of [0.16, 0.32]) M(g, torus(r, 0.025, 5, 20), flat("#c99a34", 1), [s * 0.475, 0.5, 0], [0, PI / 2, 0]);
  }
}
export function fence(parent: T.Object3D, a: [number, number], b: [number, number], color = "#fff3dc") {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(L / 1.1));
  const g = G(parent, [a[0], 0, a[1]], [0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]);
  for (let i = 0; i <= n; i++) M(g, lathe([[0, 0], [0.09, 0], [0.09, 0.85], [0.05, 0.98], [0, 1]], { seg: 10, n: 10 }), flat(color), [(i / n) * L, 0, 0]);
  for (const y of [0.4, 0.74]) M(g, box(L, 0.11, 0.07, 0.03), flat(color), [L / 2, y, 0.03]);
}

// ---------------------------------------------------------------- tambang & lembah
export function mineEntrance(parent: T.Object3D) {
  // Dua bahu tebing mengapit lorong. Sisakan ruang di tengah sampai dinding belakang.
  for (const [x, z, r, h] of [[-6.3, -14, 3.8, 7.6], [6, -14, 3.4, 6.4], [-1, -19, 4.6, 8.7],
    [-10, -13, 3.1, 4.4], [10.2, -13, 3.2, 4.9], [-14.6, -11.5, 2.7, 3.1], [15, -11.6, 2.7, 3.3]])
    butte(parent, x, z, r, h, "#ad6042", "#d58352");
  const g = G(parent, [0, 0, -10.9]);
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) =>
    M(g, stone(x + z * 11 + y, true), flat(c), [x, y, z], [0, x * 2, 0], [w, h, d]);
  slab(.15, 4.45, -2.7, 4.65, 3.2, 2.9, "#b86743");
  for (const s of [-1, 1]) {
    slab(s * 3.9, 0, -1.85, 1.93, s < 0 ? 5.9 : 5.2, 2.22, "#a35941");
    slab(s * 3.35, 3.86, -1.54, 1.52, 2.04, 1.62, "#ce8052");
    slab(s * 1.48, 4.42, -1.74, 2.16, 1.93, 1.45, "#bd704d");
    for (const [x, z, size] of [[4.3, .13, 1.55], [3.25, .5, 1.08], [5.8, .2, .84], [2.66, .61, .58], [7, .6, 1.32], [12, 1.25, 1.2]])
      rock(g, s * x, z, size, x < 4 ? "#815042" : "#98593f", [1.35, 1.22, 1.12]);
    for (const [x, y, z, size] of [[3.5, 1, .45, .62], [3.04, .82, .77, .39], [3.9, .95, .82, .31], [5.3, .42, .72, .26]])
      gem(g, [s * x, y, z], size, [.22, x, s * (x - 3.75)]);
  }
  // Dinding dan lantai makin gelap ke dalam. Rel berakhir sebelum petak gali.
  M(g, box(5, 4.5, .35), flat("#160f1c"), [0, 2, -4.6]);
  for (let i = 0; i < 3; i++) {
    const z = -i * 1.55;
    const wall = flat(["#583637", "#35232a", "#211822"][i]);
    M(g, box(5, .1, 1.6), wall, [0, .003, z - .76]);
    M(g, box(5.4, 1.28, 1.7), wall, [0, 4.13, z - .76]);
    for (const s of [-1, 1]) {
      M(g, box(.6, 4.1, 1.66), wall, [s * 2.42, 1.95, z - .76]);
      const wood = flat(["#814634", "#593125", "#331f21"][i]);
      M(g, box(.39, 3.6, .45), wood, [s * 2, 1.78, z], [0, 0, s * .046]);
      M(g, box(.29, 1.42, .38), wood, [s * 1.43, 2.96, z], [0, 0, s * .81]);
      if (!i) {
        for (const y of [.27, .53, 2.48, 3.66]) {
          const x = s * (2.08 - y * .046);
          M(g, box(.46, .15, .52, .018), flat("#45383a"), [x, y, .02]);
          M(g, cylinder(.05, .05, .055, 6), metal("#bea275"), [x, y, .3], [PI / 2, 0, 0]);
        }
        M(g, cylinder(.025, .025, .54, 7), flat(WOOD_DARK), [s * 1.49, 2.9, .32]);
        lanternHead(g, [s * 1.49, 2.31, .32], 1.26);
      }
    }
    M(g, box(4.96, .4, .47), flat(["#8b5032", "#492827", "#301d1f"][i]), [0, 3.66, z]);
  }
  for (let i = 0; i < 12; i++) M(g, box(1.75, .095, .21), flat(i < 6 ? "#392629" : "#72422b"), [0, .094, -4.3 + i * .64]);
  for (const s of [-1, 1]) {
    M(g, box(.095, .1, 7.64, .018), flat("#706467"), [s * .57, .175, -.62]);
    M(g, box(.16, .86, .21), flat(WOOD_DARK), [s * 1.3, 4, .29]);
  }
  signBoard(g, "OLD RUBY MINE", 3.65, [0, 4.28, .5], { ink: "#ffe4ab", bg: "#622334", edge: "#d09a54" });
}
export const gem = (parent: T.Object3D, p: P3, s: number, r: P3 = [0, 0, 0]) =>
  M(parent, new T.OctahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: "#e0244a", emissive: "#a3102e", emissiveIntensity: 0.55, roughness: 0.15, flatShading: true }), p, r, [s * 0.8, s, s * 0.8]);
export function railsAndCart(parent: T.Object3D, x: number, z0: number, z1: number, cartZ: number) {
  const L = z1 - z0;
  for (const s of [-1, 1]) M(parent, box(0.09, 0.12, L, 0.03), flat("#8a8f96", 0.45), [x + s * 0.45, 0.13, (z0 + z1) / 2]);
  for (let z = z0 + 0.3; z < z1; z += 0.72) M(parent, box(1.4, 0.1, 0.26, 0.04), flat(WOOD), [x, 0.05, z], [0, Math.sin(z * 7) * 0.05, 0]);
  const c = G(parent, [x, 0.2, cartZ]);
  const tub = new T.Shape();
  tub.moveTo(-0.5, 0.2);
  tub.lineTo(0.5, 0.2);
  tub.lineTo(0.72, 0.98);
  tub.lineTo(-0.72, 0.98);
  tub.closePath();
  M(c, extrude(tub, 1.35, 0.08), flat("#7d838c", 0.5), [0, 0, -0.68]);
  for (const s of [-1, 1]) M(c, box(1.62, 0.12, 0.12, 0.05), flat("#5b6068", 0.5), [0, 1.0, s * 0.76]);
  for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) M(c, cylinder(0.22, 0.22, 0.1, 18), flat("#3c4047", 0.5), [s * 0.47, 0.14, z], [0, 0, PI / 2]);
  M(c, blob(0.62, [], [1, 0.5, 1.05], 6), flat("#8a5a3c", 1), [0, 0.95, 0]);
  for (const [a, b, d, s] of [[0.1, 1.3, 0.2, 0.24], [-0.28, 1.24, -0.15, 0.2], [0.3, 1.2, -0.3, 0.18], [-0.15, 1.22, 0.45, 0.17]]) gem(c, [a, b, d], s, [a * 3, b, d * 2]);
}
export function pickaxe(parent: T.Object3D, p: P3, r: P3) {
  const g = G(parent, p, r);
  M(g, cylinder(0.035, 0.045, 1.1, 10), flat("#c98f56"), [0, 0.55, 0]);
  M(g, tube([V(-0.42, 0.92, 0), V(-0.2, 1.06, 0), V(0.2, 1.06, 0), V(0.42, 0.92, 0)], 0.05, false, 14, 8), flat("#9aa0a8", 0.4));
}
/** Titik-titik sungai yang mengalir sepanjang x di sekitar `z`. */
export const riverPts = (z: number): [number, number][] => [[-60, z + 5], [-30, z + 1.5], [-14, z - 0.2], [-5, z + 0.35], [4, z - 0.25], [14, z + 0.3], [30, z + 2], [60, z + 7]];
export function river(parent: T.Object3D, pts: [number, number][], width: number) {
  path(parent, pts, width + 1, "#e6d29a", 0.016);
  path(parent, pts, width, "#4fb0cf", 0.026);
  path(parent, pts, width * 0.42, "#86d0e2", 0.034);
}
export function bridge(parent: T.Object3D, x: number, z: number, len: number) {
  for (let i = 0; i < 9; i++) M(parent, box(1.7, 0.1, len / 9 - 0.04, 0.04), flat(i % 2 ? "#c98f56" : "#bb8148"), [x, 0.07, z - len / 2 + (len / 9) * (i + 0.5)]);
  for (const s of [-1, 1]) fence(parent, [x + s * 0.85, z - len / 2], [x + s * 0.85, z + len / 2], "#a06a3f");
}
export const tile = (w: number) => box(w, 0.18, w, 0.08).translate(0, 0.03, 0);
/** Gundukan tanah melingkar di tepi lubang galian. */
export function mound(w: number) {
  const g = torus(w * 0.39, 0.17, 10, 28);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    p.setY(i, Math.max(0, p.getY(i) * (1.1 + 0.4 * Math.sin(a * 5) + 0.25 * Math.sin(a * 3 + 1))));
  }
  g.computeVertexNormals();
  return g;
}
export function deck(parent: T.Object3D, w: number, d: number) {
  const n = Math.round(w / 0.5);
  for (let i = 0; i < n; i++) M(parent, box(w / n - 0.04, 0.1, d, 0.03), flat(["#c98f56", "#bb8148", "#d19a62"][i % 3]), [-w / 2 + (w / n) * (i + 0.5), 0.0, 0]);
}
export const post = (parent: T.Object3D, x: number, z: number, h: number) =>
  M(parent, lathe([[0, 0], [0.12, 0], [0.09, 0.2], [0.09, h - 0.1], [0.05, h], [0, h]], { seg: 10, n: 12 }), flat(WOOD), [x, 0, z]);
