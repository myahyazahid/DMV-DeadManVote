// Kerangka karakter kartun: badan, wajah, topi, rambut, aksesoris, dan gerakannya.
// Tokohnya sendiri didefinisikan di cast.ts.
import * as T from "three";
import {
  G, M, V, blob, canvasTex, dir, ease, extrude, glass, joint, lathe, metal, noCast, random, skinMat, soft, stick, tear, tube,
  type Blob, type Lathe, type P2, type P3, capsule, cylinder, rounded, sphere, torus } from "./geo";

const PI = Math.PI;

export type Face = { blink: number; brow: number; worry: number; mouth: number; look: [number, number] };
export type Rig = {
  hammer?: T.Group;
  hat?: T.Group;
  root: T.Group;
  body: T.Group;
  head: T.Group;
  /** pusat kepala, tempat menempel rambut dan topi */
  skull: T.Group;
  armL: T.Group;
  armR: T.Group;
  legL: T.Group;
  legR: T.Group;
  torso: Lathe;
  coat: T.Material;
  face: (f: Face) => void;
};

// ---------------------------------------------------------------- badan
export type BodyOpts = { coat: string; cuff: string; pants: string; boot: string; skin: string; girth?: number; skirt?: string };
const TORSO: P2[] = [[0, 0.33], [0.34, 0.3], [0.45, 0.29], [0.465, 0.34], [0.425, 0.55], [0.35, 0.77], [0.24, 0.94], [0.12, 1.02], [0, 1.03]];

export function human(o: BodyOpts): Rig {
  const root = new T.Group();
  const body = joint(G(root));
  const girth = o.girth ?? 1;
  const coat = soft(o.coat);
  const torso = lathe(TORSO.map(([r, y]): P2 => [r * (1 + (girth - 1) * ease(1.0, 0.6, y)), y]), { sz: 0.86, seg: 36, n: 30 });
  M(body, torso, coat);
  if (o.skirt) M(body, lathe([[0, 0.12], [0.5, 0.1], [0.56, 0.13], [0.5, 0.32], [0.36, 0.6], [0.3, 0.66]], { sz: 0.9, seg: 36 }), soft(o.skirt));
  const arms: T.Group[] = [];
  const legs: T.Group[] = [];
  for (const s of [-1, 1]) {
    const arm = joint(G(body, [s * (0.3 + (girth - 1) * 0.25), 0.86, 0]));
    M(arm, lathe([[0, 0.1], [0.1, 0.07], [0.125, -0.04], [0.125, -0.2], [0.15, -0.38], [0.14, -0.41], [0, -0.39]], { seg: 20, n: 18 }), coat);
    M(arm, torus(0.135, 0.034, 8, 24), soft(o.cuff), [0, -0.395, 0], [PI / 2, 0, 0]);
    M(arm, blob(0.125, [[V(0, -1, 0), 0.12, 3]], [0.95, 1.05, 0.85], 5), skinMat(o.skin), [0, -0.5, 0]);
    M(arm, blob(0.055, [], [0.9, 1.35, 0.9], 3), skinMat(o.skin), [-s * 0.085, -0.46, 0.06], [0.2, 0, -s * 0.7]);
    arms.push(arm);
    const leg = joint(G(root, [s * 0.17, 0.4, 0]));
    M(leg, capsule(0.125, 0.12, 5, 16), soft(o.pants), [0, -0.09, 0]);
    M(leg, lathe([[0, -0.14], [0.13, -0.14], [0.145, -0.17], [0.125, -0.26], [0.13, -0.36], [0, -0.38]], { seg: 20, n: 14 }), soft(o.boot, 0.42));
    M(leg, blob(0.17, [[V(0, 0, 1), 0.18, 3], [V(0, -1, 0), -0.25, 3]], [0.9, 0.68, 1.15], 6), soft(o.boot, 0.42), [0, -0.295, 0.07]);
    legs.push(leg);
  }
  const head = joint(G(body, [0, 0.98, 0]));
  return {
    root, body, head, skull: G(head, [0, 0.5, 0]), armR: arms[0], armL: arms[1], legR: legs[0], legL: legs[1], torso, coat, face: () => {},
  };
}
const onTorso = (r: Rig, y: number, a: number, off = 0) => {
  const q = r.torso.at(y, a);
  return q.p.addScaledVector(q.n, off);
};

