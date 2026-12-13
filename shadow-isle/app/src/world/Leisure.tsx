import { performanceState } from "./actions";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import { useWorld, playerPos } from "./store";
import { useGame } from "../game/store";
import { splash, sfx } from "../audio/sound";
import { splashAt } from "./fx";
import { Label } from "./Label";
import { create } from "zustand";

const line = create(() => ({ cast: 0, bite: 0, caught: 0 }));
export const isFishing = () => !!line.getState().cast;
export function castLine() {
  const now = performance.now(),
    { cast, bite } = line.getState();
  const say = useWorld.getState().showToast;
  if (!cast) {
    line.setState({ cast: now, bite: now + 1500 + Math.random() * 2100, caught: 0 });
    splash();
    splashAt(2.3, 9.4);
    say("Wait for the float to dip. Press E again on the tug!");
  } else {
    const win = now >= bite && now < bite + 1600;
    line.setState({ cast: 0, caught: win ? now : 0 });
    if (win) {
      splashAt(2.3, 9.4, 18);
      localStorage.setItem("dmv.fish", "1");
      say("Silverfin! Bait for Admiral the seal.");
    } else say("Too soon. Cast again.");
  }
}
export function Float() {
  const { cast, bite, caught } = line();
  const group = useRef<Group>(null);
  const pulled = useRef(0);
  useEffect(() => () => line.setState({ cast: 0, caught: 0 }), []);
  useFrame(() => {
    const now = performance.now(),
      g = group.current;
    if (!g) return;
    if (caught) {
      const t = (now - caught) / 1350;
      g.position.set(2.3 - t, Math.sin(t * Math.PI) * 1.9, 9.4);
      g.rotation.z = 1.3 - 2.6 * t;
      if (t >= 1) line.setState({ caught: 0 });
      return;
    }
    if (Math.hypot(playerPos.x - 0.6, playerPos.z - 9.4) > 2.25 || now > bite + 1600) {
      line.setState({ cast: 0 });
      useWorld.getState().showToast("It got away. Try another cast.");
      return;
    }
    if (now >= bite && pulled.current !== cast) {
      pulled.current = cast;
      splash();
      useWorld.getState().showToast("TUG! E · Reel in!");
    }
    g.position.set(2.3, 0.16 + Math.sin(now * 0.012) * 0.08 - (now >= bite ? 0.36 : 0), 9.4);
  });
  if (!cast && !caught) return null;
  return (
    <group ref={group}>
      {caught ? (
        <>
          <mesh scale={[0.44, 0.19, 0.13]}>
            <sphereGeometry />
            <meshStandardMaterial color="#70c9cb" />
          </mesh>
          <mesh position={[0.43, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.19, 0.26, 4]} />
            <meshStandardMaterial color="#398d9a" />
          </mesh>
        </>
      ) : (
        <>
          <mesh>
            <capsuleGeometry args={[0.09, 0.22]} />
            <meshStandardMaterial color="#f33a1c" />
          </mesh>
          <Label text="E · Reel" p={[0, 0.62, 0]} />
        </>
      )}
    </group>
  );
}
export function CameraMode() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(),
        g = useGame.getState();
      if (performanceState.current || e.repeat || w.arriving || w.mapOpen || g.panel || g.busy || g.judgeOpen || w.talk) return;
      if (e.code === "KeyP") {
        useWorld.setState({ scenic: !w.scenic });
        if (!w.scenic) sfx("click");
      }
      if (e.code === "KeyO" && w.scenic) {
        gl.render(scene, camera);
        const a = document.createElement("a");
        a.download = "Shadow-Isle-" + w.location + ".png";
        a.href = gl.domElement.toDataURL("image/png");
        a.click();
        try {
          const thumb=document.createElement("canvas");
          thumb.width=360;
          thumb.height=Math.min(400,Math.round(360*gl.domElement.height/gl.domElement.width));
          thumb.getContext("2d")!.drawImage(gl.domElement,0,0,thumb.width,thumb.height);
          const album=JSON.parse(localStorage.getItem("dmv.album")??"[]");
          localStorage.setItem("dmv.album",JSON.stringify([thumb.toDataURL("image/jpeg",.8),...album.slice(0,5)]));
        } catch { useWorld.getState().showToast("Photo downloaded. Album storage unavailable."); }
        sfx("click");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [gl, scene, camera]);
  return null;
}
