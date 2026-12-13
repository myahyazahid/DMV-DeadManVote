// Hewan yang hidup sendiri: merumput, jalan-jalan, kabur, datang saat diberi makan, dan bersuara.
import { useCutscene } from "../cutscene/store";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group } from "three";
import { CALLS, type Call } from "../audio/sound";
import { turn } from "./Character";
import { hearts, pulse, since } from "./fx";
import { blocked } from "./ground";
import type { LocationDef } from "./places/kit";
import { playerPos, useWorld, type Interactable } from "./store";
import {detailRange} from "./quality";
import {rough} from "./Weather";
import { performanceState } from "./actions";
import { animateBeast, buildBeast, type BeastId } from "./toon/animals";

type Temper = {
  call?: Call;
  walk: number;
  flee?: number;
  hop?: boolean;
  /** burung kecil: terbang menjauh, lalu kembali */
  fly?: boolean;
  /** pengunyah/pematuk */
  graze?: boolean;
  /** kepiting berjalan menyamping */
  side?: boolean;
};
const TEMPER: Partial<Record<BeastId, Temper>> = {
  horse: { call: "horse", walk: 1.3, graze: true },
  palomino: { call: "horse", walk: 1.3, graze: true },
  donkey: { call: "donkey", walk: 1, graze: true },
  cow: { call: "cow", walk: 0.7, graze: true },
  sheep: { call: "sheep", walk: 0.8, graze: true },
  pig: { call: "pig", walk: 1.1, graze: true },
  dog: { call: "dog", walk: 2.4 },
  cat: { call: "cat", walk: 1.1 },
  gingercat: { call: "cat", walk: 1.1 },
  rabbit: { walk: 2.2, flee: 5.5, hop: true, graze: true },
  chicken: { call: "chicken", walk: 1, flee: 3, graze: true },
  hen: { call: "chicken", walk: 1, flee: 3, graze: true },
  chick: { call: "bird", walk: 1.3, flee: 2.6, graze: true },
  duck: { call: "duck", walk: 0.7 },
  duckling: { call: "bird", walk: 0.8 },
  crow: { call: "crow", walk: 0.5, flee: 5, fly: true, graze: true },
  songbird: { call: "bird", walk: 0.5, flee: 5, fly: true, hop: true, graze: true },
  gull: { call: "gull", walk: 0.8, flee: 4.5, fly: true },
  deer: { walk: 1.1, flee: 5, graze: true },
  fawn: { walk: 1.3, flee: 4.5, hop: true, graze: true },
  fox: { walk: 1.7, flee: 4.5 },
  flamingo: { call: "gull", walk: 0.5, flee: 2.6, graze: true },
  crab: { call: "crab", walk: 1.2, flee: 3.4, side: true },
  seal: { call: "seal", walk: 0.35 },
};

export type Pet = {
  id: string;
  kind: BeastId;
  x: number;
  z: number;
  /** jarak jelajah dari titik asal */
  roam?: number;
  /** bisa dielus: label dan pesan */
  pet?: [label: string, say: string];
  /** ikuti pemain kalau dekat (anjing) */
  follow?: boolean;
  /** berenang: badan sedikit tenggelam */
  swim?: boolean;
  scale?: number;
};
const live = new Map<string, { x: number; z: number }>();
export const petSpot = (p: Pet): Interactable => {
  const it: Interactable = {
    id: p.id, label: p.pet![0], x: p.x, z: p.z, radius: 2,
    action: {
      kind: "do",
      run: () => {
        pulse(p.id);
        pulse("pet-animal");
        const t = TEMPER[p.kind];
        if (t?.call) CALLS[t.call](1);
        const o = live.get(p.id) ?? p;
        hearts(o.x, buildTop(p) + playerPos.y, o.z);
        useWorld.getState().showToast(p.pet![1]);
      },
    },
  };
  live.set(p.id, it); // posisi interaksi = posisi hewannya
  return it;
};
const tops = new Map<string, number>();
const buildTop = (p: Pet) => (tops.get(p.kind) ?? 1) * (p.scale ?? 1);

/** Pakan yang baru ditebar: ayam dan bebek di sekitarnya datang berebut. */
export const feed = { x: 0, z: 0, until: 0 };
export const scatterFeed = (x: number, z: number) => Object.assign(feed, { x, z, until: performance.now() + 9000 });
const BIRDS = new Set<BeastId>(["chicken", "hen", "chick", "duck", "duckling"]);