// ---------------------------------------------------------------- wajah
function eyeTex(iris: string, dark: string) {
  return canvasTex(1024, 512, (c) => {
    const x = 256, y = 256, R = 82;
    const dot = (px: number, py: number, r: number, col: string | CanvasGradient) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(px, py, r, 0, 7);
      c.fill();
    };
    c.fillStyle = "#fffdf8";
    c.fillRect(0, 0, 1024, 512);
    const g = c.createRadialGradient(x, y + 22, 8, x, y, R);
    g.addColorStop(0, iris);
    g.addColorStop(0.72, iris);
    g.addColorStop(1, dark);
    dot(x, y, R, g);
    c.globalAlpha = 0.28;
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * PI;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42);
      c.lineTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70);
      c.stroke();
    }
    c.globalAlpha = 1;
    dot(x, y, 43, "#140d0b");
    dot(x - 29, y - 31, 17, "#fff");
    c.globalAlpha = 0.75;
    dot(x + 28, y + 32, 8, "#fff");
  });
}
let blushMat: T.MeshBasicMaterial | undefined;
const blush = () =>
  (blushMat ??= new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: canvasTex(64, 64, (c) => {
      const q = c.createRadialGradient(32, 32, 2, 32, 32, 32);
      q.addColorStop(0, "rgba(255,90,80,.55)");
      q.addColorStop(1, "rgba(255,90,80,0)");
      c.fillStyle = q;
      c.fillRect(0, 0, 64, 64);
    }),
  }));

export type HeadOpts = { skin: string; nose: string; iris: string; irisDark: string; brow: string; lash?: number; noseSize?: number; lips?: string };
export function addHead(rig: Rig, o: HeadOpts): Blob {
  const H = rig.skull;
  const ms = skinMat(o.skin);
  const g = blob(0.58, [
    [dir(0.66, -0.4), 0.15, 7], [dir(-0.66, -0.4), 0.15, 7], [dir(0, -0.8), 0.05, 9],
    [dir(0.36, 0.05), -0.06, 16], [dir(-0.36, 0.05), -0.06, 16],
  ], [1.05, 0.96, 0.97], 14);
  M(H, g, ms);
  const eyeMat = new T.MeshPhysicalMaterial({ map: eyeTex(o.iris, o.irisDark), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  const eyes: { ball: T.Object3D; lid: T.Object3D }[] = [];
  const brows: { b: T.Object3D; s: number }[] = [];
  for (const s of [-1, 1]) {
    const e = G(H, [s * 0.21, 0.03, 0.43], [0, s * 0.2, 0]);
    e.scale.set(1.12, 1.36, 0.76);
    const ball = joint(G(e));
    noCast(M(ball, sphere(0.168, 28, 20), eyeMat));
    const lid = joint(G(e));
    noCast(M(lid, sphere(0.177, 28, 12, 0, 2 * PI, 0, PI / 2), ms));
    const pts: T.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = -1.35 + (2.7 * i) / 12;
      pts.push(V(Math.sin(a) * 0.179, 0, Math.cos(a) * 0.179));
    }
    noCast(M(lid, tube(pts, o.lash ?? 0.0105, false, 20, 6), soft("#2a1a14")));
    eyes.push({ ball, lid });
    const b = joint(G(H, [s * 0.215, 0.33, 0.475], [0, s * 0.35, 0]));
    noCast(M(b, tube([V(-s * 0.075, -0.004, 0), V(0, 0.024, 0.008), V(s * 0.08, -0.012, -0.012)], 0.02, false, 12, 6), soft(o.brow, 0.5)));
    brows.push({ b, s });
    M(H, blob(0.12, [[V(s, 0, 0.3).normalize(), -0.25, 5]], [0.6, 1, 0.8], 5), ms, [s * 0.6, -0.02, -0.02], [0, 0, -s * 0.15]);
    const bl = noCast(M(H, new T.CircleGeometry(0.11, 20), blush()));
    bl.receiveShadow = false;
    stick(bl, g.at(dir(s * 0.72, -0.34)), 0.012);
  }
  M(H, blob(0.058 * (o.noseSize ?? 1), [], [1.1, 0.92, 0.9], 5), skinMat(o.nose), [0, -0.125, 0.585]);
  // mulut: garis senyum (tertutup) + mulut terbuka
  const mp: T.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 4 - 1;
    const q = g.at(dir(u * 0.2, -0.5 + 0.085 * u * u));
    mp.push(q.p.addScaledVector(q.n, 0.004));
  }
  const smile = joint(G(H));
  noCast(M(smile, tube(mp, o.lips ? 0.018 : 0.0125, false, 20, 6), soft(o.lips ?? "#7c2f2a")));
  const open = joint(stick(G(H), g.at(dir(0, -0.5)), -0.012));
  noCast(M(open, blob(0.105, [], [1.05, 1, 0.28], 6), soft("#5a1620")));
  noCast(M(open, blob(0.07, [], [1, 0.6, 0.3], 5), soft("#e8717a"), [0, -0.045, 0.014]));
  noCast(M(open, rounded(0.11, 0.03, 0.03, 2, 0.012), soft("#fffdf5"), [0, 0.065, 0.022]));
  rig.face = ({ blink, brow, worry, mouth, look }) => {
    const l = blink * 1.24 + (1 - blink) * (-1.0 - brow * 0.2);
    for (const e of eyes) {
      e.lid.rotation.x = l;
      e.ball.rotation.set(-look[1] * 0.3, look[0] * 0.4, 0);
    }
    for (const { b, s } of brows) {
      b.position.y = 0.33 + brow * 0.05;
      b.rotation.z = -s * (0.12 + brow * 0.1 + worry * 0.4);
    }
    smile.visible = mouth < 0.12;
    open.visible = !smile.visible;
    open.scale.set(0.8 + mouth * 0.25, 0.25 + mouth, 1);
  };
  return g;
}

