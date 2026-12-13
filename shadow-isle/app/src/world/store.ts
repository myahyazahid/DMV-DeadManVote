import type { Reaction } from "../audio/reactions";
import { markArrival, planTrip, routes, type Trip } from "./routes";
import { create } from "zustand";
import type { CastId } from "./toon/cast";

export type LocationId = "dusty" | "mine" | "valley" | "pier";

/** `spawn` titik datang, `yaw` arah hadap pemain saat datang (0 = +z, PI = -z). */
export const LOCATIONS: Record<LocationId, { name: string; desc: string; spawn: [number, number]; yaw: number }> = {
  dusty: { name: "Dusty Hollow", desc: "Sheriff, Town Hall, saloon, bank, corral, and graveyard", spawn: [0, 6], yaw: Math.PI },
  mine: { name: "Old Ruby Mine", desc: "The dig site with the evidence, and the miners' camp", spawn: [0, 6], yaw: Math.PI },
  valley: { name: "Willow Valley", desc: "Dr. Ada's lab, the four suspects, and Granny Maize's farm", spawn: [0, 6], yaw: Math.PI },
  pier: { name: "Foggy Pier", desc: "The dock that was never finished, and the lighthouse", spawn: [0, -6], yaw: 0 },
};

/** Baris dialog. Awalan "*" = narasi, bukan ucapan tokohnya. Fungsi menerima bab kasus saat ini (Phase). */
export type Lines = string[] | ((phase: number) => string[]);

/** Sesuatu yang bisa diinteraksi dengan E. Posisinya boleh berubah (tokoh dan hewan berjalan). */
export type Interactable = {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  action:
    | { kind: "travel" }
    | { kind: "dig"; x: number; y: number }
    | { kind: "talk"; who?: CastId; name: string; lines: Lines }
    | { kind: "door"; name: string }
    | { kind: "do"; run: () => void };
};

/** Penghalang kotak di bidang XZ (pusat + ukuran). `h` = tinggi: kalau diisi, bisa dilompati dan dinaiki. */
export type Collider = { x: number; z: number; w: number; d: number; h?: number; porch?: "x" | "z"; crown?: number };

/** Posisi pemain terkini, dibaca NPC tiap frame tanpa memicu render React. */
export const playerPos = { x: 0, y: 0, z: 6, facing: Math.PI, yaw: Math.PI };

type Response = {label:string; lines:string[]; meal?:boolean; run?:()=>void};
export type Talk = { playerOpens?: boolean; choices?: Response[]; meal?: boolean; reaction?: Reaction; id: string; who?: CastId; name: string; lines: string[]; i: number };

type WorldState = {
  location: LocationId;
  spawn: [number, number];
  yaw: number;
  /** obrolan yang sedang berlangsung; pemain diam selama ini */
  talk: Talk | null;
  startTalk: (t: Omit<Talk, "i">) => void;
  answer: (index:number) => void;
  nextLine: () => void;
  mapOpen: boolean;
  /** sedang menikmati pemandangan: HUD disembunyikan, kamera berputar pelan */
  scenic: boolean;
  /** penerbangan kamera saat baru masuk game (selalu bersama `scenic`) */
  arriving: boolean;
  nearby: Interactable | null;
  toast: string | null;
  dugCells: Record<string, true>;
  /** petak yang sedang digali ("x,y"), menunggu transaksinya selesai */
  digging: string | null;
  trip: Trip | null;
  arrive: (trip: Trip) => void;
  travel: (to: LocationId) => void;
  setMapOpen: (open: boolean) => void;
  setNearby: (i: Interactable | null) => void;
  showToast: (t: string) => void;
  markDug: (x: number, y: number) => void;
  /** dipanggil saat Esc (mis. menutup panel game) */
  onEscape?: () => void;
  /** petunjuk per petak dari hasil dekripsi (0..3), untuk warna grid */
  cellHints: Record<string, number>;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useWorld = create<WorldState>((set) => ({
  yaw: Math.PI,
  talk: null,
  startTalk: (t) => set({ talk: { ...t, i: 0 }, toast: null, nearby: null }),
  answer: (index) => {
    const talk=useWorld.getState().talk;
    const reply=talk?.choices?.[index];
    if(!talk||!reply||talk.i!==talk.lines.length-1)return;
    set({talk:{...talk,i:0,choices:undefined,playerOpens:true,lines:[reply.label,...reply.lines],meal:reply.meal,reaction:undefined}});
    reply.run?.();
  },
  nextLine: () => set((s) => ({ talk: s.talk && s.talk.i + 1 < s.talk.lines.length ? { ...s.talk, i: s.talk.i + 1 } : null })),
  location: "dusty",
  spawn: [0, 6],
  mapOpen: false,
  scenic: false,
  arriving: false,
  nearby: null,
  toast: null,
  dugCells: {},
  digging: null,
  cellHints: {},
  trip: null,
  travel: (to) => set((s) => {
    if (s.trip || s.digging) return s;
    if (s.location === to) return { mapOpen: false };
    return { trip: planTrip(to), mapOpen: false, scenic: false, arriving: false, nearby: null, talk: null, toast: null };
  }),
  arrive: (trip) => set((s) => {
    if (s.trip !== trip) return s;
    const { to } = trip;
    markArrival(to);
    const yaw = Math.PI;
    return { trip: null, location: to, spawn: [...routes[to].arrival], yaw };
  }),
  setMapOpen: (open) => set({ mapOpen: open }),
  setNearby: (i) => set((s) => (s.nearby?.id === i?.id ? s : { nearby: i })),
  showToast: (t) => {
    clearTimeout(toastTimer);
    set({ toast: t });
    toastTimer = setTimeout(() => set({ toast: null }), 2800);
  },
  markDug: (x, y) => set((s) => ({ dugCells: { ...s.dugCells, [`${x},${y}`]: true } })),
}));
