// Efek kecil di dunia: partikel (debu, percikan, hati), guncangan, dan tanda "baru saja disentuh".
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as T from "three";
import {useLightMode} from "./quality";
import { extrude } from "./toon/geo";

/** Waktu terakhir sebuah benda disentuh, dibaca animasinya tiap frame. */
const touched = new Map<string, number>();
export const pulse = (id: string) => void touched.set(id, performance.now());
/** Detik sejak benda `id` disentuh (tak hingga kalau belum pernah). */
export const since = (id: string) => (performance.now() - (touched.get(id) ?? -Infinity)) / 1000;

/** Guncangkan gambar 3D sebentar (ledakan). */
export function shake() {
  const el = document.querySelector(".world canvas");
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const jolt = (k: number) => `${(Math.random() - 0.5) * k}px`;
  el.animate(
    Array.from({ length: 12 }, (_, i) => ({ transform: `translate(${jolt(24 - i * 2)}, ${jolt(24 - i * 2)}) scale(1.03)` })),
    { duration: 620 },
  );
}

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; s: number; life: number; age: number; color: T.Color };
type Burst = {
  x: number; y?: number; z: number; n?: number; color: string[];
  speed?: number; up?: number; size?: number; life?: number; gravity?: number; heart?: boolean;
};
const MAX = 120;
const dots: Bit[] = [];
const loves: Bit[] = [];
export function burst({ x, y = 0.2, z, n = 12, color, speed = 1.6, up = 2.4, size = 0.09, life = 0.8, gravity = 7, heart = false }: Burst) {
  const list = heart ? loves : dots;
  const factor={Low:.42,Medium:.72,High:1}[useLightMode.getState().quality];
  n=Math.ceil(n*factor);life*=.6+.4*factor;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.3;
    const v = speed * (0.4 + Math.random() * 0.8);
    list.push({
      x: x + Math.sin(a) * 0.15, y, z: z + Math.cos(a) * 0.15,
      vx: Math.sin(a) * v, vy: up * (0.5 + Math.random() * 0.7), vz: Math.cos(a) * v,
      g: gravity, s: size * (0.6 + Math.random() * 0.8), life: life * (0.7 + Math.random() * 0.5), age: 0,
      color: new T.Color(color[i % color.length]),
    });
  }
  if (list.length > MAX) list.splice(0, list.length - MAX);
}
export const hearts = (x: number, y: number, z: number) =>
  burst({ x, y, z, n: 5, color: ["#e8395a", "#ff7d95"], speed: 0.5, up: 1.3, size: 0.2, life: 1.3, gravity: 0.4, heart: true });
export const splashAt = (x: number, z: number, n = 14) => burst({ x, y: 0.05, z, n, color: ["#dff6fb", "#9fdcec", "#ffffff"], speed: 1.5, up: 3 });
export const dust = (x: number, y: number, z: number, color = "#e7c998") =>
  burst({ x, y: y + 0.05, z, n: 8, color: [color], speed: 1.7, up: 0.9, size: 0.12, life: 0.45, gravity: 2 });

function heartShape() {
  const s = new T.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3);
  s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
  return extrude(s, 0.12, 0.08, 6);
}

/** Penggambar semua partikel: dua InstancedMesh, jadi murah. */
export function Fx() {
  const [a, b] = useMemo(() => {
    const mat = new T.MeshStandardMaterial({ roughness: 0.8 });
    return [new T.IcosahedronGeometry(1, 1), heartShape()].map((g) => {
      const im = new T.InstancedMesh(g, mat, MAX);
      im.frustumCulled = false;
      im.setColorAt(0, new T.Color()); // siapkan buffer warna sebelum material dikompilasi
      im.count = 0;
      return im;
    });
  }, []);
  const o = useMemo(() => new T.Object3D(), []);
  useFrame(({ camera }, raw) => {
    const dt = Math.min(raw, 0.05);
    for (const [im, list] of [[a, dots], [b, loves]] as const) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        p.vy -= p.g * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.02, p.y + p.vy * dt);
        p.z += p.vz * dt;
        if (p.age > p.life) list.splice(i, 1);
      }
      list.forEach((p, i) => {
        o.position.set(p.x, p.y, p.z);
        o.scale.setScalar(p.s * Math.min(1, (1 - p.age / p.life) * 2.5));
        if (list === loves) o.quaternion.copy(camera.quaternion);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, p.color);
      });
      im.count = list.length;
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor!.needsUpdate = true;
    }
  });
  return (
    <>
      <primitive object={a} dispose={null} />
      <primitive object={b} dispose={null} />
    </>
  );
}