export function Critter({ p, def }: { p: Pet; def: () => LocationDef }) {
  const beast = useMemo(() => buildBeast(p.kind), [p.kind]);
  tops.set(p.kind, beast.top);
  const temper = TEMPER[p.kind] ?? { walk: 1 };
  const seed = Math.abs(p.x * 3.7 + p.z * 1.9);
  const budget=useRef(0);
  const motion = useRef({ phase: 0, offset: seed % 7, graze: 0 });
  const logged = useRef(false);
  const s = useRef({ x: p.x, z: p.z, y: 0, tx: p.x, tz: p.z, wait: (seed * 1.3) % 4, flee: 0, air: 0, next: 4 + ((seed * 2.1) % 14), eat: true });
  useFrame(({ clock, camera }, rawDt) => {
    const dt = Math.min(budget.current+rawDt, 0.12);
    const m = s.current;
    const o = beast.root;
    const dx = m.x - playerPos.x;
    const dz = m.z - playerPos.z;
    const d = Math.hypot(dx, dz);
    if(!logged.current && d<5 && !useWorld.getState().trip && !useWorld.getState().scenic && !useCutscene.getState().active){
      logged.current=true;
      try {localStorage.setItem("dmv.wildlife."+p.kind,"1")} catch { /* optional field guide */ }
    }
    const size = p.scale ?? 1;
    // hewan kecil tidak perlu digambar dari jauh, dan tidak ada yang boleh menutupi kamera
    o.visible = d < 22 + beast.top * 16 * size && Math.hypot(camera.position.x - m.x, camera.position.z - m.z) > 1.5;
    if(d>detailRange()){
      budget.current+=rawDt;
      if(budget.current<.08)return;
    }
    budget.current=0;
    if (d > 70) return; // terlalu jauh untuk dilihat atau didengar
    const roam = p.roam ?? 3;
    const happy = since(p.id);
    const go = (x: number, z: number) => {
      // titik tujuan harus bisa diinjak
      if (blocked(x, z, def(), undefined, 0.25) || (!p.swim && def().water?.(x, z)) || (p.swim && !def().water?.(x, z))) return false;
      m.tx = x;
      m.tz = z;
      m.wait = 0;
      return true;
    };

    const food = BIRDS.has(p.kind) && performance.now() < feed.until && Math.hypot(feed.x - m.x, feed.z - m.z) < 16;
    if (temper.flee && d < temper.flee * 0.6 && !food && m.flee <= 0 && !(p.pet && d > 0.1 && useWorld.getState().nearby?.id === p.id)) {
      const a = Math.atan2(dx, dz) + (Math.random() - 0.5);
      const far = temper.flee;
      for (const k of [0, 0.7, -0.7, 1.4, -1.4]) if (go(m.x + Math.sin(a + k) * far, m.z + Math.cos(a + k) * far)) break;
      m.flee = 1.1;
      if (temper.fly && m.air <= 0) {
        m.air = 7;
        if (temper.call) CALLS[temper.call](0.8);
      }
    }
    if ((p.kind==="crow"||p.kind==="songbird") && since("bell")<.35 && m.air<=0) {
      m.air=7;
      if(p.kind==="crow") CALLS.crow(.32);
    }
    m.flee -= dt;

    let speed = 0;
    if (m.air > 0) {
      // terbang berputar, lalu mendarat lagi di dekat rumahnya
      m.air -= dt;
      const a = (7 - m.air) * 1.1 + seed;
      const lift = Math.min(1, (7 - m.air) / 1.2, m.air / 1.4);
      const home = m.air < 1.4 ? (go(p.x, p.z), 1 - m.air / 1.4) : 0;
      const cx = p.x + Math.sin(a) * 7 * (1 - home);
      const cz = p.z + Math.cos(a) * 7 * (1 - home);
      turn(o, Math.atan2(cx - m.x, cz - m.z), dt, 5);
      m.x += (cx - m.x) * Math.min(1, dt * 1.6);
      m.z += (cz - m.z) * Math.min(1, dt * 1.6);
      m.y = lift * (4.5 + (seed % 3));
    } else {
      m.y += (0 - m.y) * Math.min(1, dt * 6);
      if (food && m.flee <= 0) {
        const a = seed * 2.4;
        m.tx = feed.x + Math.sin(a) * (0.5 + (seed % 1));
        m.tz = feed.z + Math.cos(a) * (0.5 + (seed % 1));
        m.wait = 0;
      } else if (p.follow && happy < 25 && d > 2 && d < 14) {
        m.tx = playerPos.x + (dx / d) * 1.4;
        m.tz = playerPos.z + (dz / d) * 1.4;
        m.wait = 0;
      }
      const gx = m.tx - m.x;
      const gz = m.tz - m.z;
      const left = Math.hypot(gx, gz);
      const still = happy < 2 || (p.pet && d < 1.9 && m.flee <= 0 && !food);
      if (still) speed = 0;
      else if (m.wait > 0) m.wait -= dt;
      else if (left < 0.12) {
        // sampai: istirahat, lalu pilih titik baru
        m.eat = Math.random() < 0.7;
        m.wait = food ? 0.4 : 1.5 + Math.random() * 6;
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * 6.3;
          const r = Math.sqrt(Math.random()) * roam;
          const w = m.wait;
          if (go(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r)) {
            m.wait = w;
            break;
          }
        }
      } else {
        speed = Math.min(left / dt, m.flee > 0 ? temper.walk * 2.6 + 1.6 : food || (p.follow && happy < 25) ? temper.walk * 1.9 : temper.walk);
        const nx = m.x + (gx / left) * speed * dt;
        const nz = m.z + (gz / left) * speed * dt;
        if (blocked(nx, nz, def(), undefined, 0.2)) m.tx = m.x, m.tz = m.z; // terhalang: cari arah lain
        else [m.x, m.z] = [nx, nz];
        turn(o, Math.atan2(gx, gz) + (temper.side ? Math.PI / 2 : 0), dt, m.flee > 0 ? 14 : 5);
      }
      if (still && happy < 2) turn(o, Math.atan2(-dx, -dz), dt, 3);
    }
    o.position.set(m.x, def().land.at(m.x, m.z) + m.y + (p.swim ? -0.09 * size + Math.sin(clock.elapsedTime * 1.7 + seed) * 0.02 : 0), m.z);
    const spot = p.pet && live.get(p.id);
    if (spot) [spot.x, spot.z] = [m.x, m.z];

    // sesekali bersuara kalau pemain di sekitar
    m.next -= dt;
    if (m.next < 0) {
      m.next = 9 + Math.random() * 22;
      if (temper.call && d < 15 && !useWorld.getState().talk) CALLS[temper.call](0.65 * (1 - d / 15));
    }
    if (!o.visible) return;
    const yaw = d < 5 ? Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(Math.atan2(-dx, -dz) - o.rotation.y), Math.cos(Math.atan2(-dx, -dz) - o.rotation.y)))) : 0;
    const resting = speed === 0 && m.air <= 0;
    animateBeast(beast, clock.elapsedTime, dt, motion.current, {
      speed: p.swim ? 0 : speed, graze: resting && (rough() || food || (!!temper.graze && m.eat && d > 2.2)), flap: m.air > 0 ? 1 : m.flee > 0 && BIRDS.has(p.kind) ? 0.7 : 0, happy, yaw, hop: temper.hop,
    });
    const act=performanceState.current;
    if (p.id==="seal" && act?.id==="seal") {
      turn(o, Math.atan2(-dx,-dz), dt, 10);
      beast.head.rotation.x=.35*Math.sin(act.time*8);
      const fin=beast.wings[0]??beast.legs[0];
      if(fin)fin.rotation.z=act.time>1?-1.42*Math.sin((act.time-1)*Math.PI):0;
    }
  });
  return <primitive object={beast.root} scale={beast.root.scale.x * (p.scale ?? 1)} dispose={null} />;
}

