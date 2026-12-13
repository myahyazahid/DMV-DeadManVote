// Foggy Pier: dermaga yang tidak pernah jadi, mercusuar, dan kampung nelayan. Bagian intinya juga latar cutscene.
import { cargo, festival } from "../toon/zama";
import { useMemo } from "react";
import * as T from "three";
import { CALLS, foghorn, sfx, splash } from "../../audio/sound";
import { Phase } from "../../game/types";
import type { Person } from "../Character";
import type { Pet } from "../Critter";
import { burst, pulse, since, splashAt } from "../fx";
import type { Collider } from "../store";
import { G, M, bake, flat, lathe, noCast, box, cylinder } from "../toon/geo";
import * as P from "../toon/props";
import * as B from "../toon/things";
import { callOut, doIt, Flame, Moving, read, solids, trunks, spot, Static, toast } from "./kit";
import { onDock, PIER_BUTTES, PIER_LAND, pierWild, shore } from "./wild-pier";
import { buttes, explore } from "./wild-kit";

const PI = Math.PI;

const TREES = [[-11, -8, 1.3], [12, -9, 1.4], [-18, -12, 1.5], [20, -13, 1.5], [5, -15, 1.2], [-27, -15, 1.4], [28, -8, 1.3], [-3, -17.5, 1.3]];
const ROCKS = [[-8, 1.4, 1.2], [9.5, 1.2, 1.4], [-14, 0.6, 1.8], [15, 1, 1.6]];
const EXTRA_ROCKS = [[-27.5, -2, 1.8], [-18.6, -1, 1.2], [27.5, 0.4, 1.7], [23.4, -15.6, 1.2]];

/** Pantai di belakang (z < 0), laut di depan, dermaga menjorok ke +z. Permukaan tanahnya dari wild-pier.tsx. */
export function buildPier(g: T.Group) {
  PIER_LAND.build(g);
  noCast(M(g, new T.PlaneGeometry(420, 260).rotateX(-PI / 2), flat("#3f93ad", 0.35), [0, -0.3, 129.4]));
  for (let i = 0; i < 16; i++) noCast(M(g, box(1.6 + (i % 3) * 0.8, 0.03, 0.09, 0.015), flat("#dff3f2", 0.8), [Math.sin(i * 4.1) * 22, -0.28, 5 + ((i * 5.3) % 24)]));
  // dermaga: papan rapi di pangkal, bolong-bolong di ujung (tidak pernah jadi)
  for (let i = 0; i < 24; i++) {
    if (i > 17 && i % 3 === 1) continue;
    M(g, box(2.6, 0.1, 0.5, 0.03), flat(["#c98f56", "#bb8148", "#d19a62"][i % 3]), [0, 0.02, 1.4 + i * 0.55], [0, i > 17 ? Math.sin(i * 3) * 0.07 : 0, 0]);
  }
  for (const z of [2, 5, 8, 11, 14]) for (const s of [-1, 1]) M(g, lathe([[0, -0.8], [0.15, -0.8], [0.13, 0.6], [0.06, 0.72], [0, 0.72]], { seg: 12, n: 10 }), flat("#7a4a2b"), [s * 1.35, 0, z]);
  // Gerbang dermaga
  for (const s of [-1, 1]) P.post(g, s * 3.3, -1.6, 4.2);
  P.bunting(g, [-3.3, 4.2, -1.6], [-9, 2.8, -3.4], 0.4);
  P.bunting(g, [3.3, 4.2, -1.6], [9, 2.8, -3.4], 0.4);
  cargo(g);
  P.crate(g, -3.4, 0, 0.9);
  P.crate(g, -4.3, -0.4, 0.75);
  P.crate(g, -3.5, 0.05, 0.6, 0.9, 0.7);
  P.barrel(g, 3.5, 0.2);
  P.barrel(g, 4.3, -0.3, 0.85);
  P.lampPost(g, -2.2, 0.7);
  P.lampPost(g, 2.2, 0.7, PI);
  for (const [x, z, s] of ROCKS) P.rock(g, x, z, s, "#a39a8c");
  for (const [x, z, s] of TREES) P.tree(g, x, z, { s, leaf: "#6fa85a" });
  buttes(g, PIER_BUTTES, "#dc9768", "#ecb283");
}
export function pierGate(g: T.Group, counted: boolean) {
  if (counted) {
    P.signBoard(g, "ZAMA FHE", 6.4, [0, 3.5, -1.5], { ink: "#ffda84", bg: "#21514e", edge: "#7f4c2d" });
    festival(g, true);
  } else {
    P.signBoard(g, "FATWELL: STABLE. SAFE. FOREVER.", 6.4, [0, 3.5, -1.5], { ink: "#fff3d6", bg: "#b3263e", edge: "#7a1a2a" });
  }
}

