import type { ReactNode } from "react";
import { Box, Building, Cactus, Ground, Label, Npc, Rock, Signpost, Tree, building } from "./parts";
import type { Collider, Interactable, LocationId } from "./store";
import { useWorld } from "./store";

export type LocationDef = {
  sky: string;
  fog: [number, number];
  /** batas gerak: setengah lebar (x) dan setengah panjang (z) */
  bounds: [number, number];
  colliders: Collider[];
  interactables: Interactable[];
  Scene: () => ReactNode;
};

const sign = (x: number, z: number): Interactable => ({
  id: "sign",
  label: "Lihat peta (pindah lokasi)",
  x,
  z,
  radius: 1.8,
  action: { kind: "travel" },
});

// ---------------------------------------------------------------- Dusty Hollow
const dusty: LocationDef = {
  sky: "#e9b67a",
  fog: [25, 60],
  bounds: [17, 15],
  colliders: [
    building(-8, -6, 6, 5),
    building(0, -8, 7, 5),
    building(8, -6, 6, 5),
    building(-10, 5, 5, 4),
    { x: 0, z: 0, w: 1.6, d: 1.6 }, // sumur
    { x: -6, z: 3, w: 0.8, d: 0.8 }, // petugas
    { x: 4, z: 5, w: 0.4, d: 0.4 }, // papan
  ],
  interactables: [
    sign(4, 5),
    {
      id: "townhall",
      label: "Masuk Balai Kota",
      x: 0,
      z: -4.2,
      radius: 1.6,
      action: { kind: "door", name: "Balai Kota (tempat pemilu di Finale)" },
    },
    {
      id: "saloon",
      label: "Masuk Saloon",
      x: 8,
      z: -2.2,
      radius: 1.6,
      action: { kind: "door", name: "Saloon (tawaran sogokan di Finale)" },
    },
    {
      id: "sheriff",
      label: "Kantor Sheriff",
      x: -8,
      z: -2.2,
      radius: 1.6,
      action: { kind: "door", name: "Kantor Sheriff (duel Bab 2)" },
    },
    {
      id: "clerk",
      label: "Bicara dengan petugas tua",
      x: -6,
      z: 3,
      radius: 1.8,
      action: { kind: "talk", npc: "Petugas tua", line: "Surat suara ini hangus… Cari Quill di Willow Valley." },
    },
  ],
  Scene: () => (
    <>
      <Ground size={[40, 36]} color="#d9b77e" />
      <Box p={[0, 0.01, 0]} s={[5, 0.02, 34]} c="#c9a46a" cast={false} />
      <Building x={-8} z={-6} w={6} d={5} h={3.4} color="#a0522d" name="SHERIFF" />
      <Building x={0} z={-8} w={7} d={5} h={4.2} color="#b5835a" name="BALAI KOTA" />
      <Building x={8} z={-6} w={6} d={5} h={3.6} color="#8b4f2c" name="SALOON" />
      <Building x={-10} z={5} w={5} d={4} h={3} color="#9c6b3f" name="TOKO" rot={Math.PI / 2} />
      {/* sumur di tengah alun-alun */}
      <Box p={[0, 0.4, 0]} s={[1.6, 0.8, 1.6]} c="#8a8f8c" />
      <Box p={[0, 1.9, 0]} s={[1.8, 0.15, 1.8]} c="#5b3a22" />
      <Box p={[-0.7, 1.2, 0]} s={[0.12, 1.4, 0.12]} c="#5b3a22" />
      <Box p={[0.7, 1.2, 0]} s={[0.12, 1.4, 0.12]} c="#5b3a22" />
      <Npc x={-6} z={3} color="#6d597a" name="Petugas tua" rot={0.6} />
      <Signpost x={4} z={5} label="Peta" />
      <Cactus x={14} z={10} />
      <Cactus x={-15} z={-12} s={1.3} />
      <Cactus x={13} z={-13} s={0.8} />
      <Rock x={-14} z={11} s={1.2} c="#b08a5a" />
    </>
  ),
};

