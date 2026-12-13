import { Howler } from "howler";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { effectOutput, CALLS, footstep, murmur, noise, tone, useSound } from "./sound";
import { useWorld, playerPos, type LocationId } from "../world/store";
import { gustStrength } from "../world/toon/breeze";
import { since } from "../world/fx";

export function groundStep() {
  const { x, y, z } = playerPos;
  const at = useWorld.getState().location;
  if (y < -0.1) {
    noise(0, 0.2, 0.18, 1800);
    return;
  }
  footstep();
  if (at === "pier" && Math.abs(x) < 1.5 && z > 1) tone(168, 0, 0.14, 0.085, "triangle", 95);
  else if (at === "mine") noise(0.025, 0.14, 0.11, 3100);
  else if (at === "valley") noise(0.015, 0.17, 0.095, 950);
  else noise(0, 0.09, 0.07, 2300);
}
const fires: Record<LocationId, [number, number]> = { dusty: [0.4, 20.4], valley: [26, 17], pier: [21.4, -6.4], mine: [6.8, 16] };
export function Field({ at, night }: { at: LocationId; night: boolean }) {
  const timers = useRef({ fire: 0, wind: 0, music: 0, people: 0, wild: 0 });
  useFrame(({ clock }) => {
    const ctx = Howler.ctx,
      t = clock.elapsedTime,
      s = timers.current;
    if (ctx?.state !== "running" || document.hidden || !useSound.getState().on || useWorld.getState().talk) return;
    function source(x: number, y: number, z: number, r: number) {
      const dx = x - playerPos.x,
        dz = z - playerPos.z;
      if (Math.hypot(dx, dz) > r) return;
      const p = ctx.createPanner(),
        a = playerPos.yaw;
      p.panningModel = "equalpower";
      p.distanceModel = "linear";
      p.refDistance = 1;
      p.maxDistance = r;
      p.positionX.value = -dx * Math.cos(a) + dz * Math.sin(a);
      p.positionY.value = y - playerPos.y - 1.55;
      p.positionZ.value = -dx * Math.sin(a) - dz * Math.cos(a);
      p.connect(effectOutput());
      return p;
    }
    if (t > s.fire) {
      s.fire = t + 0.08 + Math.random() * 0.21;
      const [x, z] = fires[at],
        out = source(x, 0.6, z, 9);
      if (out) {
        noise(0, 0.28, 0.15, 480, 0.5, out);
        noise(0.02, 0.045, 0.13, 1800 + Math.random() * 2100, 1, out);
      }
    }
    if (t > s.wind) {
      s.wind = t + 0.48;
      const out = at === "pier" ? source(-2, 2, 1, 16) : source(1, 4, -5, 24);
      if (out) {
        noise(0, 0.55, 0.08 * gustStrength.value, 385, 3, out);
        if (Math.random() < 0.12) tone(186, 0, 0.42, 0.025, "triangle", 278, out);
      }
    }
    if (t > s.music && at === "dusty" && !night && since("piano") > 5) {
      s.music = t + 8 + Math.random() * 6;
      const out = source(8, 1, -4, 16);
      if (out) [330, 392, 494, 440, 392, 330].forEach((f, i) => tone(f, i * 0.24, 0.42, 0.037, "triangle", undefined, out));
    }
    if (t > s.people && at === "dusty" && !night) {
      s.people = t + 6 + Math.random() * 7;
      const out = source(8, 1.5, -1, 12);
      if (out) void murmur(out);
    }
    if (t > s.wild) {
      s.wild = t + 6 + Math.random() * 10;
      if (night) {
        if (at === "mine") CALLS.bat(0.4);
      } else if (at === "valley" || at === "dusty") CALLS.bird(0.45);
      else if (at === "pier") CALLS.gull(0.35);
    }
  });
  return null;
}
