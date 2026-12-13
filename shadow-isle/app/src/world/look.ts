// Pandangan ala Minecraft: klik gambar 3D untuk "memegang" kursor, lalu gerakan mouse memutar kamera.
// Kursor dilepas otomatis saat ada panel, peta, atau cutscene, dan dipegang lagi setelahnya.
import { useEffect } from "react";
import { create } from "zustand";
import { useCutscene } from "../cutscene/store";
import { useGame } from "../game/store";
import { useWorld } from "./store";

import { preferences } from "../menu/preferences";
const SPEED = 0.0024; // radian per piksel gerakan mouse
const LOW = -0.55; // melihat ke langit
const HIGH = 1.35; // melihat dari atas

/** `yaw` arah pandang (0 = +z), `pitch` ketinggian kamera, `dist` jarak kamera ke pemain. */
export const look = { yaw: Math.PI, pitch: 0.2, dist: 8.7 };
export const useLook = create<{ locked: boolean }>(() => ({ locked: false }));

/** Ada tampilan yang butuh kursor. */
const needCursor = () => {
  const w = useWorld.getState();
  const g = useGame.getState();
  return !!w.talk?.choices || !!w.trip || w.mapOpen || !!g.panel || g.judgeOpen || !!g.error || !!useCutscene.getState().active || !!document.querySelector("dialog[open]");
};
const canvas = () => document.querySelector<HTMLCanvasElement>(".world canvas");
async function grab() {
  try {
    await canvas()?.requestPointerLock();
  } catch {
    // browser menolak (mis. baru saja ditekan Esc): klik berikutnya akan berhasil, dan seret mouse tetap bisa
  }
}

/** `onClick` dipanggil saat pemain mengeklik selagi kursor dipegang (sama dengan tombol E). */
export function useMouseLook(onClick: () => void) {
  useEffect(() => {
    let dragging = false;
    let resume = false;
    const turnBy = (dx: number, dy: number) => {
      look.yaw -= dx * SPEED * preferences.getState().sensitivity;
      look.pitch = Math.min(HIGH, Math.max(LOW, look.pitch + dy * SPEED * preferences.getState().sensitivity));
    };
    const onDown = (e: MouseEvent) => {
      if (useLook.getState().locked) return onClick();
      if (e.target !== canvas() || needCursor()) return;
      dragging = true;
      void grab();
    };
    const onUp = () => void (dragging = false);
    const onMove = (e: MouseEvent) => {
      // lompatan besar = gangguan browser saat kursor baru dipegang
      if ((dragging || useLook.getState().locked) && Math.abs(e.movementX) < 400) turnBy(e.movementX, e.movementY);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.target !== canvas() || needCursor()) return;
      e.preventDefault();
      look.dist = Math.min(15, Math.max(3.2, look.dist * Math.exp(e.deltaY * 0.0011)));
    };
    const onLock = () => {
      dragging = false;
      useLook.setState({ locked: !!document.pointerLockElement });
    };
    const check = () => {
      if (needCursor()) {
        if (!useLook.getState().locked) return;
        resume = true;
        document.exitPointerLock();
      } else if (resume) {
        resume = false;
        void grab();
      }
    };
    const off = [useWorld.subscribe(check), useGame.subscribe(check), useCutscene.subscribe(check)];
    document.addEventListener("mousedown", onDown);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      off.forEach((f) => f());
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onLock);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [onClick]);
}