// ---------------------------------------------------------------- Old Ruby Mine
const CELL = 1.6;
const GRID_ORIGIN: [number, number] = [-((6 - 1) * CELL) / 2, -6]; // pusat petak (0,0)
export const cellPos = (gx: number, gy: number): [number, number] => [
  GRID_ORIGIN[0] + gx * CELL,
  GRID_ORIGIN[1] + gy * CELL,
];

const digCells: Interactable[] = [];
for (let gy = 0; gy < 6; gy++)
  for (let gx = 0; gx < 6; gx++) {
    const [x, z] = cellPos(gx, gy);
    digCells.push({
      id: `dig-${gx}-${gy}`,
      label: `Gali petak (${gx},${gy})`,
      x,
      z,
      radius: 0.9,
      action: { kind: "dig", x: gx, y: gy },
    });
  }

/** dingin, hangat, panas, ketemu */
const HINT_COLORS = ["#2f5d7c", "#b8892e", "#c4532c", "#3c9a5f"];

function MineGrid() {
  const dug = useWorld((s) => s.dugCells);
  const hints = useWorld((s) => s.cellHints);
  const nearby = useWorld((s) => s.nearby);
  return (
    <>
      {Array.from({ length: 36 }, (_, i) => {
        const gx = i % 6;
        const gy = Math.floor(i / 6);
        const [x, z] = cellPos(gx, gy);
        const isNear = nearby?.id === `dig-${gx}-${gy}`;
        const hint = hints[`${gx},${gy}`];
        const isDug = dug[`${gx},${gy}`] || hint !== undefined;
        return (
          <mesh key={i} position={[x, isDug ? 0.01 : 0.06, z]} receiveShadow>
            <boxGeometry args={[CELL - 0.12, isDug ? 0.02 : 0.12, CELL - 0.12]} />
            <meshStandardMaterial
              color={hint !== undefined ? HINT_COLORS[hint] : isDug ? "#3b2a1d" : isNear ? "#e8b04a" : "#8a6a48"}
              flatShading
            />
          </mesh>
        );
      })}
    </>
  );
}

const mine: LocationDef = {
  sky: "#c98f62",
  fog: [20, 50],
  bounds: [14, 14],
  colliders: [
    { x: 0, z: -13, w: 10, d: 2 }, // mulut tambang
    { x: -9, z: -11, w: 6, d: 4 },
    { x: 9, z: -11, w: 6, d: 4 },
    { x: 9, z: 4, w: 2, d: 2 }, // gerobak
    { x: 7, z: 7, w: 0.8, d: 0.8 }, // mandor
    { x: -6, z: 7, w: 0.4, d: 0.4 }, // papan
  ],
  interactables: [
    sign(-6, 7),
    ...digCells,
    {
      id: "foreman",
      label: "Bicara dengan mandor",
      x: 7,
      z: 7,
      radius: 1.8,
      action: { kind: "talk", npc: "Mandor", line: "Tiga bukti dikubur di sini. Kamu cuma punya 12 galian." },
    },
  ],
  Scene: () => (
    <>
      <Ground size={[34, 34]} color="#a77a52" />
      {/* tebing + mulut tambang */}
      <Box p={[-9, 2.5, -11]} s={[6, 5, 4]} c="#8b5e3c" />
      <Box p={[9, 2.5, -11]} s={[6, 5, 4]} c="#8b5e3c" />
      <Box p={[0, 4.2, -13]} s={[10, 1.6, 2]} c="#8b5e3c" />
      <Box p={[0, 1.7, -13.4]} s={[4, 3.4, 1.2]} c="#1a120c" />
      <Box p={[-2.1, 1.8, -12.6]} s={[0.3, 3.6, 0.3]} c="#5b3a22" />
      <Box p={[2.1, 1.8, -12.6]} s={[0.3, 3.6, 0.3]} c="#5b3a22" />
      <Box p={[0, 3.6, -12.6]} s={[4.6, 0.35, 0.35]} c="#5b3a22" />
      <Label p={[0, 5.6, -12]} text="OLD RUBY MINE" />
      {/* rel + gerobak */}
      <Box p={[9, 0.03, -2]} s={[1.4, 0.06, 18]} c="#5b3a22" cast={false} />
      <Box p={[9, 0.6, 4]} s={[1.6, 0.9, 1.8]} c="#6e6e74" />
      <MineGrid />
      <Npc x={7} z={7} color="#c0392b" name="Mandor" rot={-0.8} />
      <Signpost x={-6} z={7} label="Peta" />
      <Rock x={-12} z={3} s={1.5} c="#7d5a3c" />
      <Rock x={12} z={-5} s={1.1} c="#7d5a3c" />
      <Rock x={-11} z={10} s={0.9} c="#7d5a3c" />
      <pointLight position={[0, 2, -12]} color="#ff8c3a" intensity={6} distance={6} />
    </>
  ),
};