export type FlockDef = { kind: BeastId; n: number; x: number; z: number; y: number; r: number; speed?: number; call?: Call };
/** Kawanan yang terus terbang berputar: camar, burung bangkai, kelelawar, kupu-kupu. */
export function Flock({ f, base = 0 }: { f: FlockDef; /** tinggi tanah di pusat kawanan */ base?: number }) {
  const all = useMemo(() => Array.from({ length: f.n }, () => buildBeast(f.kind)), [f]);
  const ref = useRef<Group>(null);
  const next = useRef(5);
  const motion = useMemo(() => all.map((_, i) => ({ phase: 0, offset: i * 1.37, graze: 0 })), [all]);
  const small = f.kind.startsWith("butterfly");
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime * (f.speed ?? 0.35);
    all.forEach((b, i) => {
      // tiap anggota punya lingkaran sendiri yang bergeser pelan
      const a = t * (1 + (i % 3) * 0.13) + i * 2.4;
      const r = f.r * (0.55 + 0.45 * Math.sin(i * 1.7 + t * 0.3));
      const x = f.x + Math.sin(a) * r + Math.sin(t * 2.3 + i) * (small ? 0.8 : 0);
      const z = f.z + Math.cos(a) * r + Math.cos(t * 1.9 + i * 2) * (small ? 0.8 : 0);
      const o = b.root;
      const [ox, oz] = [o.position.x, o.position.z];
      o.position.set(x, base + f.y + Math.sin(a * 1.6 + i) * f.y * 0.15 + (small ? Math.sin(clock.elapsedTime * 5 + i * 2) * 0.15 : 0), z);
      turn(o, Math.atan2(x - ox, z - oz), Math.min(dt, 0.05), 6);
      o.rotation.z = small ? 0 : -0.28;
      // burung besar lebih banyak melayang daripada mengepak
      const glide = small || f.kind === "bat" ? 1 : Math.max(0, Math.sin(t * 3 + i * 1.9));
      animateBeast(b, clock.elapsedTime, Math.min(dt, 0.05), motion[i], { flap: 0.15 + glide * 0.85 });
    });
    next.current -= dt;
    if (f.call && next.current < 0) {
      next.current = 7 + Math.random() * 12;
      const d = Math.hypot(f.x - playerPos.x, f.z - playerPos.z);
      if (d < 30 && !useWorld.getState().talk) CALLS[f.call](0.6 * (1 - d / 30));
    }
  });
  return (
    <group ref={ref}>
      {all.map((b, i) => (
        <primitive key={i} object={b.root} dispose={null} />
      ))}
    </group>
  );
}