// ---------------------------------------------------------------- rambut
/** Rambut pendek menutup kepala; poni dan cambang opsional. */
export function hairCap(H: T.Object3D, color: string, { fringe = true, tilt = -0.78 } = {}) {
  const mh = soft(color, 0.5);
  M(H, sphere(0.6, 32, 16, 0, 2 * PI, 0, 1.72), mh, [0, 0.015, -0.02], [tilt, 0, 0], [1.04, 0.97, 0.97]);
  if (!fringe) return;
  const locks: number[][] = [[-0.12, 0.47, 0.4, -1.0, 0.4], [0, 0.47, 0.42, -0.62, 0.34], [0.08, 0.47, 0.42, 0.35, 0.3], [0.16, 0.47, 0.39, 0.95, 0.38], [0.5, 0.24, 0.22, 0.04, 0.36], [-0.5, 0.24, 0.22, -0.04, 0.36]];
  for (const [x, y, z, rz, s] of locks) M(H, tear, mh, [x, y, z], [PI - 0.3, 0, rz], [s * 1.3, s, s * 0.7]);
}
/** Rambut ikal mengembang. `burnt` mewarnai sebagian ikal (hangus). `bald` menyisakan samping dan belakang saja. */
export function hairCurls(H: T.Object3D, colors: string[], { burnt, bald = false, size = 1 }: { burnt?: string; bald?: boolean; size?: number } = {}) {
  if (!bald) M(H, sphere(0.6, 28, 16, 0, 2 * PI, 0, 1.65), soft(colors[0], 0.5), [0, 0.03, -0.04], [-0.7, 0, 0], [1.05, 1, 1]);
  const rnd = random(11);
  const im = new T.InstancedMesh(blob(1, [], [1, 1, 1], 3), soft("#ffffff", 0.55), 190);
  const o = new T.Object3D();
  const cols = colors.map((c) => new T.Color(c));
  let i = 0;
  for (let t = 0; t < 330 && i < 190; t++) {
    const y = 1 - (2 * (t + 0.5)) / 330;
    const a = t * 2.39996;
    const q = Math.sqrt(1 - y * y);
    const d = V(Math.cos(a) * q, y, Math.sin(a) * q);
    if (d.y < -0.42 || d.z > (bald ? 0.12 : 0.3 + d.y * 0.38) || (bald && d.y > 0.22)) continue;
    o.position.copy(d).multiplyScalar((bald ? 0.58 : 0.64) + rnd() * 0.12 * size).add(V(0, 0.05, -0.03));
    o.position.x *= 1.06;
    o.scale.setScalar((0.1 + rnd() * 0.055) * size);
    o.updateMatrix();
    im.setColorAt(i, burnt && d.y > 0.25 && rnd() < 0.13 ? new T.Color(burnt) : cols[i % cols.length]);
    im.setMatrixAt(i++, o.matrix);
  }
  im.count = i;
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  H.add(im);
}
export function bun(H: T.Object3D, color: string, p: P3, r = 0.26) {
  const m = soft(color, 0.5);
  M(H, blob(r, [], [1.1, 0.9, 1], 7), m, p);
  M(H, torus(r * 0.72, r * 0.2, 8, 24), m, [p[0], p[1] - r * 0.6, p[2]], [PI / 2, 0, 0]);
}
export function beard(H: T.Object3D, color: string, long = 0) {
  const m = soft(color, 0.7);
  M(H, blob(0.42, [[V(0, -1, 0.2).normalize(), 0.1 + long, 4]], [1.14, 0.8, 1], 8), m, [0, -0.47, 0.14]);
  for (const s of [-1, 1]) M(H, blob(0.17, [], [0.55, 1.5, 1], 5), m, [s * 0.53, -0.24, 0.16], [0, 0, s * 0.15]);
}
export function mustache(H: T.Object3D, color: string, { curl = 0.25, s = 0.32 } = {}) {
  for (const q of [-1, 1]) M(H, tear, soft(color, 0.6), [q * 0.015, -0.205, 0.585], [0.1, q * 0.5, -q * (PI / 2 + curl)], [s * 0.95, s, s * 0.7]);
}

