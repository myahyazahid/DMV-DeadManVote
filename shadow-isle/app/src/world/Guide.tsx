// Penunjuk jalan: panah memantul di atas tujuan bab saat ini, dan peta kecil di sudut layar.
import { waypoint } from "../menu/waypoint";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group } from "three";
import { useGame } from "../game/store";
import { mission } from "../game/mission";
import { Phase } from "../game/types";
import { book } from "./casebook";
import { BALLOTS, useBallots } from "./ballots";
import { nearbyDog } from "./BallotDog";
import { usePlaces } from "./discover";
import { LOCATION_DEFS } from "./locations";
import type { LocationDef } from "./places/kit";
import { playerPos, useWorld, type LocationId } from "./store";
import { M, bake, glow, lathe } from "./toon/geo";

type Goal = { at: LocationId; x: number; z: number; field?: boolean };
const atField = (goal: Goal) => goal.field && Math.hypot(playerPos.x - goal.x, playerPos.z - goal.z) < 10;
const of = (at: LocationId, id: string): Goal => {
  const i = LOCATION_DEFS[at].interactables.find((q) => q.id === id)!;
  return { at, x: i.x, z: i.z };
};
/** Tujuan bab saat ini. Di tempat lain, tujuannya loket perjalanan. */
export function useGoal(global = false): Goal | null {
  const cs = useGame((s) => s.cs);
  const evidence = useGame((s) => s.evidence);
  const clues = useGame(s => s.known.clues);
  const tail = book(s => s.tail);
  const here = useWorld((s) => s.location);
  return useMemo(() => {
    const { area, target } = mission(cs, evidence);
    if (!area || !target) return null;
    if (!global && area !== here) return of(here, "station");
    if (target === "field") return { at: area, x: 0, z: -2, field: true };
    if (target === "suspects") {
      const available = [0, 1, 2, 3].filter(i => i !== tail);
      const next = available.find(i => !clues.some(c => c.npc === i)) ?? available[0];
      return of(area, "npc-" + next);
    }
    return of(area, target);
  }, [cs, evidence, clues, tail, here, global]);
}

export function Beacon() {
  const goal = useGoal();
  const arrow = useMemo(() => {
    const g = new Group();
    M(g, lathe([[0, 0], [0.42, 0.55], [0.4, 0.62], [0.17, 0.62], [0.17, 1.15], [0, 1.15]], { curve: false, seg: 4 }), glow("#ffc93c")).castShadow = false;
    return bake(g);
  }, []);
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !goal) return;
    const near = Math.hypot(playerPos.x - goal.x, playerPos.z - goal.z);
    ref.current.visible = near > 2.4 && !atField(goal);
    ref.current.position.set(goal.x, 3.5 + Math.abs(Math.sin(clock.elapsedTime * 2.6)) * 0.5, goal.z);
    ref.current.rotation.y = clock.elapsedTime * 1.5;
    ref.current.scale.setScalar(Math.max(0.8, Math.min(2.2, near / 12)));
  });
  return (
    <group ref={ref} visible={!!goal}>
      <primitive object={arrow} dispose={null} />
    </group>
  );
}

