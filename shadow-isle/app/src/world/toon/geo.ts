// Alat dasar gaya kartun bulat: bentuk halus, material lembut, dan penggabung mesh.
// Semua model dunia dibuat dari kode, tanpa aset luar.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type P3 = [number, number, number];
export type P2 = [number, number];
/** Titik + arah keluar di permukaan, untuk menempelkan benda. */
export type Spot = { p: T.Vector3; n: T.Vector3 };
export type Blob = T.BufferGeometry & { at: (dir: T.Vector3) => Spot };
export type Lathe = T.BufferGeometry & { at: (y: number, angle: number) => Spot };

const PI = Math.PI;
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const dir = (yaw: number, pitch: number) =>
  V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
export const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Acak yang selalu sama untuk seed yang sama, supaya dunia tidak berubah tiap refresh. */
export const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- kehalusan ----------
/** Kehalusan lengkung yang sedang dipakai: 1 = penuh (close-up cutscene dan potret), lebih kecil = lebih sedikit segitiga. */
let fine = 1;
/** Rakit sesuatu dengan kehalusan tertentu. */
export function detail<R>(k: number, make: () => R): R {
  const before = fine;
  fine = k;
  try {
    return make();
  } finally {
    fine = before;
  }
}
/** Jumlah ruas setelah dikali kehalusan, tidak kurang dari `min`. */
const q = (n: number, min: number) => Math.max(Math.min(n, min), Math.round(n * fine));
export const torus = (R: number, r: number, a = 8, b = 24, arc = 2 * PI) => new T.TorusGeometry(R, r, q(a, 5), q(b, 10), arc);
export const capsule = (r: number, h: number, a = 4, b = 12) => new T.CapsuleGeometry(r, h, q(a, 2), q(b, 6));
export const cylinder = (r0: number, r1: number, h: number, seg: number, ...rest: [hSeg?: number, open?: boolean, from?: number, arc?: number]) =>
  new T.CylinderGeometry(r0, r1, h, q(seg, 14), ...rest);
export const sphere = (r: number, a: number, b: number, ...rest: [from?: number, arc?: number, top?: number, tall?: number]) =>
  new T.SphereGeometry(r, q(a, 8), q(b, 6), ...rest);
export const rounded = (w: number, h: number, d: number, seg = 2, r = 0.05) => new RoundedBoxGeometry(w, h, d, fine < 0.8 ? 1 : seg, r);
/** Balok bersudut bulat; jari-jari sudutnya menyesuaikan sisi terpendek. */
export const box = (w: number, h: number, d: number, r = 0.05) => rounded(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

// ---------- geometri ----------
function smooth(g: T.BufferGeometry) {
  g.deleteAttribute("normal");
  if (g.attributes.uv) g.deleteAttribute("uv");
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
}

/** Bola yang dipahat. bumps = [arah, tinggi, ketajaman]. */
export function blob(R: number, bumps: [T.Vector3, number, number][] = [], sc: P3 = [1, 1, 1], facets = 8): Blob {
  const s = V(...sc);
  const f = (d: T.Vector3) => {
    let r = 1;
    for (const [c, a, k] of bumps) r += a * Math.exp(k * (d.dot(c) - 1));
    return d.clone().multiplyScalar(r * R).multiply(s);
  };
  const g = new T.IcosahedronGeometry(1, q(facets + 1, 3) - 1);
  const p = g.attributes.position;
  const d = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    const q = f(d.fromBufferAttribute(p, i).normalize());
    p.setXYZ(i, q.x, q.y, q.z);
  }
  return Object.assign(smooth(g), {
    at: (dd: T.Vector3): Spot => {
      const a = dd.clone().normalize();
      const u = V(0, 1, 0).cross(a).normalize();
      const v = a.clone().cross(u);
      const P = f(a);
      const e = 0.01;
      const n = f(a.clone().addScaledVector(u, e).normalize())
        .sub(P)
        .cross(f(a.clone().addScaledVector(v, e).normalize()).sub(P))
        .normalize();
      return { p: P, n };
    },
  });
}

/** Bentuk putar dari profil [radius, tinggi]. */
export function lathe(pts: P2[], { sz = 1, seg = 32, n = 24, curve = true } = {}): Lathe {
  // urutan bawah ke atas supaya sisi luar menghadap keluar
  const ordered = pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts;
  let v = ordered.map((p) => new T.Vector2(...p));
  if (curve) v = new T.SplineCurve(v).getPoints(q(n, 6));
  for (const p of v) p.x = Math.max(0, p.x);
  const g = new T.LatheGeometry(v, q(seg, 8));
  g.scale(1, 1, sz);
  return Object.assign(smooth(g), {
    at: (y: number, a: number): Spot => {
      let best = v[0];
      let bd = Infinity;
      for (const p of v) {
        const q = Math.abs(p.y - y) - p.x * 0.05;
        if (q < bd) {
          bd = q;
          best = p;
        }
      }
      return {
        p: V(Math.sin(a) * best.x, y, Math.cos(a) * best.x * sz),
        n: V(Math.sin(a), 0, Math.cos(a) / sz).normalize(),
      };
    },
  });
}

