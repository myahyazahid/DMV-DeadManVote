import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { useWorld } from "./store";
import { since } from "./fx";
import { buildBeast } from "./toon/animals";
import { useMemo } from "react";

function Meal() {
  const dog = useMemo(() => (localStorage.getItem("dmv.ballot.friend") ? buildBeast("dog") : null), []);
  const i = useWorld((s) => s.talk?.i ?? 0);
  const slice = useRef<Group>(null);
  useFrame((_, dt) => {
    const g = slice.current!;
    g.position.x += ((i > 0 ? 0.34 : -0.25) - g.position.x) * (1 - Math.exp(-4 * dt));
  });
  return (
    <group position={[-15.6, 0, 10.6]}>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.14, 0.31, 0.74, 12]} />
        <meshStandardMaterial color="#874c28" />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.1, 32]} />
        <meshStandardMaterial color="#c8854b" />
      </mesh>
      <mesh position={[-0.3, 0.94, 0]}>
        <cylinderGeometry args={[0.24, 0.28, 0.2, 16]} />
        <meshStandardMaterial color="#c26526" />
      </mesh>
      <group ref={slice} position={[-0.25, 0.86, 0.09]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.19, 0.05, 24]} />
          <meshStandardMaterial color="#fff9cc" />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.29, 0.13, 0.22]} />
          <meshStandardMaterial color="#ffc656" />
        </mesh>
      </group>
      {dog && (
        <>
          <primitive object={dog.root} position={[1.67, 0, 0.78]} rotation={[0, -2, 0]} dispose={null} />
          <mesh position={[1.14, 0.1, 0.94]}>
            <cylinderGeometry args={[0.23, 0.16, 0.16, 18]} />
            <meshStandardMaterial color="#74bfd2" />
          </mesh>
        </>
      )}
    </group>
  );
}
export function Moments() {
  const meal = useWorld((s) => s.talk?.meal);
  const location = useWorld((s) => s.location);
  const bucket = useRef<Group>(null);
  useFrame(() => {
    if (bucket.current) {
      const u = since("bucket");
      bucket.current.visible = u < 3;
      bucket.current.position.y = 0.25 + 1.12 * Math.sin(Math.min(1, u / 3) * Math.PI);
    }
  });
  return (
    <>
      {meal && <Meal />}
      {location === "dusty" && (
        <group ref={bucket} visible={false}>
          <mesh>
            <cylinderGeometry args={[0.25, 0.2, 0.36, 14]} />
            <meshStandardMaterial color="#985935" />
          </mesh>
          <mesh position={[0, 0.185, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.02, 14]} />
            <meshStandardMaterial color="#6bc5ea" />
          </mesh>
        </group>
      )}
    </>
  );
}