export function PierGate({ counted }: { counted: boolean }) {
  return <Static id={counted ? "pier-counted" : "pier-campaign"} build={g => pierGate(g, counted)} copy />;
}

function buildVillage(g: T.Group) {
  P.path(g, [[0, 1], [0, -6], [0, -18.5]], 2.6, "#dcb987", 0.014);
  P.path(g, [[-26, -7], [-10, -5], [0, -5.4], [12, -5], [27, -11]], 2.2, "#dcb987", 0.016);
  P.signBoard(G(g, [0, 0, -1.72], [0, PI, 0]), "WELCOME TO FOGGY PIER", 6.4, [0, 3.5, 0], { ink: "#fff3d6", bg: "#2f5a6b", edge: "#1c3a48" });
  B.lighthouse(g, -22.5, -7.5);
  P.building(g, { x: 14.5, z: -13.4, w: 5.4, d: 4.4, h: 3.4, wall: "#8fb3bd", trim: "#fff6e6", door: "#cf4636", name: "BAIT & TACKLE", top: "step", awning: ["#2f5a6b", "#fff3dc"] });
  P.building(g, { x: -9, z: -14.4, w: 5.4, d: 4.4, h: 3.4, wall: "#e0927a", trim: "#fff6e6", door: "#2f5a6b", name: "NET LOFT", top: "bell", flowers: "#ffd166" });
  B.netRack(g, 8.6, -7.6, -0.2);
  B.netRack(g, 11.6, -1.8, 0.3);
  B.telescope(g, -17.2, -2.6, 0.2);

  B.firepit(g, 21.4, -6.4);
  B.log(g, 21.4, -8.3, 0.1);
  B.log(g, 23.3, -6, PI / 2);
  // perahu tua terbalik dan peti untuk dipanjat
  const hull = B.rowboat("#b8452f");
  hull.position.set(-6.8, 0.62, -3.4);
  hull.rotation.set(0, 0.5, PI);
  g.add(hull);
  P.crate(g, -5.1, 0.3, 0.9, 0, 0.3);
  P.barrel(g, 17.4, -9.8);
  P.barrel(g, 18.3, -10, 0.85);
  P.crate(g, 10.8, -10.4, 0.85);
  B.billboard(g, 24.6, -16.6, -0.25, "NEW PIER SOON", "PROMISED IN 1869");
  P.fence(g, [-1.25, 11.75], [1.25, 11.75], "#cf4636");
  P.signBoard(G(g, [0, 0, 11.7], [0, PI, 0]), "END OF BUDGET", 1.7, [0, 1.25, 0]);
  EXTRA_ROCKS.forEach(([x, z, s]) => P.rock(g, x, z, s, "#a39a8c"));
  P.grass(g, 70, [-30, 30, -20, -8], "#a9b45c", (x, z) => Math.abs(x) < 2 || Math.hypot(x + 22.5, z + 7.5) < 3 || Math.abs(z + 6) < 1.6, 8, PIER_LAND.at);
}

const colliders: Collider[] = [
  spot(0, 12.6, 4, 1.6),
  spot(-3.3, -1.6, 0.3), spot(3.3, -1.6, 0.3), spot(-2.2, 0.7, 0.35), spot(2.2, 0.7, 0.35),
  spot(-3.4, 0, 0.88, 0.88, 0.9), spot(-3.5, 0.05, 0.6, 0.6, 1.5), spot(-4.3, -0.4, 0.75, 0.75, 0.75), spot(-5.1, 0.3, 0.88, 0.88, 0.9),
  spot(3.5, 0.2, 0.75, 0.75, 0.9), spot(4.3, -0.3, 0.65, 0.65, 0.76),
  spot(-22.5, -7.5, 3.3), // mercusuar
  spot(14.5, -13.4, 5.4, 4.4), spot(-9, -14.4, 5.4, 4.4),
  spot(8.6, -7.6, 2.5, 0.4), spot(11.6, -1.8, 2.4, 0.7),
  spot(-17.2, -2.6, 0.6),
  spot(21.4, -6.4, 1.2, 1.2), spot(21.4, -8.3, 1.6, 0.5, 0.5), spot(23.3, -6, 0.5, 1.6, 0.5),
  spot(-6.8, -3.4, 1.5, 2.6, 0.8),
  spot(17.4, -9.8, 0.75, 0.75, 0.9), spot(18.3, -10, 0.65, 0.65, 0.76), spot(10.8, -10.4, 0.82, 0.82, 0.85),
  spot(24.6, -16.6, 4.2, 1.2),
  ...trunks(TREES, 0.7), ...solids(ROCKS, 1.1, 0.62), ...solids(EXTRA_ROCKS, 1.1, 0.62),
];

