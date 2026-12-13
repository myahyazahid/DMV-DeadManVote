import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { create } from "zustand";
import { Group } from "three";
import type { LocationDef } from "./locations";
import { performanceState, startAct, action } from "./actions";
import { lowRoof } from "./ground";
import { animateBeast, buildBeast } from "./toon/animals";
import { playerPos, useWorld } from "./store";
import { useGame } from "../game/store";
import { CALLS, tone } from "../audio/sound";
import { burst } from "./fx";
export const saddle = create(() => ({ mounted: false, called: false, feed: 0 }));
export const rideMotion = { height: 0 };
export function Horse({ def }: { def: LocationDef }) {
  const horse = useMemo(() => buildBeast("palomino"), []);
  const frame = useRef<Group>(null),
    m = useRef({ phase: 0, offset: 0, graze: 0, lastX: 0, lastZ: 0, parked: false });
  const at = useWorld((s) => s.location);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(),
        g = useGame.getState(),
        s = saddle.getState();
      if (performanceState.current || e.repeat || w.mapOpen || w.talk || w.scenic || g.panel || g.busy || g.judgeOpen || w.trip || w.digging) return;
      if (e.code === "KeyH") {
        if (!s.mounted && lowRoof(def, playerPos.x, playerPos.z)) return w.showToast("Step away from the porch to ride Clover.");
        if (at === "pier" && playerPos.z > 0) return w.showToast("Leave the narrow pier before calling Clover.");
        if (!s.called) {
          tone(680, 0, 0.33, 0.11, "sine", 1040);
          CALLS.horse(0.65);
          saddle.setState({ called: true });
          w.showToast("Clover · H to mount, B to feed.");
        } else {
          if (
            !s.mounted &&
            frame.current &&
            Math.hypot(frame.current.position.x - playerPos.x, frame.current.position.z - playerPos.z) > 2.6
          ) {
            m.current.parked = false;
            CALLS.horse(0.7);
            w.showToast("Clover is here. Press H to mount.");
            return;
          }
          saddle.setState({ mounted: !s.mounted });
          w.showToast(s.mounted ? "Back on foot." : "W/S ride & brake · A/D steer · Shift gallop · H to dismount.");
        }
      }
      if (
        e.code === "KeyB" &&
        s.called &&
        !s.mounted &&
        frame.current &&
        Math.hypot(frame.current.position.x - playerPos.x, frame.current.position.z - playerPos.z) < 2.8
      ) {
        const carrot = localStorage.getItem("dmv.carrot") === "1";
        const {x,z}=frame.current.position;
        startAct(action(carrot?"carrot":"grass","offer",x,z,()=>{
        if (carrot) localStorage.removeItem("dmv.carrot");
        saddle.setState({ feed: performance.now() + 2400 });
        burst({ x, y: 1.6, z, color: ["#e75246"], heart: true });
        w.showToast(carrot ? "Clover crunches the carrot." : "Clover takes a tuft of grass.");
        }));
      }
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      saddle.setState({ called: false, mounted: false, feed: 0 });
      rideMotion.height = 0;
    };
  }, [at, horse, def]);
  useFrame(({ clock }, dt) => {
    const s = saddle.getState(),
      p = playerPos,
      c = m.current,
      h = frame.current!;
    h.visible = s.called;
    if (!s.called) {
      c.parked = false;
      return;
    }
    if (s.mounted && (useWorld.getState().talk || useWorld.getState().digging)) saddle.setState({ mounted: false });
    rideMotion.height = Math.max(0, Math.min(1, rideMotion.height + (s.mounted ? 1 : -1) * dt * 1.72));
    const a = 1 - rideMotion.height;
    if (!c.parked || s.mounted) {
      h.position.set(p.x + Math.cos(p.facing) * 1.32 * a, p.y, p.z - Math.sin(p.facing) * 1.32 * a);
      h.rotation.y = p.facing;
      c.parked = a === 1 && !s.mounted;
    }
    const speed = Math.min(10, Math.hypot(p.x - c.lastX, p.z - c.lastZ) / Math.max(dt, 0.001));
    c.lastX = p.x;
    c.lastZ = p.z;
    animateBeast(horse, clock.elapsedTime, dt, c, {
      speed: c.parked ? 0 : speed > 7 ? 6 : speed > 0.2 ? 2 : 0,
      graze: s.feed > performance.now(),
    });
  });
  return (
    <group ref={frame} visible={false}>
      <primitive object={horse.root} dispose={null} />
    </group>
  );
}
