// Old Ruby Mine: petak galian (dipakai kontrak), kemah penambang, sungai emas, dan area peledakan.
import { Canary } from "../ActionObjects";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group } from "three";
import { CALLS, sfx, splash } from "../../audio/sound";
import { Phase } from "../../game/types";
import type { Person } from "../Character";
import type { Pet } from "../Critter";
import { burst, pulse, shake, since, splashAt } from "../fx";
import { useWorld, type Collider, type Interactable } from "../store";
import { buildBallotBox } from "../toon/cast";
import { flat, G } from "../toon/geo";
import * as P from "../toon/props";
import { DIG_HIT, digSwing } from "../toon/rig";
import * as B from "../toon/things";
import { along, callOut, doIt, Flame, inside, Moving, read, solids, spot, Static, toast } from "./kit";
import { CREEK, MINE_BUTTES, MINE_LAND, mineWild } from "./wild-mine";
import { buttes, explore } from "./wild-kit";

const PI = Math.PI;
const CELL = 1.6;
const GRID_ORIGIN: [number, number] = [-((6 - 1) * CELL) / 2, -6]; // pusat petak (0,0)
export const cellPos = (gx: number, gy: number): [number, number] => [GRID_ORIGIN[0] + gx * CELL, GRID_ORIGIN[1] + gy * CELL];

const digCells: Interactable[] = [];
for (let gy = 0; gy < 6; gy++)
  for (let gx = 0; gx < 6; gx++) {
    const [x, z] = cellPos(gx, gy);
    digCells.push({ id: `dig-${gx}-${gy}`, label: `Dig square (${gx},${gy})`, x, z, radius: 0.9, action: { kind: "dig", x: gx, y: gy } });
  }

/** dingin, hangat, panas, ketemu */
const HINT_COLORS = ["#4a9fd0", "#f0b33c", "#e2543a", "#4fae6a"];
const tileGeo = P.tile(CELL - 0.14);
const moundGeo = P.mound(CELL - 0.2);

/** Kotak suara yang muncul dari petak "ketemu". */
function Evidence() {
  const obj = useMemo(buildBallotBox, []);
  const ref = useRef<Group>(null);
  const born = useRef(-1);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    if (born.current < 0) born.current = t;
    const k = Math.min(1, (t - born.current) / 0.7);
    const pop = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; // sedikit melewati ukuran lalu kembali
    g.scale.setScalar(Math.max(0.01, pop));
    g.position.y = 0.22 + Math.sin(t * 2) * 0.06;
    g.rotation.y = t * 0.6;
  });
  return (
    <group ref={ref} position={[0, 0.2, 0]}>
      <primitive object={obj} dispose={null} />
    </group>
  );
}

/** Bongkahan tanah yang terlontar tiap kali cangkul mengenai petak. */
function Dirt() {
  const ref = useRef<Group>(null);
  const bits = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = i * 2.4;
        const out = 0.7 + ((i * 37) % 10) / 12;
        return { vx: Math.sin(a) * out, vz: Math.cos(a) * out, vy: 2.4 + ((i * 53) % 10) / 8, s: 0.05 + ((i * 29) % 10) / 160 };
      }),
    [],
  );
  useFrame(({ clock }) => {
    const c = digSwing(clock.elapsedTime);
    const u = ((c - DIG_HIT + 1) % 1) * 0.85; // detik sejak hantaman terakhir
    ref.current?.children.forEach((m, i) => {
      const b = bits[i];
      const y = 0.1 + b.vy * u - 5.5 * u * u;
      m.visible = y > 0;
      m.position.set(b.vx * u, y, b.vz * u);
      m.rotation.set(u * 9, u * 7, 0);
    });
  });
  return (
    <group ref={ref}>
      {bits.map((b, i) => (
        <mesh key={i} scale={b.s} material={flat(i % 3 ? "#8a5a3c" : "#6e4128")} castShadow>
          <dodecahedronGeometry />
        </mesh>
      ))}
    </group>
  );
}