// ---------------------------------------------------------------- topi
type HatOpts = { r?: number; h?: number; R?: number; curl?: number; pinch?: number; p?: P3; rot?: P3 };
/** Topi koboi; curl 0 dan pinch 0 jadi topi jerami. */
export function cowboyHat(H: T.Object3D, hat: string, band: string, { r = 0.53, h = 0.46, R = 1, curl = 0.34, pinch = 1, p = [0, 0.36, -0.06], rot = [-0.17, 0, 0.05] }: HatOpts = {}) {
  const g = G(H, p, rot);
  const bend = (geo: T.BufferGeometry, f: (x: number, y: number, z: number) => P3) => {
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(a.getX(i), a.getY(i), a.getZ(i)));
    geo.computeVertexNormals();
    return geo;
  };
  const brim = lathe([[r * 0.9, 0.05], [R * 0.7, 0.045], [R * 0.96, 0.04], [R, 0.018], [R * 0.96, 0], [R * 0.7, 0], [r * 0.9, 0]], { curve: false, seg: 56 });
  M(g, bend(brim, (x, y, z) => [x, y + curl * Math.pow(Math.abs(x) / R, 2.4) - 0.05 * Math.pow(Math.abs(z) / R, 2), z]), soft(hat));
  const crown = lathe([[r, 0], [r * 0.97, h * 0.3], [r * 0.88, h * 0.72], [r * 0.74, h * 0.97], [r * 0.4, h * 1.06], [0, h * 1.05]], { seg: 48, n: 24 });
  M(g, bend(crown, (x, y, z) => {
    const u = ease(h * 0.45, h, y) * pinch;
    return [x * (1 - 0.3 * u * ease(0, r * 0.7, z)), y - 0.15 * u * Math.exp(-Math.pow(x / 0.11, 2)), z];
  }), soft(hat));
  M(g, lathe([[r, 0.03], [r * 1.035, 0.05], [r * 1.02, 0.12], [r * 0.985, 0.135]], { seg: 40, n: 8 }), soft(band));
  return g;
}
/** Topi tinggi gubernur. */
export function topHat(H: T.Object3D, color: string, band: string) {
  const g = G(H, [0, 0.4, -0.05], [-0.12, 0, 0.06]);
  M(g, lathe([[0, 0], [0.7, 0], [0.74, 0.03], [0.7, 0.06], [0.47, 0.06], [0.42, 0.14], [0.42, 0.6], [0.47, 0.72], [0.42, 0.76], [0, 0.76]], { curve: false, seg: 40 }), soft(color, 0.4));
  M(g, lathe([[0.43, 0.08], [0.445, 0.1], [0.445, 0.2], [0.43, 0.22]], { curve: false }), soft(band));
}
/** Topi pet loper koran. */
export function flatCap(H: T.Object3D, color: string) {
  const g = G(H, [0, 0.36, -0.06], [-0.1, 0.15, 0.1]);
  M(g, blob(0.66, [[V(0, 0.2, 1).normalize(), 0.06, 3]], [1.03, 0.46, 1], 9), soft(color));
  M(g, lathe([[0, -0.01], [0.4, 0], [0.44, 0.025], [0.4, 0.05], [0, 0.06]], { seg: 28 }), soft(color), [0, -0.05, 0.42], [0.2, 0, 0], [1.05, 1, 0.8]);
  M(g, blob(0.06, [], [1, 0.6, 1], 4), soft(color), [0, 0.31, 0]);
}
/** Helm tambang dengan lampu. */
export function minerHelmet(H: T.Object3D, color: string) {
  const g = G(H, [0, 0.26, -0.04], [-0.12, 0, 0]);
  M(g, sphere(0.63, 32, 14, 0, 2 * PI, 0, PI / 2), soft(color, 0.35), [0, 0, 0], [0, 0, 0], [1.02, 0.86, 1.02]);
  M(g, lathe([[0.58, 0.03], [0.76, 0.01], [0.79, -0.015], [0.75, -0.04], [0.58, -0.03]], { seg: 40, n: 14 }), soft(color, 0.35));
  M(g, capsule(0.05, 0.75, 4, 12), soft(color, 0.35), [0, 0.5, 0], [PI / 2, 0, 0]);
  const l = G(g, [0, 0.27, 0.56], [-0.25, 0, 0]);
  M(l, cylinder(0.15, 0.12, 0.14, 24), metal("#8a8f96", 0.4), [0, 0, 0.03], [PI / 2, 0, 0]);
  noCast(M(l, blob(0.12, [], [1, 1, 0.35], 5), new T.MeshBasicMaterial({ color: "#fff0a8", toneMapped: false }), [0, 0, 0.1]));
}
/** Pelindung mata hijau khas juru tulis. */
export function clerkVisor(H: T.Object3D) {
  M(H, torus(0.585, 0.04, 8, 48), soft("#2c3b34"), [0, 0.24, -0.03], [PI / 2 - 0.12, 0, 0], [1, 0.97, 1.5]);
  const s = new T.Shape();
  s.absarc(0, 0, 0.6, 0.35, PI - 0.35, false);
  s.absellipse(0, 0.2, 0.62, 0.72, PI - 0.1, 0.1, true, 0);
  M(H, extrude(s, 0.015, 0.012, 24), new T.MeshPhysicalMaterial({ color: "#2fa866", transparent: true, opacity: 0.8, roughness: 0.15, clearcoat: 1 }), [0, 0.26, -0.02], [PI / 2 + 0.16, 0, 0]);
}

