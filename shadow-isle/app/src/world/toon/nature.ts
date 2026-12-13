// Alam liar di luar kota: pohon, batu, air terjun, dan peninggalan. Semua fungsi menambahkan mesh ke `parent` di titik asalnya.
import * as T from "three";
import { G, M, V, blob, box, capsule, cylinder, flat, glow, joint, lathe, noCast, random, torus, tube, type P3 } from "./geo";

const PI = Math.PI;
const WOOD = "#7a4a2b";
/** Rata dan ramping seperti daun. */
const leafShape = (w: number, h: number, l: number) => new T.IcosahedronGeometry(1, 1).scale(w, h, l);

export function pine(g: T.Object3D, s = 1, color = "#3f8552") {
  const t = G(g);
  t.scale.setScalar(s);
  M(t, cylinder(0.16, 0.26, 1.2, 8), flat(WOOD), [0, 0.6, 0]);
  for (const [y, r, h] of [[0.9, 1.35, 1.9], [2.0, 1.08, 1.7], [3.0, 0.76, 1.6]]) M(t, lathe([[0, 0], [r, -0.12], [r * 0.9, 0.12], [r * 0.4, h * 0.55], [0, h]], { seg: 14, n: 8 }), flat(color, 0.9), [0, y, 0]);
}
export function palm(g: T.Object3D, s = 1, lean = 0.5) {
  const t = G(g);
  t.scale.setScalar(s);
  const top = V(lean, 4.1, 0);
  M(t, tube([V(0, -0.1, 0), V(lean * 0.1, 1.4, 0), V(lean * 0.45, 2.9, 0), top], 0.17, false, 12, 8), flat("#a9794a"));
  for (let i = 0; i < 4; i++) M(t, torus(0.185, 0.03, 5, 10), flat("#8a5f38"), [lean * (0.06 + i * 0.12), 0.8 + i * 0.8, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const leaf = G(t, [top.x, top.y, 0], [0, (i / 8) * 2 * PI, 0]);
    M(leaf, leafShape(0.3, 0.06, 0.85), flat(i % 2 ? "#5fa548" : "#4f9440"), [0, 0.16, 0.75], [0.08, 0, 0]);
    M(leaf, leafShape(0.24, 0.05, 0.7), flat(i % 2 ? "#6db552" : "#5aa04c"), [0, -0.14, 1.85], [0.72, 0, 0]);
  }
  for (let i = 0; i < 3; i++) M(t, blob(0.15, [], [1, 1.1, 1], 4), flat("#7a4a2b"), [top.x + Math.sin(i * 2.1) * 0.2, top.y - 0.14, Math.cos(i * 2.1) * 0.2]);
}
export function bush(g: T.Object3D, s = 1, color = "#5aa04c", berry?: string) {
  const t = G(g);
  t.scale.setScalar(s);
  for (const [x, y, z, r] of [[0, 0.38, 0, 0.55], [0.45, 0.28, 0.1, 0.4], [-0.42, 0.3, 0.05, 0.42], [0.05, 0.26, 0.42, 0.36]]) M(t, blob(r, [], [1, 0.85, 1], 5), flat(color, 0.9), [x, y, z]);
  if (berry) for (let i = 0; i < 7; i++) M(t, blob(0.07, [], [1, 1, 1], 2), flat(berry), [Math.sin(i * 2.4) * 0.5, 0.5 + (i % 3) * 0.12, Math.cos(i * 2.4) * 0.42]);
}
export function mushroom(g: T.Object3D, s = 1, color = "#d8402f") {
  const t = G(g);
  t.scale.setScalar(s);
  M(t, lathe([[0, 0], [0.16, 0], [0.11, 0.3], [0.12, 0.5], [0, 0.52]], { seg: 12, n: 8 }), flat("#fff3dc"));
  M(t, lathe([[0, 0.4], [0.4, 0.42], [0.42, 0.5], [0.3, 0.72], [0, 0.82]], { seg: 16, n: 10 }), flat(color, 0.5));
  for (let i = 0; i < 6; i++) M(t, blob(0.055, [], [1, 0.5, 1], 2), flat("#fff9ec"), [Math.sin(i * 1.05) * 0.26, 0.7, Math.cos(i * 1.05) * 0.26]);
}
export function stump(g: T.Object3D) {
  M(g, lathe([[0, 0], [0.55, 0], [0.42, 0.14], [0.38, 0.48], [0, 0.48]], { seg: 14, n: 8, curve: false }), flat(WOOD));
  noCast(M(g, cylinder(0.36, 0.36, 0.03, 14), flat("#e0b27a"), [0, 0.49, 0]));
}
/** Tanaman pakis: daun melengkung keluar. */
export function fern(g: T.Object3D, s = 1) {
  for (let i = 0; i < 6; i++) {
    const l = G(g, [0, 0, 0], [0, i * 1.05, 0]);
    l.scale.setScalar(s);
    M(l, leafShape(0.14, 0.04, 0.48), flat(i % 2 ? "#4f9440" : "#68b054"), [0, 0.28, 0.4], [-0.45, 0, 0]);
  }
}
/** Bunga yang tersebar banyak (instanced), menempel di tanah. */
export function blooms(parent: T.Object3D, spots: [number, number][], color: string, ground: (x: number, z: number) => number, tall = 1) {
  const stem = cylinder(0.018, 0.022, 0.4, 4).translate(0, 0.2, 0);
  const head = tall > 1.2 ? new T.IcosahedronGeometry(0.1, 0).scale(1, 2.2, 1).translate(0, 0.5, 0) : new T.IcosahedronGeometry(0.11, 1).scale(1, 0.55, 1).translate(0, 0.42, 0);
  const o = new T.Object3D();
  for (const [geo, c] of [[stem, "#5a9a4a"], [head, color]] as const) {
    const im = new T.InstancedMesh(geo, flat(c, 0.9), spots.length);
    spots.forEach(([x, z], i) => {
      o.position.set(x, ground(x, z) - 0.02, z);
      o.rotation.set(Math.sin(i * 3.1) * 0.15, i * 2.4, Math.cos(i * 1.7) * 0.15);
      o.scale.setScalar((0.75 + ((i * 7) % 6) * 0.09) * (tall > 1.2 ? 1.25 : 1));
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.receiveShadow = true;
    im.computeBoundingSphere();
    parent.add(im);
  }
}

/** Lengkungan batu alam raksasa yang bisa dilewati di bawahnya. */
export function arch(g: T.Object3D, R = 5.4) {
  const wobble = (geo: T.BufferGeometry) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + 0.06 * Math.sin(x * 1.1 + y * 1.7) + 0.05 * Math.sin(z * 2.1 + y);
      p.setXYZ(i, x * k, y, z * (1.25 - 0.06 * y));
    }
    geo.computeVertexNormals();
    return geo;
  };
  M(g, wobble(new T.TorusGeometry(R, 1.5, 9, 22, PI).scale(1, 1.12, 1)), flat("#dc9768", 1), [0, -0.1, 0]);
  for (const s of [-1, 1]) {
    M(g, lathe([[0, 0], [2.3, 0], [1.9, 0.7], [1.65, 1.8], [0, 2.2]], { seg: 16, n: 8 }), flat("#cf8858", 1), [s * R, -0.2, 0]);
    M(g, lathe([[1.3, -0.2], [1.82, -0.14], [1.86, 0.1], [1.3, 0.2]], { seg: 16, n: 6 }), flat("#ecb283", 1), [s * R * 0.985, 2.3, 0], [0, 0, 0], [1, 1, 1.12]);
  }
}
const crystalMats = new Map<string, T.Material>();
export function crystal(g: T.Object3D, p: P3, s: number, color: string, r: P3 = [0, 0, 0]) {
  let m = crystalMats.get(color);
  if (!m) crystalMats.set(color, (m = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.42, roughness: 0.18, flatShading: true })));
  M(g, cylinder(0.42, 0.5, 1.5, 6).translate(0, 0.75, 0), m, p, r, s);
  M(g, new T.ConeGeometry(0.42, 0.75, 6).translate(0, 1.875, 0), m, p, r, s);
}
/** Kerangka dinosaurus yang setengah terkubur. */
export function bones(g: T.Object3D) {
  const bone = flat("#f3ead3", 0.8);
  M(g, tube([V(-5.6, 0.1, 0.8), V(-3.4, 1.0, 0.2), V(-1, 2.1, 0), V(1.4, 2.2, 0), V(3, 2.9, 0.1), V(4.1, 3.5, 0.3)], 0.2, false, 26, 7), bone);
  for (let i = 0; i < 7; i++) {
    const [x, y, r] = [-2.2 + i * 0.66, 1.75 + Math.sin((i / 6) * PI) * 0.35, 0.95 + Math.sin((i / 6) * PI) * 0.5];
    for (const s of [-1, 1]) M(g, tube([V(0, 0, 0), V(0, -r * 0.1, s * r * 0.8), V(0, -r * 0.8, s * r * 0.95), V(0.1, -r * 1.35, s * r * 0.45)], 0.085, false, 10, 6), bone, [x, y, 0]);
  }
  const head = G(g, [4.5, 3.6, 0.35], [0, 0.2, -0.35]);
  M(head, blob(0.62, [[V(1, -0.1, 0), 0.5, 3]], [1.15, 0.8, 0.8], 7), bone);
  for (const s of [-1, 1]) noCast(M(head, blob(0.17, [], [1, 1, 0.6], 4), flat("#4a3a30", 1), [0.12, 0.12, s * 0.42]));
  M(head, box(1.1, 0.14, 0.5, 0.06), bone, [0.45, -0.52, 0], [0, 0, -0.22]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) M(head, new T.ConeGeometry(0.05, 0.16, 5), bone, [0.35 + i * 0.14, -0.33, s * 0.2], [PI, 0, 0]);
  for (const [x, s] of [[-1.6, -1], [1.5, 1]]) M(g, tube([V(x, 1.4, s * 0.4), V(x + 0.5, 0.8, s * 1.1), V(x + 0.1, 0, s * 1.3)], 0.15, false, 10, 6), bone);
}
/** Bangkai kapal layar tua, miring di pasir. */
export function wreck(g: T.Object3D) {
  const t = G(g, [0, -0.5, 0], [0.12, 0, 0.3]);
  const wood = flat("#7a4a2b");
  M(t, box(11, 0.4, 0.5, 0.1), wood, [0, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const [x, r] = [-4.8 + i * 1.2, 1.5 + Math.sin(((i + 0.8) / 9.5) * PI) * 1.1];
    M(t, torus(r, 0.12, 6, 16, PI), flat("#8a5632"), [x, r, 0], [PI, PI / 2, 0]);
  }
  const plank = (y: number, z: number, x: number, w: number, tilt: number) => {
    M(t, box(w, 0.42, 0.1, 0.03), flat(y % 2 > 1 ? "#a06a3f" : "#8a5632"), [x, y, z], [tilt, 0, 0]);
  };
  for (const [y, z, tilt] of [[0.55, 1.5, -0.95], [0.95, 1.95, -0.7], [1.4, 2.25, -0.4]]) plank(y, z, -0.6, 8.6, tilt);
  for (const [y, z, tilt] of [[0.55, -1.5, 0.95], [0.95, -1.95, 0.7]]) plank(y, z, 0.8, 7.2, tilt);
  for (let i = 0; i < 5; i++) M(t, box(0.6, 0.1, 3.6, 0.04), flat(i % 2 ? "#bb8148" : "#c98f56"), [-3.6 + i * 0.66, 1.75, 0]);
  M(t, cylinder(0.14, 0.2, 7.4, 10), wood, [0.4, 4.2, 0]);
  M(t, cylinder(0.09, 0.09, 4.6, 8), wood, [0.4, 6.0, 0], [PI / 2, 0, 0]);
  const sail = new T.PlaneGeometry(4.2, 2.8, 12, 6);
  const p = sail.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    p.setZ(i, 0.5 * Math.cos((x / 4.2) * PI));
    if (y < -1.3) p.setY(i, y + Math.abs(Math.sin(x * 3.1)) * 1.1); // tepi robek
  }
  sail.computeVertexNormals();
  M(t, sail, new T.MeshStandardMaterial({ color: "#efe3c6", roughness: 1, side: T.DoubleSide }), [0.5, 4.55, 0], [0, PI / 2, 0]);
}
export function sandcastle(g: T.Object3D) {
  const sand = flat("#e3bf82", 1);
  M(g, cylinder(0.95, 1.15, 0.35, 18), sand, [0, 0.16, 0]);
  for (const [x, z, h] of [[0, 0, 1.1], [0.62, 0.3, 0.7], [-0.6, 0.35, 0.75], [0.1, -0.62, 0.65]]) {
    M(g, cylinder(0.2, 0.25, h, 12), sand, [x, 0.3 + h / 2, z]);
    M(g, new T.ConeGeometry(0.26, 0.34, 12), flat("#d8ae6c", 1), [x, 0.46 + h, z]);
  }
  M(g, cylinder(0.012, 0.012, 0.4, 5), flat("#fff3dc"), [0, 1.85, 0]);
  noCast(M(g, box(0.26, 0.16, 0.02, 0.005), flat("#d8402f"), [0.14, 1.97, 0]));
}
export function hammock(g: T.Object3D) {
  const net = new T.PlaneGeometry(1, 2.6, 4, 12).rotateX(-PI / 2);
  const p = net.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 - 0.75 * (p.getZ(i) / 1.3) ** 4), 0.75 * (p.getZ(i) / 1.3) ** 2 + 0.2 * Math.abs(p.getX(i)), p.getZ(i));
  net.computeVertexNormals();
  M(g, net, new T.MeshStandardMaterial({ color: "#e0603f", roughness: 1, side: T.DoubleSide }), [0, 0.7, 0]);
  for (const s of [-1, 1]) M(g, tube([V(0, 1.45, s * 1.28), V(0, 1.75, s * 1.95)], 0.025, false, 4, 5), flat("#e8d7a8"));
}
/** Papan ayunan bergantung tali, `drop` = panjang talinya. Titik asal di dahannya. */
export function swingSeat(drop: number) {
  const g = new T.Group();
  for (const s of [-1, 1]) M(g, cylinder(0.02, 0.02, drop, 5), flat("#e8d7a8"), [s * 0.34, -drop / 2, 0]);
  M(g, box(0.9, 0.08, 0.36, 0.03), flat("#c98f56"), [0, -drop, 0]);
  return g;
}
/** Tebing air terjun: dinding batu setengah lingkaran di belakang kolam, `w` lebar dan `h` tinggi jatuhnya air. */
export function fallCliff(g: T.Object3D, w: number, h: number, rock: string, band: string) {
  const r = random(7);
  // [sisi, mundur, jari-jari, tinggi, ujung]: satu di belakang tirai air, sisanya mengapit selebar tirai
  const R = w * 0.9 + 0.4;
  for (const [x, z, q, H, tip] of [[0, -R * 0.96, R, h + 0.15, 0.9], [-w * 0.5 - R * 0.74, -0.4, R * 0.84, h + 1.3, 0.62], [w * 0.5 + R * 0.78, -0.7, R * 0.88, h + 2.1, 0.62], [-w * 0.5 - R * 1.75, 0.9, R * 0.7, h * 0.62, 0.62], [w * 0.5 + R * 1.85, 1, R * 0.74, h * 0.7, 0.62]]) {
    M(g, lathe([[0, -2], [q * 1.08, -2], [q * 1.02, 0.2], [q * 0.94, H * 0.5], [q * 0.92, H * 0.86], [q * tip, H], [0, H]], { seg: 18, n: 14 }), flat(rock, 1), [x, 0, z], [0, r() * 6, 0]);
    if (x) M(g, lathe([[q * 0.8, -0.35], [q * 0.99, -0.25], [q * 1.02, 0], [q * 0.99, 0.25], [q * 0.8, 0.35]], { seg: 18, n: 8 }), flat(band, 1), [x, H * 0.55, z]);
  }
  for (let i = 0; i < 7; i++) M(g, blob(0.45 + r() * 0.4, [], [1.2, 0.8, 1], 4), flat("#b9b8ae"), [(i - 3) * w * 0.42, 0.05, 1.5 + r() * 0.5]);
}
/** Tirai air yang mengalir. `flow()` menggeser riaknya. */
export function fallSheet(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#7fd0e6";
  x.fillRect(0, 0, 128, 128);
  const r = random(11);
  for (let i = 0; i < 46; i++) {
    x.fillStyle = ["#ffffff", "#bdeaf5", "#5fbcd6"][i % 3];
    x.globalAlpha = 0.35 + r() * 0.5;
    const [px, py, l] = [r() * 128, r() * 128, 22 + r() * 60];
    for (const o of [0, -128]) x.fillRect(px, py + o, 2 + r() * 5, l);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(w / 2.5, h / 4);
  const geo = new T.PlaneGeometry(w, h + 0.6, 8, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i) / (h + 0.6); // 0 di atas, 1 di bawah
    p.setZ(i, Math.sqrt(down) * 1.3 + 0.16 * Math.cos((p.getX(i) / w) * 5));
    if (down < 0.01) p.setZ(i, -3.2); // di atas tebing, air mengalir datar dulu sebelum jatuh
  }
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 0.4, emissive: "#9fdcec", emissiveIntensity: 0.18 }));
  m.position.y = h / 2;
  const g = new T.Group();
  g.add(m);
  g.userData.flow = (t: number) => void (map.offset.y = t * 0.9);
  return g;
}
export function whale() {
  const g = new T.Group();
  const [blue, light] = [flat("#4a6f92", 0.5), flat("#e6eef2", 0.6)];
  M(g, blob(1, [[V(0, 0, 1), 0.12, 2]], [1.5, 1.25, 3.4], 9), blue);
  M(g, blob(1, [], [1.32, 0.95, 2.9], 8), light, [0, -0.42, 0.35]);
  for (const s of [-1, 1]) {
    M(g, leafShape(1.2, 0.14, 0.5), blue, [s * 1.9, -0.5, 0.9], [0, s * 0.5, -s * 0.45]);
    M(g, leafShape(0.95, 0.12, 0.5), blue, [s * 0.75, 0.3, -4.0], [0.3, s * 0.55, 0]);
    M(g, blob(0.1, [], [1, 1, 1], 4), flat("#17110f", 0.3), [s * 1.28, 0.1, 1.9]);
  }
  M(g, blob(0.5, [], [0.8, 0.7, 1.9], 5), blue, [0, 0.16, -3.2], [0.18, 0, 0]);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) M(g, tube([V(x, -0.85, 2.9), V(x * 1.2, -1.32, 1.4), V(x * 1.2, -1.36, 0.2)], 0.04, false, 8, 5), flat("#a9bccb"));
  return g;
}
/** Pulau kecil di cakrawala. */
export function islet(g: T.Object3D, r: number) {
  M(g, blob(r, [], [1.3, 0.28, 1], 6), flat("#ecd3a0", 1), [0, -0.3, 0]);
  M(g, blob(r * 0.8, [], [1.2, 0.5, 0.9], 6), flat("#6fa85a", 1), [0, 0, 0]);
  for (let i = 0; i < 4; i++) palm(G(g, [Math.sin(i * 2.2) * r * 0.6, r * 0.28, Math.cos(i * 2.2) * r * 0.4], [0, i * 2, 0]), r * 0.2, 0.5);
}
/** Kunang-kunang atau serbuk cahaya yang melayang. */
export function sparks(n: number, r: number, color: string) {
  const g = new T.Group();
  const geo = new T.IcosahedronGeometry(0.05, 1);
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(geo, glow(color));
    m.position.set(Math.sin(i * 2.4) * r * Math.sqrt((i + 1) / n), 0.8 + ((i * 7) % 10) * 0.2, Math.cos(i * 2.4) * r * Math.sqrt((i + 1) / n));
    g.add(joint(m));
  }
  return g;
}
/** Menara batu kecil buatan pengelana. */
export function cairn(g: T.Object3D) {
  for (const [y, r] of [[0.16, 0.42], [0.46, 0.33], [0.7, 0.25], [0.9, 0.17], [1.05, 0.1]]) M(g, blob(r, [], [1.15, 0.55, 1], 4), flat(y > 0.5 ? "#b9b8ae" : "#a39a8c"), [Math.sin(y * 9) * 0.05, y, 0]);
}
/** Kuda-kuda lukisan. */
export function easel(g: T.Object3D) {
  for (const [x, z, r] of [[-0.35, 0, 0.12], [0.35, 0, -0.12], [0, -0.4, 0]]) M(g, capsule(0.03, 1.6, 3, 6), flat("#a06a3f"), [x * 0.8, 0.8, z], [z ? 0.25 : -0.06, 0, r]);
  M(g, box(1.1, 0.8, 0.05, 0.02), flat("#fff9ec"), [0, 1.2, 0.06], [-0.08, 0, 0]);
  noCast(M(g, box(1.0, 0.3, 0.01, 0.004), flat("#7cc3dc"), [0, 1.42, 0.085], [-0.08, 0, 0]));
  noCast(M(g, box(1.0, 0.36, 0.01, 0.004), flat("#dc9768"), [0, 1.02, 0.115], [-0.08, 0, 0]));
  noCast(M(g, torus(0.2, 0.07, 6, 14, PI), flat("#b5543a"), [0, 1.14, 0.12], [-0.08, 0, 0]));
}
