import { create } from "zustand";

export type LocationId = "dusty" | "mine" | "valley";

export const LOCATIONS: Record<LocationId, { name: string; desc: string }> = {
  dusty: { name: "Dusty Hollow", desc: "Alun-alun, Balai Kota, saloon" },
  mine: { name: "Old Ruby Mine", desc: "Grid galian 6×6, tempat bukti dikubur" },
  valley: { name: "Willow Valley", desc: "Lab Dr. Ada di bawah lumbung, ruang interogasi" },
};

/** Sesuatu yang bisa diinteraksi dengan E. `action` ditangani WorldPage (nanti disambung ke kontrak di THP06). */
export type Interactable = {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  action:
    | { kind: "travel" }
    | { kind: "dig"; x: number; y: number }
    | { kind: "talk"; npc: string; line: string }
    | { kind: "door"; name: string };
};

/** Penghalang kotak di bidang XZ (pusat + ukuran). */
export type Collider = { x: number; z: number; w: number; d: number };

type WorldState = {
  location: LocationId;
  spawn: [number, number];
  mapOpen: boolean;
  nearby: Interactable | null;
  toast: string | null;
  dugCells: Record<string, true>;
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
  location: "dusty",
  spawn: [0, 6],
  mapOpen: false,
  nearby: null,
  toast: null,
  dugCells: {},
  cellHints: {},
  travel: (to) => set({ location: to, spawn: [0, 6], mapOpen: false, nearby: null }),
  setMapOpen: (open) => set({ mapOpen: open }),
  setNearby: (i) => set((s) => (s.nearby?.id === i?.id ? s : { nearby: i })),
  showToast: (t) => {
    clearTimeout(toastTimer);
    set({ toast: t });
    toastTimer = setTimeout(() => set({ toast: null }), 2800);
  },
  markDug: (x, y) => set((s) => ({ dugCells: { ...s.dugCells, [`${x},${y}`]: true } })),
}));