// ---------------------------------------------------------------- pakaian & aksesoris
export const buttons = (rig: Rig, color: string, ys: number[], a = 0.07) =>
  ys.forEach((y) => stick(M(rig.body, blob(0.032, [], [1, 1, 0.55], 3), metal(color)), rig.torso.at(y, a), 0.004));
export function collar(rig: Rig, color: string) {
  M(rig.body, torus(0.17, 0.07, 10, 28), soft(color), [0, 0.975, 0.01], [PI / 2, 0, 0], [1.1, 0.9, 1]);
}
export function scarf(rig: Rig, color: string) {
  M(rig.body, torus(0.2, 0.078, 10, 28), soft(color), [0, 0.965, 0.01], [PI / 2 + 0.08, 0, 0], [1.12, 0.9, 1]);
  const sh = new T.Shape();
  sh.moveTo(-0.17, 0.05);
  sh.quadraticCurveTo(0, 0.1, 0.17, 0.05);
  sh.quadraticCurveTo(0.1, -0.12, 0, -0.2);
  sh.quadraticCurveTo(-0.1, -0.12, -0.17, 0.05);
  M(rig.body, extrude(sh, 0.015, 0.025), soft(color), [0, 0.87, 0.245], [-0.42, 0, 0]);
}
export function bowtie(rig: Rig, color: string) {
  const g = stick(G(rig.body), rig.torso.at(0.9, 0), 0.04);
  for (const s of [-1, 1]) M(g, blob(0.085, [], [1.15, 0.85, 0.5], 5), soft(color), [s * 0.08, 0, 0]);
  M(g, blob(0.04, [], [1, 1, 0.9], 4), soft(color), [0, 0, 0.02]);
}
/** Pita diagonal dari bahu kanan ke pinggang kiri. */
export function sash(rig: Rig, color: string, r = 0.024, metalEnd?: string) {
  const pts: T.Vector3[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * PI;
    pts.push(onTorso(rig, 0.63 - 0.25 * Math.sin(a), a, r * 0.75));
  }
  M(rig.body, tube(pts, r, true, 64, 8), soft(color));
  if (metalEnd) stick(M(rig.body, blob(0.06, [], [1, 1, 0.4], 5), metal(metalEnd)), rig.torso.at(0.52, 0.45), r * 1.6);
}
export function satchel(rig: Rig) {
  sash(rig, "#8a4f2a");
  const b = G(rig.body, [0.3, 0.42, 0.36], [0.06, 0.62, 0.1]);
  const leather = soft("#8a4f2a");
  M(b, rounded(0.34, 0.27, 0.14, 3, 0.055), leather);
  M(b, rounded(0.36, 0.16, 0.165, 3, 0.055), leather, [0, 0.075, 0]);
  M(b, rounded(0.24, 0.2, 0.02, 2, 0.008), soft("#fff6df"), [-0.03, 0.12, -0.02], [0, 0, 0.12]);
  M(b, blob(0.03, [], [1, 1, 0.6], 3), metal("#e8b04a"), [0, 0.015, 0.085]);
}
/** Dua tali bahu di depan. */
export function suspenders(rig: Rig, color: string) {
  for (const s of [-1, 1]) {
    const p = [0.95, 0.85, 0.72, 0.58, 0.45, 0.34].map((y, i) => onTorso(rig, y, s * (0.62 - i * 0.045), 0.012));
    M(rig.body, tube(p, 0.026, false, 20, 6), soft(color));
  }
}
export function belt(rig: Rig, color: string, buckle: string) {
  const pts: T.Vector3[] = [];
  for (let i = 0; i < 28; i++) pts.push(onTorso(rig, 0.47, (i / 28) * 2 * PI, 0.005));
  M(rig.body, tube(pts, 0.035, true, 56, 8), soft(color));
  stick(M(rig.body, rounded(0.15, 0.11, 0.04, 2, 0.02), metal(buckle)), rig.torso.at(0.47, 0), 0.04);
}
export function labCoat(rig: Rig) {
  const line: T.Vector3[] = [];
  for (let i = 0; i <= 10; i++) line.push(onTorso(rig, 0.33 + i * 0.056, 0, 0.004));
  M(rig.body, tube(line, 0.011, false, 24, 6), soft("#cfc6b2"));
  for (const s of [-1, 1]) M(rig.body, tube([0.93, 0.85, 0.77, 0.7].map((y, i) => onTorso(rig, y, s * (0.5 - i * 0.13), 0.022)), 0.034, false, 16), rig.coat);
  for (const [y, a, r] of [[0.42, -0.55, 0.05], [0.36, -0.38, 0.028], [0.5, -0.68, 0.022], [0.62, 0.62, 0.03]])
    stick(M(rig.body, blob(r, [], [1, 1, 0.2], 4), soft("#5a2bb0", 0.25)), rig.torso.at(y, a), 0.001);
}
export function glasses(H: T.Object3D, color: string, { y = 0.03, z = 0.61, r = 0.205, dx = 0.225, only = 0 } = {}) {
  const g = G(H, [0, y, z]);
  const mat = metal(color);
  for (const s of [-1, 1]) {
    if (only && s !== only) continue;
    const q = G(g, [s * dx, 0, 0], [0, s * 0.16, 0]);
    M(q, torus(r, 0.026, 10, 36), mat);
    noCast(M(q, blob(r, [], [1, 1, 0.12], 6), glass("#dff4ff", 0.16)));
    if (!only) M(g, tube([V(s * (dx + r), 0.02, -0.02), V(s * 0.56, 0.03, -0.2), V(s * 0.62, 0.03, -0.55)], 0.016, false, 14, 6), mat);
  }
  if (only) M(g, tube([V(only * dx, -r, 0), V(only * 0.36, -0.36, -0.1), V(only * 0.3, -0.62, -0.25)], 0.01, false, 14, 6), mat);
  else M(g, tube([V(-0.045, 0.03, 0.01), V(0, 0.055, 0.03), V(0.045, 0.03, 0.01)], 0.02, false, 10, 6), mat);
}
/** Botol kecil Shadow Ink di tangan. */
export function vial(arm: T.Object3D) {
  const g = G(arm, [0, -0.56, 0.12], [0.2, 0, 0]);
  noCast(M(g, lathe([[0, 0], [0.085, 0], [0.1, 0.05], [0.075, 0.13], [0.035, 0.18], [0.035, 0.25]], { seg: 20 }), glass("#e9ddff", 0.35)));
  M(g, lathe([[0, 0.012], [0.072, 0.015], [0.085, 0.055], [0.062, 0.12], [0, 0.125]], { seg: 18 }), new T.MeshStandardMaterial({ color: "#6a2be0", emissive: "#7a35ff", emissiveIntensity: 1.5 }));
  M(g, cylinder(0.036, 0.03, 0.06, 12), soft("#b98450"), [0, 0.26, 0]);
}