export const tube = (pts: T.Vector3[], r: number, closed = false, seg = 24, radial = 8) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), q(seg, 6), r, q(radial, 5), closed);

export const tear = lathe(
  [
    [0, 0],
    [0.18, 0.08],
    [0.25, 0.32],
    [0.21, 0.66],
    [0.11, 0.92],
    [0, 1],
  ],
  { seg: 10, n: 9 },
);

/** Persegi bersudut bulat. */
export function rrect(w: number, h: number, r: number) {
  const s = new T.Shape();
  const x = w / 2 - r;
  const y = h / 2 - r;
  s.absarc(x, -y, r, -PI / 2, 0, false);
  s.absarc(x, y, r, 0, PI / 2, false);
  s.absarc(-x, y, r, PI / 2, PI, false);
  s.absarc(-x, -y, r, PI, PI * 1.5, false);
  return s;
}
export const extrude = (s: T.Shape, depth: number, bevel = 0.02, curveSegments = 8) =>
  new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: q(3, 1),
    curveSegments: q(curveSegments, 5),
  });
/** Bingkai (persegi bulat berlubang). */
export function frame(w: number, h: number, r: number, t: number, depth = 0.04) {
  const s = rrect(w + t * 2, h + t * 2, r + t);
  s.holes.push(new T.Path(rrect(w, h, r).getPoints(8)));
  return extrude(s, depth, 0.012);
}
export function star(r: number, depth = 0.03) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * PI + PI / 2;
    const q = i % 2 ? r * 0.5 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return extrude(s, depth, r * 0.1);
}

