// Orbit bebas: klik gambar 3D untuk "memegang" kursor, lalu gerakan mouse memutar kamera.
// Kursor dilepas otomatis saat ada panel, peta, atau cutscene, dan dipegang lagi setelahnya.
import { usePitch } from "../pitch/timeline";
import { useEffect } from "react";
import { create } from "zustand";
import { useCutscene } from "../cutscene/store";
import { useGame } from "../game/store";
import { playerPos, useWorld } from "./store";

import { preferences } from "../menu/preferences";
const SPEED = 0.0024; // radian per piksel gerakan mouse
const LOW = -0.55; // melihat ke langit
const HIGH = 1.35; // melihat dari atas

/** `yaw` arah pandang (0 = +z), `pitch` ketinggian kamera, `dist` jarak kamera ke pemain. */
export const look = { yaw: Math.PI, pitch: 0.2, dist: 8.7, lastOrbit: 0, focus: false, center: null as number | null };
export const useLook = create(() => ({ locked: false, focused: false }));

/** Ada tampilan yang butuh kursor. */
const needCursor = () => {
  const w = useWorld.getState();
  const g = useGame.getState();
  return usePitch.getState().film || w.talk?.id==="notices" || !!w.talk?.choices || !!w.trip || w.mapOpen || !!g.panel || g.judgeOpen || !!g.error || !!useCutscene.getState().active || !!document.querySelector("dialog[open]");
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
      look.lastOrbit = performance.now();
      look.center = null;
      look.yaw -= dx * SPEED * preferences.getState().sensitivity;
      look.pitch = Math.min(HIGH, Math.max(LOW, look.pitch + dy * SPEED * preferences.getState().sensitivity));
    };
    const onDown = (e: MouseEvent) => {
      const locked = useLook.getState().locked;
      if ((!locked && e.target !== canvas()) || needCursor()) return;
      if (e.button === 1) {
        e.preventDefault();
        look.center = playerPos.facing;
        return;
      }
      if (e.button === 2) {
        look.focus = true;
        if (!locked) dragging = true;
        return;
      }
      if (e.button !== 0) return;
      if (locked) return onClick();
      dragging = true;
      void grab();
    };
    const release = () => { dragging = look.focus = false; };
    const onUp = (e: MouseEvent) => {
      if (e.button === 2 || !useLook.getState().locked) release();
    };
    const context = (e: MouseEvent) => {
      if (e.target === canvas() || useLook.getState().locked) e.preventDefault();
    };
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
      release();
      useLook.setState({ locked: !!document.pointerLockElement });
    };
    const check = () => {
      if (needCursor()) {
        release();
        if (!useLook.getState().locked) return;
        resume = true;
        document.exitPointerLock();
      } else if (resume) {
        resume = false;
        void grab();
      }
    };
    const off = [useWorld.subscribe(check), useGame.subscribe(check), useCutscene.subscribe(check)];
    window.addEventListener("blur", release);
    document.addEventListener("contextmenu", context);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      off.forEach((f) => f());
      release();
      window.removeEventListener("blur", release);
      document.removeEventListener("contextmenu", context);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onLock);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [onClick]);
}
