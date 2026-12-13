import { create } from "zustand";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Points } from "three";
import { noise } from "../audio/sound";
import { playerPos, useWorld } from "./store";
import type { palette } from "./Daylight";
export const retreat = create(() => ({ time: null as null | "morning" | "sunset" | "night" }));
let timer: ReturnType<typeof setTimeout>;
export function restAt(time: "sunset" | "night") {
  clearTimeout(timer);
  retreat.setState({ time });
  timer = setTimeout(
    () => {
      if (time === "night") {
        retreat.setState({ time: "morning" });
        timer = setTimeout(() => retreat.setState({ time: null }), 18000);
      } else retreat.setState({ time: null });
    },
    time === "night" ? 2400 : 24000,
  );
}
type Sky = "clear" | "mist" | "cloud" | "rain" | "dust";
export const weather = create(() => ({ sky: "clear" as Sky, wet: false }));
export function rough() {
  const { sky } = weather.getState();
  return sky === "rain" || sky === "dust";
}
export function forecast(base: ReturnType<typeof palette>, sky: Sky): ReturnType<typeof palette> {
  if (sky === "clear") return base;
  const sand = sky === "dust",
    mist = sky === "mist",
    night = base.sunPower < 1;
  return {
    ...base,
    sky: night ? base.sky : sand ? ["#bd8b63", "#edbb82"] : mist ? ["#9cc3d3", "#ffe8d1"] : ["#798fa2", "#b7bfbe"],
    fog: sky === "cloud" ? base.fog : [mist ? 11 : 17, sand ? 45 : 64],
    sunPower: base.sunPower * (mist ? 0.85 : 0.52),
  };
}
export function Weather({ morning, lite }: { morning: boolean; lite: boolean }) {
  const at = useWorld((s) => s.location);
  const { sky, wet } = weather();
  const points = useRef<Points>(null),
    pool = useRef<Group>(null),
    wait = useRef(0);
  const drops = useMemo(
    () =>
      Float32Array.from({ length: (lite ? 110 : 390) * 3 }, (_, i) =>
        i % 3 === 1 ? Math.random() * 11 : Math.random() * 24 - 12,
      ),
    [lite],
  );
  useEffect(() => {
    const skies: Sky[] = ["clear", "cloud", "rain", "cloud", at === "dusty" || at === "mine" ? "dust" : "clear", "clear"];
    let step = 0;
    weather.setState({ sky: morning ? "mist" : "clear", wet: false });
    const timer = setInterval(() => {
      const next = skies[++step % skies.length];
      weather.setState({ sky: next, wet: weather.getState().sky === "rain" });
    }, 38000);
    return () => {
      clearInterval(timer);
      weather.setState({ sky: "clear", wet: false });
    };
  }, [at, morning]);
  useFrame((_, dt) => {
    if (!points.current) return;
    const rain = sky === "rain";
    points.current.position.set(playerPos.x, playerPos.y, playerPos.z);
    for (let i = 0; i < drops.length; i += 3) {
      drops[i] += dt * (rain ? 1 : 6);
      if (drops[i] > 12) drops[i] -= 24;
      drops[i + 1] -= dt * (rain ? 10 : 0.36);
      if (drops[i + 1] < 0) drops[i + 1] += 11;
    }
    points.current.geometry.attributes.position.needsUpdate = true;
    if ((wait.current -= dt) < 0) {
      noise(0, 0.94, 0.055, rain ? 3100 : 430);
      wait.current = 0.52;
    }
  });
  return (
    <>
      {rough() && (
        <points ref={points} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[drops, 3]} />
          </bufferGeometry>
          <pointsMaterial
            transparent
            opacity={0.6}
            size={sky === "rain" ? 0.054 : 0.105}
            color={sky === "rain" ? "#d8edff" : "#e9b16e"}
            depthWrite={false}
          />
        </points>
      )}
      {wet && (
        <group ref={pool}>
          {[-1, 1, 2, -2].map((x, i) => (
            <mesh
              key={i}
              position={[x, 0.038, (at === "pier" ? -1 : 1) * (3 + i * 1.35)]}
              rotation={[-Math.PI / 2, 0, i]}
              scale={[1, 0.43, 1]}
            >
              <circleGeometry args={[0.83, 17]} />
              <meshStandardMaterial transparent opacity={0.57} roughness={0.12} color="#789da8" />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}
