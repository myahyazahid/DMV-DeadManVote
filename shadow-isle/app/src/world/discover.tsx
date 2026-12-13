// Tempat indah yang ditemukan sambil berjalan-jalan: 5 di tiap peta, disimpan di browser.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import {burst} from "./fx";
import { foundTone } from "../audio/sound";
import { LOCATION_DEFS } from "./locations";
import { playerPos, useWorld, type LocationId } from "./store";

const KEY = "shadowisle.places.v1";
type Found = { found: string[]; /** nama tempat yang baru saja ditemukan */ banner: string | null };
export const usePlaces = create<Found>(() => ({ found: JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[], banner: null }));
export const PLACE_TOTAL = Object.values(LOCATION_DEFS).reduce((n, d) => n + d.landmarks.length, 0);

/** Memeriksa apakah pemain memasuki tempat yang belum ditemukan. */
export function Discover({ at }: { at: LocationId }) {
  const wait = useRef(1);
  useFrame((_, dt) => {
    if ((wait.current -= dt) > 0 || useWorld.getState().talk) return;
    wait.current = 0.3;
    const { found } = usePlaces.getState();
    const here = LOCATION_DEFS[at].landmarks.find((l) => !found.includes(l.id) && Math.hypot(playerPos.x - l.x, playerPos.z - l.z) < l.r);
    if (!here) return;
    const next = [...found, here.id];
    localStorage.setItem(KEY, JSON.stringify(next));
    usePlaces.setState({ found: next, banner: here.name });
    burst({x:playerPos.x,z:playerPos.z,y:1,n:22,color:["#ffdb71","#fff4de"],up:3.5,life:1.4});
    foundTone();
  });
  return null;
}

/** Tulisan besar nama tempat yang baru ditemukan. */
export function PlaceBanner() {
  const { banner, found } = usePlaces();
  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => usePlaces.setState({ banner: null }), 4200);
    return () => clearTimeout(id);
  }, [banner]);
  if (!banner) return null;
  return (
    <div className="place-banner" key={banner} role="status">
      <strong>{banner}</strong>
      <span>{found.length === PLACE_TOTAL ? "You have seen all of Shadow Isle." : `New place discovered. ${found.length} of ${PLACE_TOTAL}`}</span>
    </div>
  );
}