function MineGrid() {
  const dug = useWorld((s) => s.dugCells);
  const hints = useWorld((s) => s.cellHints);
  const nearby = useWorld((s) => s.nearby);
  const digging = useWorld((s) => s.digging);
  return (
    <group dispose={null}>
      {Array.from({ length: 36 }, (_, i) => {
        const gx = i % 6;
        const gy = Math.floor(i / 6);
        const key = `${gx},${gy}`;
        const [x, z] = cellPos(gx, gy);
        const hint = hints[key];
        if (hint === undefined && !dug[key]) {
          const near = nearby?.id === `dig-${gx}-${gy}`;
          return (
            <mesh
              key={key}
              geometry={tileGeo}
              material={flat(near ? "#ffd166" : (gx + gy) % 2 ? "#a96a41" : "#985b36")}
              position={[x, near ? 0.06 : 0, z]}
              castShadow
              receiveShadow
            />
          );
        }
        return (
          <group key={key} position={[x, 0, z]}>
            <mesh geometry={moundGeo} material={flat(hint === undefined ? "#8a5a3c" : HINT_COLORS[hint])} castShadow receiveShadow />
            <mesh position={[0, 0.03, 0]} rotation={[-PI / 2, 0, 0]} material={flat("#3a2114", 1)} receiveShadow>
              <circleGeometry args={[0.5, 24]} />
            </mesh>
            {hint === 3 && <Evidence />}
            {digging === key && <Dirt />}
          </group>
        );
      })}
    </group>
  );
}

const ROCKS = [[-12, 1, 1.5], [12.6, -4.5, 1.3], [-11, 10.8, 1.2], [13.2, 8.4, 1], [4.6, 10, 0.5], [26, 20, 1.5], [-16.5, 23, 1.2], [24, -2, 1.1], [-27, 4, 1.4]];
const CACTI = [[14.6, 1.5, 1], [-16.6, 6.5, 1.3], [22, 8.4, 1.3], [-3, 24, 1.1], [25.5, 12, 0.9]];
const CRATES: [number, number, number][] = [[17.2, 14.6, 1], [18.4, 14.6, 2], [19.6, 14.6, 3]];
const TENTS: [number, number, number, string][] = [[2, 20.5, PI - 0.25, "#f2e2c0"], [7.2, 21.4, PI, "#e9b98a"], [12.2, 19.6, -2.5, "#cfd8c0"]];
const BLAST = { x: -12.5, z: 16.5 };
/** Sungai kecil yang mengalir ke arah kamera, di sisi barat. */
const STREAM = CREEK.map(([x, z]): [number, number] => [z, x]); // [z, x]

const colliders: Collider[] = [
  spot(0, -12.6, 12, 3), // mulut tambang
  ...[-1, 1].map(s => spot(s * 4.3, -10.55, 4.8, 1.65, 1.65)), // batu di samping rel
  spot(-9, -12, 8, 4.6), spot(9, -12, 8, 4.6), spot(-15, -11, 6, 4), spot(15.4, -11, 6, 4),
  spot(9, 4, 1.6, 1.9, 1.3), // gerobak
  spot(-7.2, -2, 0.75, 0.75, 0.9),
  spot(-10.9, 4.1, 0.9, 0.9, 1.75), spot(-9.9, 4.2, 0.7, 0.7, 0.7), // peti bertumpuk
  spot(-5.6, 3.6, 0.4), spot(5.6, 3.6, 0.4),
  spot(21.5, -4.5, 5, 6), // kantor
  ...TENTS.map(([x, z]) => spot(x, z, 2.3, 2.3)),
  spot(6.8, 16, 1.2, 1.2), spot(5.1, 15.4, 0.5, 1.6, 0.5), spot(8.4, 17, 0.6, 1.5, 0.5), // api unggun
  spot(-9, 12.6, 0.6, 0.5, 0.55), // detonator
  spot(BLAST.x, BLAST.z, 0.8),
  spot(-6.2, -6.6, 0.4), // sangkar
  ...CRATES.map(([x, z, n]) => spot(x, z, 0.94, 0.94, n * 0.98)),
  spot(16, 20.4, 1.9, 0.7, 0.58),
  ...solids(CACTI, 0.7), ...solids(ROCKS, 1.1, 0.62),
];