/** Kilau ombak kecil yang naik turun di tepi pantai. */
function Waves() {
  const mat = useMemo(() => new T.MeshStandardMaterial({ color: "#f4fbfb", roughness: 0.8, transparent: true }), []);
  const make = useMemo(
    () => () => {
      const pts = Array.from({ length: 180 }, (_, i) => new T.Vector3(-90 + i, 0, shore(-90 + i)));
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 420, 0.14, 4).scale(1, 0.25, 1);
      return new T.Mesh(g, mat);
    },
    [mat],
  );
  return <Moving make={make} at={[0, -0.24, 0.2]} move={(o, t) => ((o.position.z = 0.25 + Math.sin(t * 0.9) * 0.45), (mat.opacity = 0.45 + 0.4 * Math.sin(t * 0.9 + 0.8)))} />;
}
const redBoat = () => B.rowboat("#cf4636");
const blueBoat = () => B.rowboat("#2f5a6b");
const bob = (seed: number) => (o: T.Object3D, t: number) => {
  o.position.y = -0.36 + Math.sin(t * 1.1 + seed) * 0.06;
  o.rotation.z = Math.sin(t * 0.9 + seed) * 0.05;
  o.rotation.y = seed + Math.sin(t * 0.3 + seed) * 0.08;
};
/** Sinar mercusuar: dua kerucut cahaya yang berputar. */
const beam = () => {
  const g = new T.Group();
  const m = new T.MeshBasicMaterial({ color: "#fff0b8", transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, fog: false });
  for (const s of [-1, 1]) {
    const c = new T.Mesh(cylinder(0.3, 2.2, 15, 18, 1, true), m);
    c.rotation.z = (s * PI) / 2;
    c.position.x = -s * 7.8;
    g.add(c);
  }
  return bake(g);
};

import { performanceState } from "../actions";

const letter=()=>{
  const g=new T.Group();
  B.bottle(g,0,0);
  return g;
};
import {Float,castLine} from "../Leisure";

const people: Person[] = [
  {
    id: "brine", who: "brine", name: "Captain Brine", x: 4.6, z: -3, rot: -0.9,
    lines: (p) => [
      "Ahoy! This pier was paid for three times, and built two thirds of once.",
      p === Phase.None
        ? "New here? Press Start Case, then follow the bouncing arrow. Even my ship does that."
        : p >= Phase.Voted
          ? "I have sailed forty years, and I never saw a Governor look so small."
          : "The night of the fire a boat left without lights. I logged it. The Governor borrowed my log, and lost it.",
    ],
  },
  {
    id: "coral", who: "coral", name: "Coral", x: 9, z: -5.8, path: [[9, -5.6], [4.4, -6.8], [-4.2, -6.4], [-12, -4], [-3, -5], [6, -4.4]],
    lines: ["Fish don't lie. They don't talk, but it still counts.", "Want to fish? Walk to the end of the pier. Want a secret? Jump on the crates by the pier."],
  },
];
const pets: Pet[] = [
  { id: "seal", kind: "seal", x: -11.6, z: -0.6, roam: 1.2, pet: ["Pet Admiral the seal", "Arf! Admiral demands a fish, then a salute."] },
  ...[[-6, 0.2], [7, 0.4], [12.6, -0.4], [20.6, 0.2], [-20, -2.6]].map(([x, z], i): Pet => ({ id: `crab-${i}`, kind: "crab", x, z, roam: 2.4 })),
  ...[[6.2, -1], [1.4, -3.6], [-13, -3], [17, -3.4], [0.6, 6.4]].map(([x, z], i): Pet => ({ id: `gull-${i}`, kind: "gull", x, z, roam: 2 })),
  { id: "cat-p", kind: "cat", x: 9.6, z: -8.8, roam: 2, pet: ["Pet Sardine the cat", "Sardine smells like her name."] },
  { id: "hen-p", kind: "hen", x: -6, z: -11, roam: 2.4 },
];

