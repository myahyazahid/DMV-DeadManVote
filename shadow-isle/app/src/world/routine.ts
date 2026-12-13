import type { Person } from "./Character";
import type { period } from "./Daylight";

type Stop = [number, number];
type Routine = { start: Stop; path?: Stop[]; finish?: boolean; rest?: boolean; facing?: number; run?: boolean };

// Saat pergantian bab, warga memulai rute di tempat terakhir mereka bekerja.
// Saksi, petugas pemilu, dan pemberi misi tidak pernah meninggalkan posnya.
export function routine(p: Person, time: ReturnType<typeof period>): Routine {
  const start: Stop = [p.x, p.z];
  const child = p.id === "button" || p.id === "pip";
  if (time === "night" && (p.path || p.pose || p.mobile)) {
    const homes: Record<string, Stop> = {
      button: [-4.8, 5.8],
      pip: [-4.8, 7.5],
      penny: [-16, -2.8],
      pete: [18.9, -3],
      barley: [-9, -2.8],
      coral: [-10, -11],
    };
    return { start: homes[p.id] ?? start, rest: true };
  }
  if (child) {
    // Dua anak bergantian memimpin saat mengitari lapangan.
    const loop: Stop[] = [
      [2, 14],
      [-1, 14],
      [-2, 15],
      [-2, 16],
      [6, 15],
      [8, 12],
      [6, 11],
      [4.5, 12],
    ];
    const offset = (p.id === "pip" ? 2 : 0) + (time === "sunset" ? 3 : 0);
    const path = loop.slice(offset).concat(loop.slice(0, offset));
    return { start: path[0], path, run: true };
  }
  if (p.id === "pete") {
    if (time === "sunset")
      return {
        start: [17, -2.8],
        path: [
          [14, -1],
          [11, 0.2],
          [9.5, -0.6],
        ],
        finish: true,
        facing: -Math.PI / 2,
      };
    return {
      start: time === "morning" ? [23, -2.6] : [15, -2.8],
      path: [
        [19, -1.5],
        [16, -2.7],
      ],
      finish: true,
      facing: 0.2,
    };
  }
  if (p.id === "penny") {
    if (time === "sunset")
      return {
        start: [-14, -1],
        path: [
          [-6, 0],
          [-2, 2],
          [3, 2.6],
          [5, 0.2],
          [6.5, -0.6],
        ],
        finish: true,
        facing: Math.PI / 2,
      };
    if (time === "morning")
      return {
        start: [-5, -0.4],
        path: [
          [-12, -1],
          [-16.5, -2.7],
        ],
        finish: true,
        facing: 0.9,
      };
  }
  if (p.id === "barley" && time === "morning")
    return {
      start: [-9, 2],
      path: [
        [2, 2.4],
        [9, 2],
        [14.6, 2.2],
        [14.8, -3],
      ],
      finish: true,
      facing: 1.6,
    };
  return { start, path: p.path, run: p.run };
}

// Waktu bersama supaya percakapan tetap bergiliran setelah pemain menjauh.
export function porchLine(id: string, t: number) {
  const beat = t % 24;
  if (id === "penny") {
    if (beat < 3.5) return "How much for a headline?";
    if (beat > 8 && beat < 11) return "Then I'll print it twice.";
  }
  if (id === "pete") {
    if (beat > 4 && beat < 7.5) return "Truth is expensive, Penny.";
    if (beat > 11.5 && beat < 15) return "There goes my pension.";
  }
  return "";
}
