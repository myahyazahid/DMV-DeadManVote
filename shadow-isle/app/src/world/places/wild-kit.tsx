// Alat untuk merakit alam liar di sekeliling kota: menebar tanaman, titik pandang, dan menyatukannya dengan petanya.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import type { Group } from "three";
import { brook } from "../../audio/sound";
import type { Person } from "../Character";
import type { FlockDef, Pet } from "../Critter";
import { burst } from "../fx";
import { look } from "../look";
import { playerPos, useWorld, type Collider, type Interactable } from "../store";
import { G, random } from "../toon/geo";
import { land, onLand, type Land, type XZ } from "../toon/land";
import { fallCliff, fallSheet } from "../toon/nature";
import * as P from "../toon/props";
import { doIt, Moving, place, spot, Static, toast, type Landmark, type LocationDef } from "./kit";

type Parts = { colliders: Collider[]; interactables: Interactable[]; people: Person[]; pets: Pet[]; flocks: FlockDef[] };
export type Wild = Partial<Parts> & {
  id: string;
  land: Land;
  landmarks: Landmark[];
  build: (g: Group) => void;
  Extra?: () => ReactNode;
};
/** Gabungkan peta kota dengan alam liar di sekelilingnya. */
export function explore(def: Omit<LocationDef, "land" | "landmarks" | "bounds"> & { /** bagian kering di atas air: jembatan */ dry?: (x: number, z: number) => boolean }, w: Wild): LocationDef {
  const { Scene } = def;
  return place({
    ...def,
    land: w.land,
    landmarks: w.landmarks,
    bounds: w.land.spec.walk,
    water: (x, z) => !def.dry?.(x, z) && (w.land.wet(x, z) || !!def.water?.(x, z)),
    colliders: [...def.colliders, ...(w.colliders ?? [])],
    people: [...def.people, ...(w.people ?? [])],
    pets: [...def.pets, ...(w.pets ?? [])],
    flocks: [...def.flocks, ...(w.flocks ?? [])],
    interactables: [...def.interactables, ...(w.interactables ?? [])],
    Scene: () => (
      <>
        <Scene />
        <Static id={`${w.id}-wild`} build={w.build} />
        {w.Extra && <w.Extra />}
      </>
    ),
  });
}
export { land };

/** Menara batu: [x, z, jari-jari, tinggi], dan penghalangnya. */
export type Butte = [number, number, number, number];
export const buttes = (g: Group, list: Butte[], c: string, band: string, l?: Land) => {
  for (const [x, z, r, h] of list) P.butte(l ? G(g, [0, Math.max(0, l.at(x, z) - 1), 0]) : g, x, z, r, h, c, band, true);
};
export const solidButtes = (list: Butte[]) => list.map(([x, z, r]) => spot(x, z, r * 1.75, r * 1.6));
/** Deretan menara batu di cakrawala, di luar batas jelajah. */
export const rim = (seed: number, n = 13): Butte[] => {
  const r = random(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + r() * 0.6) / n) * Math.PI * 2;
    const d = 112 + r() * 14;
    return [Math.sin(a) * d, Math.cos(a) * d, 8 + r() * 7, 22 + r() * 16];
  });
};

/**
 * Tebar benda di luar kota: [x, z, ukuran]. Jalan setapak, air, dan lingkaran `avoid` dibiarkan kosong.
 * `around` memusatkan tebaran di satu tempat: [x, z, jari-jari].
 */