function buildMine(g: Group) {
  MINE_LAND.build(g);
  P.path(g, [[-3.4, 25.5], [-3, 14], [0, 6], [0, -11]], 9.8, "#d09a68");
  P.path(g, [[2, 13], [7, 16.5], [15, 17], [21, 4], [21.5, -1]], 2.4, "#d09a68", 0.018);
  P.mineEntrance(g);
  P.railsAndCart(g, 9, -9.4, 9.5, 4);
  P.lampPost(g, -5.6, 3.6);
  P.lampPost(g, 5.6, 3.6, PI);
  P.crate(g, -10.9, 4.1, 0.9);
  P.crate(g, -9.9, 4.2, 0.7, 0, 0.6);
  P.crate(g, -10.85, 4.1, 0.85, 0.88, 0.5);
  P.barrel(g, -7.2, -2);
  P.pickaxe(g, [-6.5, 0.02, -1.7], [0.1, 0.5, 0.42]);
  P.pickaxe(g, [8.1, 0, 7.5], [0, 0.4, -0.22]);
  for (const [x, z, s] of [[-4.9, -9.3, 0.3], [-5.4, -9.0, 0.2], [5.0, -9.2, 0.26], [11.6, -8.2, 0.34], [-12, -7.6, 0.3], [-11.6, -7.3, 0.18], [-26, 9, 0.4], [-25.5, 9.6, 0.25]]) P.gem(g, [x, s * 0.7, z], s, [0.2, x, 0.25]);
  ROCKS.forEach(([x, z, s], i) => P.rock(g, x, z, s, i % 2 ? "#a96d46" : "#b5794f"));
  for (const [x, z, s] of CACTI) P.cactus(g, x, z, s);
  buttes(g, MINE_BUTTES, "#c97650", "#dd9468");
  P.grass(g, 80, [-30, 30, -9, 28], "#b79a52", (x, z) => (Math.abs(x) < 5.6 && z < 14) || inside(colliders, x, z, 1) || Math.abs(x - 9) < 1.4 || Math.abs(x - along(STREAM, z)) < 2.4, 9, MINE_LAND.at);
}
function buildCamp(g: Group) {
  for (const [x, z, r, c] of TENTS) B.tent(g, x, z, r, c);
  B.firepit(g, 6.8, 16);
  B.log(g, 5.1, 15.4, PI / 2);
  B.log(g, 8.4, 17, PI / 2 - 0.3);
  P.building(g, { x: 21.5, z: -4.5, w: 6, d: 5, h: 3.6, wall: "#b98a62", trim: "#fff0d0", door: "#4f6280", name: "ASSAY OFFICE", top: "step" });
  B.crateStairs(g, CRATES);
  B.trough(g, 16, 20.4);
  P.lampPost(g, 12.6, 14.6, PI);
  B.cage(g, -6.2, -6.6);
  B.detonator(g, -9, 12.6, -0.3);
  P.barrel(g, -8.0, 12.2, 0.8);
  P.signBoard(G(g, [BLAST.x, 0, BLAST.z - 1.6], [0, PI, 0]), "KEEP OUT. MOSTLY.", 2.2, [0, 1.9, 0]);
  for (const s of [-1, 1]) P.post(g, BLAST.x + s * 1.2, BLAST.z - 1.5, 2.2);
  // aliran emas
  P.river(g, CREEK, 2.6);
  for (const [z, s] of [[-2, 0.5], [3.5, 0.35], [9, 0.55], [15, 0.4], [21, 0.5]]) P.rock(g, along(STREAM, z) + (z % 2 ? 1.5 : -1.5), z, s, "#b9b8ae");
}

/** Tumpukan TNT yang hilang setelah diledakkan, lalu diisi lagi. */
const tnt = () => {
  const g = new Group();
  B.tntPile(g, 0, 0);
  return g;
};
let boomBusy = false;
function blast() {
  if (boomBusy) return;
  boomBusy = true;
  pulse("plunger");
  sfx("click", 0.7);
  [0, 1, 2].forEach((i) => setTimeout(() => sfx("tick", 1.2), 250 + i * 260));
  setTimeout(() => {
    sfx("boom");
    shake();
    pulse("blast");
    burst({ ...BLAST, y: 0.6, color: ["#ffd257", "#ff8a3c", "#fff3dc"], n: 30, speed: 4, up: 7, size: 0.2, life: 1 });
    burst({ ...BLAST, y: 0.4, color: ["#8a5a3c", "#b5794f", "#6e4128"], n: 40, speed: 3.4, up: 8.5, size: 0.17, life: 1.5 });
    toast("BOOM! No evidence there. Plenty of noise, though.");
    setTimeout(() => (boomBusy = false), 3500);
  }, 1150);
}
const PANNED = [
  "You swirl the pan. Mud. Very good mud.",
  "Something shiny! It is a button. Not the kid, an actual button.",
  "Gold! No, wait. It is corn.",
  "A tiny ruby! You toss it back. You are a detective, not a thief.",
  "A fish looks at you with disappointment.",
];
let pan = 0;

