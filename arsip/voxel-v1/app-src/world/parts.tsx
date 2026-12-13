// Balok-balok dasar untuk lokasi. Kotak polos dulu; aset dari RESOURCES.md menyusul di THP10.
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Collider } from "./store";

type V3 = [number, number, number];

export function Box({ p, s, c, rot = 0, cast = true }: { p: V3; s: V3; c: string; rot?: number; cast?: boolean }) {
  return (
    <mesh position={p} rotation={[0, rot, 0]} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} flatShading />
    </mesh>
  );
}

export function Ground({ size, color }: { size: [number, number]; color: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** Bangunan western: badan + fasad depan lebih tinggi + atap + papan nama. Mengembalikan elemen; collider dibuat lewat `building()`. */
export function Building({
  x,
  z,
  w,
  d,
  h,
  color,
  name,
  rot = 0,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  name: string;
  rot?: number;
}) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Box p={[0, h / 2, 0]} s={[w, h, d]} c={color} />
      <Box p={[0, h + 0.5, d / 2 - 0.1]} s={[w, 1, 0.2]} c={color} />
      <Box p={[0, h + 0.05, 0]} s={[w + 0.3, 0.15, d + 0.3]} c="#5b3a22" />
      <Box p={[0, 1.1, d / 2 + 0.01]} s={[1.2, 2.2, 0.05]} c="#3a2414" cast={false} />
      <Box p={[0, h + 0.5, d / 2 + 0.02]} s={[w * 0.7, 0.6, 0.05]} c="#f3e9d2" cast={false} />
      <Label p={[0, h + 0.5, d / 2 + 0.06]} text={name} />
      {/* teras */}
      <Box p={[0, 0.08, d / 2 + 0.9]} s={[w, 0.16, 1.8]} c="#7a5230" />
      {[-w / 2 + 0.15, w / 2 - 0.15].map((px) => (
        <Box key={px} p={[px, 1.4, d / 2 + 1.7]} s={[0.15, 2.8, 0.15]} c="#5b3a22" />
      ))}
      <Box p={[0, 2.85, d / 2 + 0.9]} s={[w, 0.12, 1.9]} c="#5b3a22" />
    </group>
  );
}

/** Collider untuk Building (tanpa rotasi). */
export const building = (x: number, z: number, w: number, d: number): Collider => ({ x, z, w, d });

export function Signpost({ x, z, label }: { x: number; z: number; label: string }) {
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 1, 0]} s={[0.18, 2, 0.18]} c="#6b4a2f" />
      <Box p={[0.35, 1.7, 0]} s={[1.2, 0.35, 0.08]} c="#c99a5b" rot={0.15} />
      <Box p={[-0.3, 1.25, 0]} s={[1.1, 0.32, 0.08]} c="#c99a5b" rot={-0.2} />
      <Label p={[0, 2.35, 0]} text={label} />
    </group>
  );
}

export function Cactus({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Box p={[0, 1, 0]} s={[0.4, 2, 0.4]} c="#4f8a3c" />
      <Box p={[0.4, 1.2, 0]} s={[0.4, 0.3, 0.3]} c="#4f8a3c" />
      <Box p={[0.55, 1.5, 0]} s={[0.3, 0.7, 0.3]} c="#4f8a3c" />
      <Box p={[-0.4, 0.9, 0]} s={[0.4, 0.3, 0.3]} c="#4f8a3c" />
      <Box p={[-0.55, 1.15, 0]} s={[0.3, 0.6, 0.3]} c="#4f8a3c" />
    </group>
  );
}

export function Rock({ x, z, s = 1, c = "#8a8f8c" }: { x: number; z: number; s?: number; c?: string }) {
  return (
    <mesh position={[x, s * 0.4, z]} castShadow receiveShadow>
      <dodecahedronGeometry args={[s * 0.6]} />
      <meshStandardMaterial color={c} flatShading />
    </mesh>
  );
}

export function Tree({ x, z, willow = false }: { x: number; z: number; willow?: boolean }) {
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 1.2, 0]} s={[0.4, 2.4, 0.4]} c="#6b4a2f" />
      <Box p={[0, 2.9, 0]} s={[2.2, 1.4, 2.2]} c={willow ? "#7fae55" : "#4f8a3c"} />
      {willow &&
        [-0.9, 0.9].flatMap((a) =>
          [-0.9, 0.9].map((b) => <Box key={`${a}${b}`} p={[a, 1.9, b]} s={[0.35, 1.4, 0.35]} c="#8cbc5f" />),
        )}
    </group>
  );
}

/** NPC sederhana dari balok, warna berbeda tiap tokoh. */
export function Npc({
  x,
  z,
  color,
  name,
  rot = 0,
}: {
  x: number;
  z: number;
  color: string;
  name: string;
  rot?: number;
}) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Box p={[0, 0.25, 0]} s={[0.55, 0.5, 0.3]} c="#2c2c34" />
      <Box p={[0, 0.86, 0]} s={[0.72, 0.72, 0.46]} c={color} />
      <Box p={[0, 1.6, 0]} s={[0.8, 0.72, 0.72]} c="#e8c9a0" />
      <Box p={[0, 2.02, 0]} s={[1.1, 0.06, 1.1]} c="#3a2414" />
      <Box p={[0, 2.2, 0]} s={[0.55, 0.32, 0.55]} c="#3a2414" />
      <Label p={[0, 2.7, 0]} text={name} />
    </group>
  );
}

/** Label papan nama: sprite dengan tekstur canvas (tanpa font dari internet, tanpa React root tambahan). */
export function Label({ p, text, small = false }: { p: V3; text: string; small?: boolean }) {
  const { tex, aspect } = useMemo(() => {
    const px = small ? 28 : 36;
    const font = `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + px;
    c.width = w;
    c.height = Math.ceil(px * 1.6);
    ctx.font = font;
    ctx.fillStyle = "rgba(243,233,210,0.92)";
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, c.height, px * 0.25);
    ctx.fill();
    ctx.fillStyle = "#3a2414";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, c.width / 2, c.height / 2 + 1);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return { tex: t, aspect: c.width / c.height };
  }, [text, small]);
  useEffect(() => () => tex.dispose(), [tex]);
  const h = small ? 0.35 : 0.45;
  return (
    <sprite position={p} scale={[h * aspect, h, 1]}>
      <spriteMaterial map={tex} depthWrite={false} fog={false} />
    </sprite>
  );
}