// ---------------------------------------------------------------- Willow Valley
export const NPCS = [
  { name: "Rusty", color: "#b5651d" },
  { name: "Ruby", color: "#9b2335" },
  { name: "Pebble", color: "#7a7a80" },
  { name: "Tibbs", color: "#3a6ea5" },
];

const valley: LocationDef = {
  sky: "#a9d1e6",
  fog: [25, 65],
  bounds: [16, 15],
  colliders: [
    building(-7, -7, 8, 6),
    { x: 8, z: -8, w: 6, d: 0.4 },
    { x: 7, z: -6.2, w: 7, d: 0.8 }, // barisan 4 NPC
    { x: 5, z: 7, w: 0.4, d: 0.4 }, // papan
  ],
  interactables: [
    sign(5, 7),
    {
      id: "lab",
      label: "Masuk lab Dr. Ada",
      x: -7,
      z: -3.2,
      radius: 1.8,
      action: {
        kind: "talk",
        npc: "Dr. Ada Quill",
        line: "Shadow Ink: bisa dihitung, tidak bisa dibaca. Ayo bongkar Fatwell.",
      },
    },
    ...NPCS.map((n, i) => ({
      id: `npc-${i}`,
      label: `Interogasi ${n.name}`,
      x: 4 + i * 2,
      z: -6.2,
      radius: 1.5,
      action: { kind: "talk" as const, npc: n.name, line: "(Interogasi terenkripsi disambung di THP06)" },
    })),
  ],
  Scene: () => (
    <>
      <Ground size={[38, 36]} color="#8fbf5f" />
      {/* lumbung = lab Ada di bawahnya */}
      <Building x={-7} z={-7} w={8} d={6} h={4.5} color="#a83232" name="LUMBUNG" />
      {/* ruang interogasi terbuka: pagar + 4 NPC */}
      <Box p={[8, 0.6, -8]} s={[6, 1.2, 0.2]} c="#c99a5b" />
      {NPCS.map((n, i) => (
        <Npc key={n.name} x={4 + i * 2} z={-6.2} color={n.color} name={n.name} />
      ))}
      <Label p={[7, 3.6, -8]} text="Ruang interogasi" small />
      <Tree x={-13} z={6} willow />
      <Tree x={12} z={8} willow />
      <Tree x={-7} z={11} willow />
      <Tree x={14} z={-12} />
      {/* sungai kecil */}
      <mesh position={[0, 0.02, 13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[38, 2.4]} />
        <meshStandardMaterial color="#3d8fb0" />
      </mesh>
      <Signpost x={5} z={7} label="Peta" />
    </>
  ),
};

export const LOCATION_DEFS: Record<LocationId, LocationDef> = { dusty, mine, valley };
