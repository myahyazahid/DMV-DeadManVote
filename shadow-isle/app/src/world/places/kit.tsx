// Alat bersama untuk merakit tempat: bagian diam, penghalang, dan benda bergerak kecil.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { Group, type Object3D } from "three";
import { chat, type Person } from "../Character";
import { petSpot, type FlockDef, type Pet } from "../Critter";
import { since } from "../fx";
import { playerPos, useWorld, type Collider, type Interactable } from "../store";
import { bake, blob, detail, glow, M } from "../toon/geo";
import type { Land } from "../toon/land";
import type { Bounds } from "../toon/props";

export type Landmark = { id: string; name: string; x: number; z: number; r: number };
export type LocationDef = {
  /** warna langit atas & cakrawala (kabut ikut cakrawala) */
  sky: [string, string];
  fog: [number, number];
  sun: string;
  /** permukaan tanah */
  land: Land;
  /** tempat indah yang bisa ditemukan */
  landmarks: Landmark[];
  /** batas gerak pemain */
  bounds: Bounds;
  /** posisi awal kamera terhadap pemain: [tinggi, jarak ke belakang]. Bawaan [3.1, 8.6] */
  view?: [number, number];
  /** warna debu saat mendarat */
  dust?: string;
  /** benar kalau titik itu air dangkal */
  water?: (x: number, z: number) => boolean;
  colliders: Collider[];
  interactables: Interactable[];
  people: Person[];
  pets: Pet[];
  flocks: FlockDef[];
  Scene: () => ReactNode;
};
/** Lengkapi definisi: tokoh dan hewan otomatis punya interaksi, tokoh yang diam otomatis jadi penghalang. */
export function place(d: LocationDef): LocationDef {
  return {
    ...d,
    colliders: [...d.colliders, ...d.people.filter((p) => !p.path).map((p) => spot(p.x, p.z))],
    interactables: [...d.interactables, ...d.people.filter((p) => p.lines).map(chat), ...d.pets.filter((p) => p.pet).map(petSpot)],
  };
}

export const toast = (t: string) => useWorld.getState().showToast(t);
export const doIt = (id: string, label: string, x: number, z: number, run: () => void, radius = 1.8): Interactable => ({ id, label, x, z, radius, action: { kind: "do", run } });
/** Tulisan yang dibaca narator. */
export const read = (id: string, label: string, x: number, z: number, lines: string[], radius = 1.8): Interactable => ({
  id, label, x, z, radius, action: { kind: "talk", name: label, lines: lines.map((l) => `*${l}`) },
});
export const sign = (x: number, z: number): Interactable => ({ id: "sign", label: "Open the map", x, z, radius: 1.8, action: { kind: "travel" } });

export const spot = (x: number, z: number, w = 0.8, d = w, h?: number): Collider => ({ x, z, w, d, h });
/** Penghalang untuk sederet batu/pohon/kaktus: [x, z, ukuran]. */
export const solids = (list: number[][], k: number, h?: number) => list.map(([x, z, s = 1]) => spot(x, z, s * k, s * k, h && h * s));
/** Dinding tipis dari pagar lurus (sejajar sumbu). */
export const wall = (a: [number, number], b: [number, number]): Collider =>
  spot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + 0.25, Math.abs(b[1] - a[1]) + 0.25, 1);
/** Pagar kandang dengan celah di sisi barat (lihat things.corral). */
export function corralWalls(x0: number, z0: number, x1: number, z1: number, gate: number): Collider[] {
  const mid = (z0 + z1) / 2;
  return [wall([x0, z0], [x1, z0]), wall([x0, z1], [x1, z1]), wall([x1, z0], [x1, z1]), wall([x0, z0], [x0, mid - gate / 2]), wall([x0, mid + gate / 2], [x0, z1])];
}
export const inside = (cs: Collider[], x: number, z: number, pad = 0.5) =>
  cs.some((c) => Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(z - c.z) < c.d / 2 + pad);
/** Nilai lintasan (garis patah) di `x`. */
export function along(pts: [number, number][], x: number) {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i][0]) {
      const [[a, b], [c, d]] = [pts[i - 1], pts[i]];
      return b + ((d - b) * (x - a)) / (c - a);
    }
  return pts[pts.length - 1][1];
}

/** Bagian lokasi yang diam: dirakit sekali, digabung per material, lalu dipakai ulang saat kembali ke lokasi itu. */
const CELL = 24; // lebar petak: bagian peta di luar kamera tidak digambar
const built = new Map<string, Group>();
export function Static({ id, build, copy }: { id: string; build: (g: Group) => void; /** salinan untuk panggung cutscene, karena kotanya sendiri bisa sedang terpasang (bentuknya tetap dipakai bersama) */ copy?: boolean }) {
  const g = useMemo(() => {
    let o = built.get(id);
    if (!o) {
      o = new Group();
      detail(0.6, () => build(o!));
      bake(o, CELL);
      built.set(id, o);
    }
    return copy ? o.clone() : o;
  }, [id, build, copy]);
  return <primitive object={g} dispose={null} />;
}

/** Model yang digerakkan sendiri tiap frame oleh `move`. */
export function Moving({ make, at, move }: { make: () => Object3D; at: [number, number, number]; move: (o: Object3D, t: number, dt: number) => void }) {
  const o = useMemo(() => detail(0.6, make), [make]);
  const ref = useRef<Group>(null);
  useFrame(({ clock }, dt) => {
    if (ref.current && Math.hypot(playerPos.x - at[0], playerPos.z - at[2]) < 70) move(ref.current, clock.elapsedTime, Math.min(dt, 0.05));
  });
  return (
    <group ref={ref} position={at}>
      <primitive object={o} dispose={null} />
    </group>
  );
}
const flame = () => {
  const g = new Group();
  for (const [s, c, y] of [[0.36, "#ff7a2c", 0.42], [0.25, "#ffb43c", 0.36], [0.13, "#fff0a8", 0.3]] as const) M(g, blob(s, [], [0.75, 1.5, 0.75], 4), glow(c), [0, y, 0.02 * s]).castShadow = false;
  return bake(g);
};
/** Api unggun yang bergoyang, dengan cahaya hangat. */
export function Flame({ x, z, light = true }: { x: number; z: number; light?: boolean }) {
  return (
    <>
      <Moving make={flame} at={[x, 0.1, z]} move={(o, t) => (o.scale.set(1 + Math.sin(t * 11) * 0.08, 1 + Math.sin(t * 8.3) * 0.16 + Math.sin(t * 17) * 0.06, 1), (o.rotation.y = t * 2))} />
      {light && <pointLight position={[x, 1.1, z]} color="#ff9a4a" intensity={7} distance={6} />}
    </>
  );
}
/** Ayunan yang mereda setelah benda `id` disentuh. */
export const swing = (id: string, size: number, speed: number, fade: number) => {
  const u = since(id);
  return u > fade ? 0 : Math.sin(u * speed) * size * (1 - u / fade) ** 1.5;
};