const people: Person[] = [
  {
    id: "foreman", who: "mandor", name: "Foreman", x: 7, z: 7, rot: -0.8,
    lines: (p) =>
      p === Phase.Digging
        ? ["Three pieces of evidence are buried in this field. You only get 12 digs.", "Blue ground is cold, orange is warm, red is hot. The ground tells only you. I cannot see the answer myself!"]
        : p === Phase.None
          ? ["Field's closed until somebody opens a case.", "Walk around! Just keep away from the red plunger. Everybody presses the red plunger."]
          : ["You dug my field into a cheese, detective. But you found what you needed."],
  },
  {
    id: "nugget", who: "nugget", name: "Nugget", x: -18, z: 10.5, rot: -1.5,
    lines: ["Forty years I've panned this creek! Forty years!", "Found a boot, a spoon, and half a ballot. It said “Maize”. The other half was ash.", "Give the pan a swirl, hat fella. Luck is free."],
  },
  {
    id: "flint", who: "flint", name: "Flint", x: 13.6, z: -5.8, rot: 2.6, pose: "dig",
    lines: ["Clink, clink, clink. That's the whole job.", "The night of the fire I saw a man with one eye carry a box in here. He left without it."],
  },
];
const pets: Pet[] = [
  { id: "donkey", kind: "donkey", x: 14.6, z: 17.8, roam: 2.5, pet: ["Pet Dynamite the donkey", "Dynamite is calm. The name is a joke. Probably."] },
  { id: "camp-dog", kind: "dog", x: 4, z: 14.6, roam: 4, follow: true, pet: ["Pet Rubble the dog", "Rubble wants to dig too. He is following you!"] },
  { id: "rabbit-1", kind: "rabbit", x: 23, z: 17, roam: 4 },
  { id: "rabbit-2", kind: "rabbit", x: -25, z: 14, roam: 3 },
  { id: "crow-m", kind: "crow", x: 17, z: 4, roam: 3 },
  { id: "crow-n", kind: "crow", x: -15, z: 1, roam: 2 },
];

export const mine = explore({
  sky: ["#e88f6b", "#ffd9a3"],
  fog: [48, 160],
  sun: "#ffdcae",
  view: [6.3, 8.2], // lebih tinggi supaya petak galian di depan Kotak terlihat
  dust: "#d9a878",
  colliders,
  people,
  pets,
  flocks: [
    { kind: "bat", n: 6, x: 0, z: -8.5, y: 4.6, r: 4.5, speed: 0.9, call: "bat" },
    { kind: "vulture", n: 2, x: 12, z: 8, y: 17, r: 14, speed: 0.22 },
  ],
  interactables: [
    ...digCells,
    doIt("tnt", "Press the red plunger", -9, 12.6, blast, 1.7),
    doIt("pan", "Pan for gold", along(STREAM, 8.5) + 1.8, 8.5, () => {
      splash();
      splashAt(along(STREAM, 8.5) + 0.9, 8.5);
      toast(PANNED[pan++ % PANNED.length]);
    }, 1.7),
    doIt("canary", "Whistle to the canary", -6.2, -6.2, () => {
      pulse("canary");
      CALLS.bird(1);
      setTimeout(() => CALLS.bird(1), 500);
      burst({ x: -5.7, y: 2, z: -6.6, color: ["#ffd84f"], n: 5, speed: 0.4, up: 1.2, gravity: 1, life: 1 });
      toast("Tweet! The canary is fine, so the air is fine.");
    }, 1.4),
    doIt("assay", "Knock at the assay office", 21.5, -0.9, () => (sfx("knock"), callOut("mandor", "Assay office", "We weigh gold. We do not weigh votes. Go away.")), 1.6),
    read("mine-fire", "Listen at the campfire", 6.8, 16, ["The miners sing a song about a Governor who counted to nine hundred. It has nine hundred verses."], 2),
  ],
  Scene: () => (
    <>
      <Static id="mine" build={buildMine} />
      <Static id="mine-camp" build={buildCamp} />
      <Canary/>
      <MineGrid />
      <Flame x={6.8} z={16} />
      <Moving make={B.plunger} at={[-9, 0.52, 12.6]} move={(o) => (o.position.y = 0.52 - 0.32 * Math.max(0, 1 - since("plunger") / 2.5))} />
      <Moving make={tnt} at={[BLAST.x, 0, BLAST.z]} move={(o) => (o.visible = since("blast") > 3.4)} />
      <pointLight position={[0, 2.2, -9.4]} color="#ff9a4a" intensity={14} distance={9} />
    </>
  ),
}, mineWild);
