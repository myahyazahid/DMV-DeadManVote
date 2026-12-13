// Rahasia kecil di luar kasus: 12 surat suara hangus tersebar di empat tempat. Lengkap = topi emas untuk Kotak.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { create } from "zustand";
import { hintTone, sfx } from "../audio/sound";
import { burst, pulse } from "./fx";
import { playerPos, useWorld, type LocationId } from "./store";
import { ballot } from "./toon/things";

type Ballot = { id: string; at: [x: number, y: number, z: number]; text: string };
/** Posisi menempel ke benda di places/*.tsx. Yang tingginya di atas 1 harus dicapai dengan melompat. */
export const BALLOTS: Record<LocationId, Ballot[]> = {
  dusty: [
    { id: "d1", at: [12.05, 1.95, 4.35], text: "“One vote for Maize. And one complaint about the hay.”" },
    { id: "d2", at: [-30.2, 0.1, 2.1], text: "“Signed, Ezra Pike.” He died eleven years ago." },
    { id: "d3", at: [19.0, 3.08, 17.8], text: "Forty names, one handwriting." },
  ],
  mine: [
    { id: "m1", at: [-11.2, 1.95, 4.0], text: "“I counted 212 votes. The Governor announced 900.”" },
    { id: "m2", at: [19.6, 2.94, 14.6], text: "A note on the back: “Burn this one first.”" },
    { id: "m3", at: [-23.2, 0.1, 17.5], text: "Still damp. Someone threw it in the stream." },
  ],
  valley: [
    { id: "v1", at: [-23.0, 0.1, -0.6], text: "Found in the corn. The crows voted Maize too." },
    { id: "v2", at: [-12.5, 2.0, -4.3], text: "“Fatwell owes me a cow.” That is not a valid vote." },
    { id: "v3", at: [25.0, 0.1, 20.5], text: "“To whoever finds this: count it for me.”" },
  ],
  pier: [
    { id: "p1", at: [-4.05, 2.2, 0.0], text: "It smells of lamp oil. This is how they did it." },
    { id: "p2", at: [0, 0.2, 11.0], text: "“They promised a pier. We got two thirds of one.”" },
    { id: "p3", at: [24.6, 0.1, -13.6], text: "The last page of the count: Maize 141, Fatwell 71." },
  ],
};
const ALL = Object.values(BALLOTS).flat().length;
const KEY = "shadowisle.ballots.v1";
export const useBallots = create<{ found: string[] }>(() => ({ found: JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[] }));
export const hasAllBallots = (found: string[]) => found.length >= ALL;
export const BALLOT_TOTAL = ALL;

function collect(b: Ballot) {
  const found = [...useBallots.getState().found, b.id];
  localStorage.setItem(KEY, JSON.stringify(found));
  useBallots.setState({ found });
  pulse("examining");
  sfx("page");
  hintTone(3);
  burst({ x: b.at[0], y: b.at[1] + 0.6, z: b.at[2], color: ["#8f5bff", "#f3e2bd", "#ffd257"], n: 16, up: 3 });
  useWorld.getState().showToast(
    hasAllBallots(found) ? "All 12 burned ballots found! Every voice counts. Enjoy your golden hat." : `Burned ballot ${found.length} of ${ALL}: ${b.text}`,
  );
}

function Floating({ b }: { b: Ballot }) {
  const obj = useMemo(ballot, []);
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.set(b.at[0], b.at[1] + 0.55 + Math.sin(t * 2.2 + b.at[0]) * 0.08, b.at[2]);
    g.rotation.y = t * 1.3;
    if (Math.hypot(playerPos.x - b.at[0], playerPos.z - b.at[2]) < 0.95 && Math.abs(playerPos.y - b.at[1]) < 0.6) collect(b);
  });
  return (
    <group ref={ref}>
      <primitive object={obj} dispose={null} />
    </group>
  );
}
export function Ballots({ at }: { at: LocationId }) {
  const found = useBallots((s) => s.found);
  return BALLOTS[at].filter((b) => !found.includes(b.id)).map((b) => <Floating key={b.id} b={b} />);
}