/** Tetes keringat yang memercik dari kepala, tanda tokoh sedang gelisah. Kembalikan fungsi penggerak per frame. */
export function sweat(rig: Rig): (on: boolean, t: number) => void {
  const g = joint(G(rig.root, [0, 1.7, 0.15]));
  const drops = [[-1, 0, 1], [1, 0.12, 1], [-1, 0.5, 0.72], [1, 0.62, 0.72]].map(([s, delay, k]) => ({ m: noCast(M(g, tear, soft("#6cc6ee", 0.15))), s, delay, k }));
  return (on, t) => {
    g.visible = on;
    if (!on) return;
    for (const { m, s, delay, k } of drops) {
      const u = (t * 0.95 + delay) % 1;
      m.position.set(s * (0.6 + u * 0.42), 0.12 * k + u * 0.62 - u * u * 0.78, 0);
      m.rotation.z = -s * (0.85 + u * 1.5); // ujung runcing menunjuk ke arah asal
      m.scale.setScalar(0.38 * k * Math.sqrt(Math.max(0, Math.sin(Math.min(1, u + 0.06) * PI))));
    }
  };
}

// ---------------------------------------------------------------- gerakan
export type Mode = "idle" | "walk" | "run" | "wave" | "nervous" | "talk" | "dig" | "jump" | "work";
/** Satu ayunan cangkul: 0..1. Ujungnya mengenai tanah di DIG_HIT. */
export const digSwing = (t: number) => (t / 0.85) % 1;
export const DIG_HIT = 0.72;
export type Motion = {
  phase: number;
  offset: number;
  gesture?: "hat" | "brush" | "yawn" | "sit" | "kneel" | "inspect" | "happy" | "sad" | "listen" | "pet" | "piano";
};