export function scatter(l: Land, n: number, seed: number, { gap = 3.5, avoid = [], around, size = [0.8, 1.3], ok }: {
  gap?: number; avoid?: number[][]; around?: [number, number, number]; size?: [number, number]; ok?: (x: number, z: number) => boolean;
} = {}): [number, number, number][] {
  const r = random(seed);
  const { core, walk } = l.spec;
  const out: [number, number, number][] = [];
  for (let t = 0; t < n * 14 && out.length < n; t++) {
    let x: number, z: number;
    if (around) {
      const [a, q] = [r() * 6.283, Math.sqrt(r()) * around[2]];
      [x, z] = [around[0] + Math.sin(a) * q, around[1] + Math.cos(a) * q];
    } else [x, z] = [walk[0] + r() * (walk[1] - walk[0]), walk[2] + r() * (walk[3] - walk[2])];
    const s = size[0] + r() * (size[1] - size[0]);
    if (x > core[0] - 2.5 && x < core[1] + 2.5 && z > core[2] - 2.5 && z < core[3] + 2.5) continue;
    if (ok && !ok(x, z)) continue;
    if (l.toTrail(x, z) < 2.3 || l.toWater(x, z) < 1.4) continue;
    if (avoid.some(([a, b, q]) => Math.hypot(x - a, z - b) < q)) continue;
    if (out.some(([a, b]) => Math.hypot(x - a, z - b) < gap)) continue;
    out.push([x, z, s]);
  }
  return out;
}
/** Panggil `make` untuk tiap titik, berdiri di atas tanah. */
export const plant = (g: Group, l: Land, spots: number[][], make: (g: Group, s: number, i: number) => void, sink = 0.05) =>
  spots.forEach(([x, z, s], i) => make(onLand(g, l, x, z, x * 1.7 + z, sink), s ?? 1, i));

/** Titik pandang: HUD menghilang dan kamera berputar pelan sampai ada tombol yang ditekan. */
export const view = (id: string, x: number, z: number, yaw: number, say: string, radius = 2): Interactable =>
  doIt(id, "Enjoy the view", x, z, () => {
    look.yaw = yaw;
    useWorld.setState({ scenic: true, nearby: null });
    toast(say);
  }, radius);

/** Air terjun hidup: tebing, tirai air, kabut, dan gemuruhnya. `rot` arah hadapnya (0 = ke +z). */
export const cliffAt = (g: Group, l: Land, [x, z]: XZ, rot: number, w: number, h: number, rock: string, band: string) => fallCliff(onLand(g, l, x, z, rot, 0.2), w, h, rock, band);
export function Waterfall({ x, z, rot, w, h }: { x: number; z: number; rot: number; w: number; h: number }) {
  const [fx, fz] = [Math.sin(rot), Math.cos(rot)];
  const wait = useRef({ t: 0 }).current;
  const make = useMemo(() => () => fallSheet(w, h), [w, h]);
  useEffect(() => () => brook(0), []);
  useFrame((_, dt) => {
    const d = Math.hypot(playerPos.x - x, playerPos.z - z);
    brook(Math.max(0, 1 - d / 34) ** 1.6);
    if ((wait.t -= dt) > 0 || d > 45) return;
    wait.t = 0.14;
    const side = (Math.random() - 0.5) * w;
    burst({ x: x + fx * 2 + fz * side, y: 0.2, z: z + fz * 2 - fx * side, n: 2, color: ["#ffffff", "#dff6fb"], speed: 0.6, up: 1.5, size: 0.2, gravity: 1.6, life: 1.1 });
  });
  return <Moving make={make} at={[x, 0, z]} move={(o, t) => ((o.rotation.y = rot), (o.children[0]?.userData.flow as (t: number) => void)?.(t))} />;
}
/** Uap atau gelembung yang naik pelan dari satu titik. */
export function Steam({ spots, color = ["#ffffff", "#f3f7f7"] }: { spots: [number, number, number][]; color?: string[] }) {
  const wait = useRef({ t: 0 }).current;
  useFrame((_, dt) => {
    if ((wait.t -= dt) > 0) return;
    wait.t = 0.3;
    for (const [x, z, r] of spots)
      if (Math.hypot(playerPos.x - x, playerPos.z - z) < 40)
        burst({ x: x + (Math.random() - 0.5) * r, y: 0.15, z: z + (Math.random() - 0.5) * r, n: 1, color, speed: 0.15, up: 0.9, size: 0.17, gravity: -0.25, life: 2.2 });
  });
  return null;
}
