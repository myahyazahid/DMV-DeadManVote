import { useFrame } from "@react-three/fiber";
import { forwardRef, useRef } from "react";
import type { Group } from "three";

/**
 * Kotak, detektif kelana dari balok (diadaptasi dari shadow-isle-karakter.html) + topi koboi.
 * `speed` 0 diam, 1 jalan, 2 lari: mengatur ayunan tangan & kaki.
 */
export const Kotak = forwardRef<Group, { speedRef: React.MutableRefObject<number>; color?: string }>(function Kotak(
  { speedRef, color = "#2a9d8f" },
  ref,
) {
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const body = useRef<Group>(null);
  const phase = useRef(0);

  useFrame((_, dt) => {
    const sp = speedRef.current;
    phase.current += dt * (sp > 1 ? 14 : 9) * (sp > 0 ? 1 : 0);
    const amp = sp === 0 ? 0 : sp > 1 ? 0.8 : 0.5;
    const s = Math.sin(phase.current) * amp;
    const lerp = (m: Group | null, v: number) => m && (m.rotation.x += (v - m.rotation.x) * Math.min(1, dt * 12));
    lerp(armL.current, s);
    lerp(armR.current, -s);
    lerp(legL.current, -s * 0.8);
    lerp(legR.current, s * 0.8);
    if (body.current) body.current.position.y = sp > 0 ? Math.abs(Math.sin(phase.current)) * 0.06 : 0;
  });

  const skin = "#f4e3c1";
  const dark = "#2c2c34";
  return (
    <group ref={ref}>
      <group ref={body}>
        {/* kaki: pivot di pinggul */}
        <group ref={legL} position={[-0.18, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.28, 0.5, 0.3]} />
            <meshStandardMaterial color={dark} flatShading />
          </mesh>
        </group>
        <group ref={legR} position={[0.18, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.28, 0.5, 0.3]} />
            <meshStandardMaterial color={dark} flatShading />
          </mesh>
        </group>
        {/* badan */}
        <mesh position={[0, 0.86, 0]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.46]} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
        {/* tangan: pivot di bahu */}
        <group ref={armL} position={[-0.48, 1.1, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.22, 0.62, 0.22]} />
            <meshStandardMaterial color={color} flatShading />
          </mesh>
        </group>
        <group ref={armR} position={[0.48, 1.1, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.22, 0.62, 0.22]} />
            <meshStandardMaterial color={color} flatShading />
          </mesh>
        </group>
        {/* kepala kotak */}
        <mesh position={[0, 1.6, 0]} castShadow>
          <boxGeometry args={[0.84, 0.76, 0.76]} />
          <meshStandardMaterial color={skin} flatShading />
        </mesh>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, 1.62, 0.39]}>
            <boxGeometry args={[0.11, 0.16, 0.04]} />
            <meshStandardMaterial color="#1b1b1b" />
          </mesh>
        ))}
        {/* ransel = inventaris terenkripsi */}
        <mesh position={[0, 0.9, -0.34]} castShadow>
          <boxGeometry args={[0.5, 0.56, 0.24]} />
          <meshStandardMaterial color="#8a5a33" flatShading />
        </mesh>
        <mesh position={[0, 0.98, -0.47]}>
          <boxGeometry args={[0.12, 0.12, 0.05]} />
          <meshStandardMaterial color="#ffd166" emissive="#ffb703" emissiveIntensity={0.7} />
        </mesh>
        {/* topi koboi */}
        <group position={[0, 1.98, 0]} rotation={[0, 0, -0.08]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.72, 0.74, 0.06, 16]} />
            <meshStandardMaterial color="#8b5a2b" flatShading />
          </mesh>
          <mesh position={[0, 0.17, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.38, 0.32, 12]} />
            <meshStandardMaterial color="#8b5a2b" flatShading />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.39, 0.39, 0.07, 12]} />
            <meshStandardMaterial color="#d9483b" flatShading />
          </mesh>
        </group>
      </group>
    </group>
  );
});