/** Gerakkan rig ke pose `mode`. `headYaw` = arah menoleh (dipakai NPC untuk melihat pemain). */
export function animate(r: Rig, mode: Mode, t: number, dt: number, m: Motion, headYaw = 0) {
  const sin = Math.sin;
  t += m.offset;
  const ph = (t * 0.31 + m.offset) % 1;
  let blink = ph > 0.96 ? sin(((ph - 0.96) / 0.04) * PI) : 0;
  const aL = [0, 0.3 + sin(t * 2.2) * 0.02], aR = [0, -0.3 - sin(t * 2.2) * 0.02];
  let legs = 0, y = 0, tilt = 0, hx = 0, hz = sin(t * 1.1) * 0.025;
  let hy = headYaw || sin(t * 0.5) * 0.14, brow = 0, mouth = 0, worry = 0;
  let look: [number, number] = headYaw ? [0, 0] : [sin(t * 0.5) * 0.45, sin(t * 0.37) * 0.2];
  if (mode === "walk" || mode === "run") {
    const run = mode === "run";
    m.phase += dt * (run ? 13 : 8.5);
    const s = sin(m.phase), A = run ? 1.0 : 0.7;
    legs = s * A;
    aL[0] = -s * A * 1.1;
    aR[0] = s * A * 1.1;
    y = Math.abs(Math.cos(m.phase)) * (run ? 0.12 : 0.07);
    tilt = s * 0.045;
    hz = -tilt * 1.2;
    hx = run ? 0.08 : 0.03;
    hy = 0;
    look = [0, 0];
  } else if (mode === "dig") {
    const c = digSwing(t);
    const up = c < 0.55 ? ease(0, 0.55, c) : 1 - ease(0.55, DIG_HIT, c); // angkat pelan, hantam cepat
    aL[0] = aR[0] = -0.45 - up * 1.35;
    aL[1] = -0.3;
    aR[1] = 0.3;
    y = -0.05 + up * 0.08;
    hx = 0.2 - up * 0.25;
    hy = 0;
    brow = -0.3;
    look = [0, -0.3];
  } else if (mode === "jump") {
    aL[0] = aR[0] = -0.5;
    aL[1] = 1.15;
    aR[1] = -1.15;
    legs = 0.55;
    hx = -0.12;
    hy = 0;
    brow = 0.6;
    mouth = 0.45;
    look = [0, 0.2];
  } else if (mode === "work") {
    // memukul landasan: angkat pelan, hantam cepat
    const c = digSwing(t);
    const up = c < 0.55 ? ease(0, 0.55, c) : 1 - ease(0.55, DIG_HIT, c);
    aR[0] = -0.7 - up * 1.5;
    aL[0] = -0.5;
    y = up * 0.04;
    hx = 0.12;
    hy = 0;
    look = [0, -0.3];
  } else if (mode === "wave") {
    aR[0] = 0.55;
    aR[1] = -1.95 - sin(t * 8) * 0.28;
    hz = 0.1;
    brow = 0.5;
    mouth = 0.4 + 0.2 * sin(t * 9);
  } else if (mode === "talk") {
    mouth = Math.max(0, 0.3 + 0.35 * sin(t * 11) * sin(t * 3.1));
    aL[0] = -0.4 + sin(t * 3) * 0.2;
    brow = 0.25;
  } else if (mode === "nervous") {
    worry = 1;
    brow = 0.5;
    hz += sin(t * 34) * 0.03;
    tilt = sin(t * 31) * 0.022;
    mouth = 0.14 + 0.05 * sin(t * 23); // gigi gemeletuk
    aL[0] = aR[0] = -0.75;
    aL[1] = -0.35;
    aR[1] = 0.35;
    look = [sin(t * 2.6) > 0 ? 0.9 : -0.9, -0.1];
    if (sin(t * 5) > 0.9) blink = 1;
  }
  let bend = 0;
  const pose = m.gesture;
  if (mode === "idle" && pose) {
    // Diterapkan hanya pada William. Titik panggul turun mengikuti proyeksi kaki.
    switch (pose) {
      case "sit":
        bend = 1.48;
        y = 0.11;
        hx = 0.06;
        aL[0] = aR[0] = -0.87;
        break;
      case "piano":
        aL[0]=-1.47+.18*sin(t*17); aR[0]=-1.47-.18*sin(t*17);
        hx=.24; hz=.12*sin(t*5); break;
      case "pet":
        bend = .86;
        y = -.14;
        hx = .38;
        aR[0] = -1.74 + .24 * sin(13 * t);
        aR[1] = .35;
        look = [0, -.65];
        break;
      case "kneel":
        bend = 0.9;
        y = -0.14;
        hx = 0.36;
        aL[0] = -1+.09*sin(t*4);
        aR[0] = -1-.09*sin(t*4);
        look = [0, -0.7];
        break;
      case "hat":
        aR[1] = -2.75;
        aR[0] = 0.27;
        hz = 0.16;
        hx = 0.19;
        brow = 0.35;
        break;
      case "yawn":
        aL[0] = -1.87;
        aL[1] = -0.28;
        hx = -0.21;
        blink = 0.95;
        mouth = 0.86;
        break;
      case "brush":
        aR[0] = -0.84;
        aR[1] = 0.5 + 0.4 * sin(12 * t);
        hx = 0.38;
        hz = -0.09;
        break;
      case "inspect":
        aL[0] = aR[0] = -1.42;
        hx = 0.25;
        hz = 0.12;
        brow = -0.72;
        look = [0, -0.65];
        break;
      case "happy":
        brow = 0.65;
        hx = 0.07 * sin(9 * t);
        mouth = 0.38;
        aL[1] = 1.55;
        aR[1] = -1.55;
        break;
      case "sad":
        hx = 0.33;
        worry = 0.96;
        brow = 0.32;
        mouth = 0.13;
        look = [0, -0.48];
        break;
      case "listen":
        hy = headYaw;
        brow = 0.92;
        mouth = 0.66;
        look = [headYaw, 0.15];
        hx = -0.08;
        break;
    }
  }
  const k = 1 - Math.exp(-dt * 16);
  if (r.hat) {
    const adjust = mode === "idle" && pose === "hat" ? 1 : 0;
    r.hat.rotation.x += (-0.17 + adjust * 0.13 - r.hat.rotation.x) * k;
    r.hat.rotation.z += (0.05 + adjust * 0.12 - r.hat.rotation.z) * k;
  }
  const to = (o: T.Object3D, x: number, z: number) => {
    o.rotation.x += (x - o.rotation.x) * k;
    o.rotation.z += (z - o.rotation.z) * k;
  };
  to(r.armL, aL[0], aL[1]);
  to(r.armR, aR[0], aR[1]);
  to(r.legL, legs - bend, 0);
  to(r.legR, -legs - bend, 0);
  for (const leg of [r.legL, r.legR]) leg.position.y += (0.4 + y * (bend ? 1 : 0) - leg.position.y) * k;
  to(r.head, hx, hz);
  r.head.rotation.y += (hy - r.head.rotation.y) * (1 - Math.exp(-dt * 6));
  r.body.rotation.z += (tilt - r.body.rotation.z) * k;
  r.body.position.y += (y - r.body.position.y) * k;
  r.body.scale.y = 1 + sin(t * 2.2) * 0.008;
  r.face({ blink, brow, worry, mouth, look });
}