// ---------- pembantu scene ----------
export function M(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  p: P3 = [0, 0, 0],
  r: P3 = [0, 0, 0],
  s: number | P3 = 1,
) {
  const m = new T.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(...r);
  if (typeof s === "number") m.scale.setScalar(s);
  else m.scale.set(...s);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function G(parent: T.Object3D, p: P3 = [0, 0, 0], r: P3 = [0, 0, 0]) {
  const g = new T.Group();
  g.position.set(...p);
  g.rotation.set(...r);
  parent.add(g);
  return g;
}
export function stick<O extends T.Object3D>(obj: O, at: Spot, off = 0): O {
  obj.position.copy(at.p).addScaledVector(at.n, off);
  obj.quaternion.setFromUnitVectors(V(0, 0, 1), at.n);
  return obj;
}
export const noCast = <O extends T.Object3D>(o: O): O => {
  o.castShadow = false;
  return o;
};
/** Tandai bagian yang bergerak sendiri, supaya `bake` tidak menggabungkannya ke induk. */
export const joint = <O extends T.Object3D>(o: O): O => {
  o.userData.joint = true;
  return o;
};

/** Material warna polos dilebur jadi satu material; warnanya pindah ke tiap titik. Kuncinya ada di `userData.tint`. */
type Tint = "flat" | "shiny" | "soft";
const tinted: Partial<Record<Tint, T.Material>> = {};
/** Benda di antara kamera dan pemain dibuat berlubang, sampai kedalaman ini (meter dari kamera, 0 = mati). */
export const seeThrough = { value: 0 };
function peek<M extends T.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.uReach = seeThrough;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uReach;").replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
      if (vViewPosition.z < uReach) {
        vec2 off = vec2(vViewPosition.x, vViewPosition.y * (vViewPosition.y > 0.0 ? 1.8 : 1.0)); // di bawah garis pandang lebih sempit
        float hole = 1.0 - smoothstep(1.1, 1.9, length(off));
        if (hole > 0.03 + 0.94 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
      }`,
    );
  };
  return m;
}
const tintedMat = (k: Tint) =>
  (tinted[k] ??=
    k === "soft"
      ? new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new T.Color("#b08f7c"), shadowSide: T.DoubleSide })
      : peek(new T.MeshStandardMaterial({ vertexColors: true, roughness: k === "flat" ? 0.88 : 0.42 })));

/**
 * Gabungkan semua mesh diam jadi sesedikit mungkin (hemat draw call): satu mesh per material,
 * dan semua material warna polos jadi satu. `cell` > 0 memecah hasilnya per petak selebar itu,
 * supaya bagian di luar kamera tidak ikut digambar.
 * Bagian bertanda `joint` digabung terpisah supaya tetap bisa digerakkan.
 */
export function bake<O extends T.Object3D>(root: O, cell = 0): O {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map<string, { mat: T.Material; cast: boolean; receive: boolean; geos: T.BufferGeometry[] }>();
  const merged: T.Mesh[] = [];
  const joints: T.Object3D[] = [];
  const visit = (o: T.Object3D) => {
    for (const c of o.children) {
      if (c.userData.joint) {
        joints.push(c);
        continue;
      }
      if (c instanceof T.Mesh && !(c instanceof T.InstancedMesh)) {
        let mat = c.material as T.MeshStandardMaterial;
        const g = (c.geometry as T.BufferGeometry).clone();
        // close-up (kehalusan penuh) tetap memakai material kulit dan kain aslinya
        const tint = mat.userData.tint === "soft" && fine === 1 ? undefined : (mat.userData.tint as Tint | undefined);
        for (const name of Object.keys(g.attributes))
          if (name !== "position" && name !== "normal" && !(name === "uv" && mat.map) && !(name === "color" && mat.vertexColors))
            g.deleteAttribute(name);
        if (tint) {
          const n = g.attributes.position.count;
          const col = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) mat.color.toArray(col, i * 3);
          g.setAttribute("color", new T.BufferAttribute(col, 3));
          mat = tintedMat(tint) as T.MeshStandardMaterial;
        }
        g.morphAttributes = {};
        if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
        g.clearGroups();
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        let area = "";
        if (cell) {
          g.computeBoundingSphere();
          const { center, radius } = g.boundingSphere!;
          area = radius > cell * 0.6 ? "wide" : `${Math.round(center.x / cell)},${Math.round(center.z / cell)}`;
        }
        const key = `${mat.uuid}|${c.castShadow}|${c.receiveShadow}|${c.renderOrder}|${area}`;
        const b = buckets.get(key) ?? { mat, cast: c.castShadow, receive: c.receiveShadow, geos: [] };
        b.geos.push(g);
        buckets.set(key, b);
        merged.push(c);
      }
      visit(c);
    }
  };
  visit(root);
  for (const m of merged) {
    // anak yang bukan mesh diam (joint, instanced) tetap dipertahankan
    for (const c of [...m.children]) m.parent?.attach(c);
    m.removeFromParent();
  }
  for (const b of buckets.values()) {
    const g = mergeGeometries(b.geos);
    if (!g) throw new Error("bake: atribut geometri tidak cocok");
    const m = new T.Mesh(g, b.mat);
    m.castShadow = b.cast;
    m.receiveShadow = b.receive;
    root.add(m);
  }
  for (const j of joints) bake(j);
  return root;
}

// ---------- material (dipakai bersama lewat cache) ----------
const cache = new Map<string, T.Material>();
function cached<M extends T.Material>(key: string, make: () => M): M {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m as M;
}
function tag<M extends T.Material>(tint: Tint, m: M): M {
  m.userData.tint = tint;
  return m;
}
/** Material matte murah untuk bangunan dan alam. */
export const flat = (c: string, roughness = 0.85) =>
  cached(`flat${c}${roughness}`, () => tag(roughness < 0.6 ? "shiny" : "flat", new T.MeshStandardMaterial({ color: c, roughness })));
/** Material lembut untuk karakter (ada kilau kain tipis). */
export const soft = (c: string, roughness = 0.62) =>
  cached(
    `soft${c}${roughness}`,
    () =>
      tag("soft", new T.MeshPhysicalMaterial({
        color: c,
        roughness,
        sheen: 0.6,
        sheenRoughness: 0.5,
        shadowSide: T.DoubleSide, // topi berongga: cegah cahaya bocor di bayangan
        sheenColor: new T.Color(c).lerp(new T.Color("#fff"), 0.35),
      })),
  );
export const skinMat = (c: string) =>
  cached(
    `skin${c}`,
    () =>
      tag("soft", new T.MeshPhysicalMaterial({
        color: c,
        roughness: 0.5,
        sheen: 1,
        sheenRoughness: 0.45,
        sheenColor: new T.Color("#ff9a76"),
      })),
  );
export const metal = (c: string, roughness = 0.3) =>
  cached(`metal${c}${roughness}`, () => new T.MeshStandardMaterial({ color: c, metalness: 0.9, roughness }));
export const glow = (c: string) => cached(`glow${c}`, () => new T.MeshBasicMaterial({ color: c, toneMapped: false }));
export const glass = (c = "#dff4ff", opacity = 0.18) =>
  cached(
    `glass${c}${opacity}`,
    () => new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity, roughness: 0.04, clearcoat: 1, depthWrite: false }),
  );

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Papan kayu bercat: garis antar papan tiap setengah meter (UV = meter). */
export const planks = (c: string) =>
  cached(`planks${c}`, () => {
    const map = canvasTex(8, 128, (x) => {
      x.fillStyle = "#fff";
      x.fillRect(0, 0, 8, 128);
      for (const y of [0, 64]) {
        x.fillStyle = "rgba(60,25,10,.34)";
        x.fillRect(0, y, 8, 4);
        x.fillStyle = "rgba(60,25,10,.08)";
        x.fillRect(0, y + 4, 8, 8);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return new T.MeshStandardMaterial({ color: c, roughness: 0.85, map });
  });