import {useGame} from "../../game/store";
function Repairs(){
 const cs=useGame(s=>s.cs);
 if(!cs?.electionRecorded)return <PierGate counted={false}/>;
 const built=cs.maizeVotes>cs.fatwellVotes;
 return <><PierGate counted/><Static id={"dock-election-"+built} build={g=>{
   if(built){
     for(let i=0;i<8;i++)M(g, box(3,.15,.44),flat("#bd8655"),[0,-.08,12.2+i*.46]);
   }else B.billboard(g,5,-1,-.6,"FATWELL","Future site of the future pier");
 }}/></>;
}
export const pier = explore({
  sky: ["#8ec4d8", "#ffe9cc"],
  fog: [44, 160],
  sun: "#ffecd0",
  view: [3.4, 8.4],
  dust: "#ecd9ae",
  water: (x, z) => z > shore(x) - 0.2 && !onDock(x, z),
  colliders,
  people,
  pets,
  flocks: [
    { kind: "flyingGull", n: 5, x: 0, z: 6, y: 8, r: 14, speed: 0.4, call: "gull" },
    { kind: "flyingGull", n: 3, x: -20, z: -4, y: 13, r: 8, speed: 0.35 },
  ],
  interactables: [
    doIt("fish", "Cast a fishing line", 0.6, 9.4, castLine, 1.9),
    doIt("foghorn", "Sound the foghorn", -20.9, -5.4, () => {
      pulse("beam");
      foghorn();
      setTimeout(() => CALLS.gull(1), 900);
      toast("HOOONK! Every gull on the island files a complaint.");
    }, 2),
    read("telescope", "Look through the telescope", -17.2, -2.6, [
      "You see Fatwell's mansion. It has a pier. A finished one.",
      "You see forty chimneys, and forty ballots drying on a line. Interesting.",
    ], 1.7),
    doIt("bottle", "Open the message in a bottle", 18.6, 0.6, () => {
      sfx("page");
      burst({ x: 18.6, y: 0.5, z: 0.6, color: ["#fff6df"], n: 6, up: 1.8 });
      toast("“To whoever reads this: please vote. Also, please send a boat.”");
    }, 1.6),
    doIt("bait", "Knock at Bait & Tackle", 14.5, -10.3, () => (sfx("knock"), callOut("coral", "Bait & Tackle", "Gone fishing.")), 1.6),
    doIt("loft", "Knock at the net loft", -9, -11.3, () => (sfx("knock"), toast("Something inside goes “arf”.")), 1.6),
    read("pier-end", "Read the sign", 0, 11, ["END OF BUDGET. The other third of this pier is a very nice carriage."], 1.2),
    read("pier-fire", "Warm your hands", 21.4, -6.4, ["Driftwood burns blue and green. The sea does not care who wins. Lucky sea."], 2),
  ],
  Scene: () => (
    <>
      <Moving make={letter} at={[18.6,0,.6]} move={o=>{
        const a=performanceState.current;
        o.visible=a?.id!=="bottle" || a.time<.38 || a.time>a.duration-.2;
      }}/>
      <Float/>
      <Repairs/>
      <Static id="pier" build={buildPier} />
      <Static id="pier-village" build={buildVillage} />
      <Waves />
      <Moving make={B.ship} at={[10.8, 0, 15.5]} move={(o, t) => ((o.position.y = Math.sin(t * 0.8) * 0.12), (o.rotation.z = Math.sin(t * 0.6) * 0.03))} />
      <Moving make={redBoat} at={[-2.6, -0.36, 7]} move={bob(0.3)} />
      <Moving make={blueBoat} at={[-7.4, -0.36, 5.4]} move={bob(1.7)} />
      <Moving make={beam} at={[-22.5, 10.4, -7.5]} move={(o, _, dt) => (o.rotation.y += dt * (0.5 + 2.5 * Math.max(0, 1 - since("beam") / 4)))} />
      <Flame x={21.4} z={-6.4} />
    </>
  ),
}, pierWild);