const W = 140;
const H = 140;
const K = 2.6; // piksel per meter
/** Peta kecil di sekitar pemain: bangunan, air, jalan, tokoh (titik putih), hewan (titik cokelat), tujuan (kuning), dan tempat yang belum ditemukan (?). */
export function Minimap() {
  const here = useWorld((s) => s.location);
  const offer = useGame(s => s.cs?.phase === Phase.Finale && !s.cs.bribeTaken && !s.known.bribeDeclined);
  const goal = useGoal();
  const found = useBallots((s) => s.found);
  const places = usePlaces((s) => s.found);
  const canvas = useRef<HTMLCanvasElement>(null);
  const def = LOCATION_DEFS[here];
  const base = useMemo(() => drawBase(def), [def]);
  useEffect(() => {
    const cv = canvas.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const r = Math.min(2, devicePixelRatio);
    cv.width = W * r;
    cv.height = H * r;
    const [x0, , z0, z1] = def.bounds;
    const sea = def.land.at(40, z1 + 12) < -1; // laut lepas di luar batas jelajah
    const X = (x: number) => W / 2 + (x - playerPos.x) * K;
    const Z = (z: number) => H / 2 + (z - playerPos.z) * K;
    const dot = (px: number, pz: number, s: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(px, pz, s, 0, 7);
      c.fill();
    };
    /** Titik di luar peta kecil digeser ke tepinya, jadi arahnya tetap terlihat. */
    const edge = (x: number, z: number): [number, number] => {
      const [dx, dz] = [X(x) - W / 2, Z(z) - H / 2];
      const k = Math.min(1, (W / 2 - 11) / (Math.hypot(dx, dz) || 1));
      return [W / 2 + dx * k, H / 2 + dz * k];
    };
    const people = new Set(def.people.map((p) => p.id));
    const pets = new Set(def.pets.map((p) => p.id));
    const draw = () => {
      if (document.hidden || !cv.offsetWidth || useGame.getState().panel) return;
      c.setTransform(r, 0, 0, r, 0, 0);
      c.clearRect(0, 0, W, H);
      if (sea) {
        c.fillStyle = "#3f93ad";
        c.fillRect(0, Z(3), W, H * 2);
      }
      c.drawImage(base, X(x0), Z(z0), base.width / 2, base.height / 2);
      for (const i of def.interactables) {
        if (pets.has(i.id)) dot(X(i.x), Z(i.z), 1.8, "#5a3a24");
        else if (people.has(i.id) || i.id.startsWith("npc-") || i.id === "lab") {
          dot(X(i.x), Z(i.z), 3.4, "#3a2318");
          dot(X(i.x), Z(i.z), 2.3, "#fff9ec");
        }
      }
      // surat suara yang sudah dekat ikut terlihat
      const dog = nearbyDog();
      if (dog) dot(X(dog.x), Z(dog.z), 2.2, "#79411d");
      for (const q of BALLOTS[here]) if (!found.includes(q.id) && Math.hypot(q.at[0] - playerPos.x, q.at[2] - playerPos.z) < 9) dot(X(q.at[0]), Z(q.at[2]), 2.6, "#7a35ff");
      c.font = '700 11px "Trebuchet MS", "Segoe UI", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (const l of def.landmarks) {
        const known = places.includes(l.id);
        if (known && (Math.abs(X(l.x) - W / 2) > W / 2 || Math.abs(Z(l.z) - H / 2) > H / 2)) continue;
        const [px, pz] = edge(l.x, l.z);
        dot(px, pz, 7.5, known ? "#1f7a6e" : "#3a2318");
        c.fillStyle = "#fff9ec";
        c.fillText(known ? "★" : "?", px, pz + 0.5);
      }
      if (offer && here === "dusty") {
        const saloon = of("dusty", "saloon");
        dot(X(saloon.x), Z(saloon.z), 4, "#175184");
        dot(X(saloon.x), Z(saloon.z), 2.8, "#a8dcff");
      }
      const pin=waypoint.getState().pin;
      if(pin?.at===here){
        const [x,y]=edge(pin.x,pin.z);
        dot(x,y,5,"#fff4db");dot(x,y,3.8,"#9040cb");
      }
      if (goal && !atField(goal)) {
        const [px, pz] = edge(goal.x, goal.z);
        const s = Math.sin(performance.now() / 220) * 1.2;
        dot(px, pz, 4.5 + s, "#3a2318");
        dot(px, pz, 3.2 + s, "#ffc93c");
      }
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(Math.PI - playerPos.facing);
      c.beginPath();
      c.moveTo(0, -7);
      c.lineTo(5, 5);
      c.lineTo(0, 2.4);
      c.lineTo(-5, 5);
      c.closePath();
      c.fillStyle = "#d8402f";
      c.strokeStyle = "#fff9ec";
      c.lineWidth = 1.6;
      c.stroke();
      c.fill();
      c.restore();
    };
    draw();
    const id = setInterval(draw, 90);
    return () => clearInterval(id);
  }, [def, goal, here, found, places, base, offer]);
  return <canvas ref={canvas} className={`minimap ${here}`} aria-label="Small map of this place" role="img" />;
}
/** Bagian peta yang tidak berubah, digambar sekali dengan kerapatan dua kali. */
export function drawBase(def: LocationDef) {
  const [x0, x1, z0, z1] = def.bounds;
  const cv = document.createElement("canvas");
  cv.width = (x1 - x0) * K * 2;
  cv.height = (z1 - z0) * K * 2;
  const b = cv.getContext("2d")!;
  b.scale(K * 2, K * 2);
  b.translate(-x0, -z0);
  b.strokeStyle = "#fff3d0a0";
  b.lineWidth = 2.6;
  b.lineCap = b.lineJoin = "round";
  for (const t of def.land.spec.trails) {
    b.beginPath();
    t.forEach(([x, z]) => b.lineTo(x, z));
    b.stroke();
  }
  // bukit terlihat lebih gelap, air biru
  const tiny = document.createElement("canvas"); // satu piksel per meter, lalu diperbesar halus
  tiny.width = x1 - x0;
  tiny.height = Math.ceil(z1 - z0);
  const t = tiny.getContext("2d")!;
  for (let x = x0; x < x1; x += 1)
    for (let z = z0; z < z1; z += 1) {
      const wet = def.water?.(x + 0.5, z + 0.5);
      const y = wet ? 0 : def.land.at(x + 0.5, z + 0.5);
      if (!wet && y < 1.5) continue;
      t.fillStyle = wet ? "#5fb4cf" : `rgba(70,45,20,${Math.min(0.34, (y - 1.5) * 0.03)})`;
      t.fillRect(x - x0, z - z0, 1, 1);
    }
  b.drawImage(tiny, x0, z0);
  for (const q of def.colliders) {
    if (q.w * q.d < 0.1) continue;
    const deep = q.w > 40; // laut dalam di kiri kanan dermaga
    const plant = q.w * q.d < 3 && q.h === undefined && Math.hypot(q.x, q.z) > 34;
    b.fillStyle = deep ? "#3f93ad" : plant ? "#4a7a3cb0" : q.h ? "#b98a5c" : "#8a5a3c";
    b.beginPath();
    b.roundRect(q.x - q.w / 2, q.z - q.d / 2, q.w, q.d, deep ? 0 : 0.6);
    b.fill();
  }
  return cv;
}
