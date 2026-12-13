import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3, type Group } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { isDown } from "./input";
import { Kotak } from "./Kotak";
import type { LocationDef } from "./locations";
import { useWorld, type Interactable } from "./store";

const WALK = 4;
const RUN = 8;
const RADIUS = 0.4;

function blocked(x: number, z: number, def: LocationDef) {
  const [bx, bz] = def.bounds;
  if (Math.abs(x) > bx || Math.abs(z) > bz) return true;
  return def.colliders.some((c) => Math.abs(x - c.x) < c.w / 2 + RADIUS && Math.abs(z - c.z) < c.d / 2 + RADIUS);
}

/**
 * Kotak + kamera orbit third-person. WASD/panah = jalan relatif kamera, Shift = lari,
 * E = interaksi (ditangani lewat `onInteract`), mouse drag = putar kamera, scroll = zoom.
 */
export function Player({ def, onInteract }: { def: LocationDef; onInteract: (i: Interactable) => void }) {
  const body = useRef<Group>(null);
  const controls = useRef<OrbitControlsImpl>(null);
  const speed = useRef(0);
  const { camera } = useThree();
  const spawn = useWorld((s) => s.spawn);
  const location = useWorld((s) => s.location);
  const setNearby = useWorld((s) => s.setNearby);
  const tmp = useRef({ fwd: new Vector3(), right: new Vector3(), move: new Vector3() });

  // reset posisi + kamera tiap pindah lokasi
  useEffect(() => {
    const g = body.current;
    if (!g) return;
    g.position.set(spawn[0], 0, spawn[1]);
    g.rotation.y = Math.PI;
    camera.position.set(spawn[0], 5.5, spawn[1] + 8);
    controls.current?.target.set(spawn[0], 1.2, spawn[1]);
    controls.current?.update();
  }, [location, spawn, camera]);

  // E untuk interaksi
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const n = useWorld.getState().nearby;
      if (n) onInteract(n);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onInteract]);

  useFrame((_, rawDt) => {
    const g = body.current;
    const ctl = controls.current;
    if (!g || !ctl) return;
    const dt = Math.min(rawDt, 0.05);
    const { fwd, right, move } = tmp.current;

    // arah relatif kamera (bidang XZ)
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();
    right.crossVectors(fwd, new Vector3(0, 1, 0));
    move.set(0, 0, 0);
    if (isDown("KeyW") || isDown("ArrowUp")) move.add(fwd);
    if (isDown("KeyS") || isDown("ArrowDown")) move.sub(fwd);
    if (isDown("KeyD") || isDown("ArrowRight")) move.add(right);
    if (isDown("KeyA") || isDown("ArrowLeft")) move.sub(right);

    const running = isDown("ShiftLeft") || isDown("ShiftRight");
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar((running ? RUN : WALK) * dt);
      const px = g.position.x;
      const pz = g.position.z;
      // geser per sumbu supaya bisa "meluncur" di sepanjang dinding
      if (!blocked(px + move.x, pz, def)) g.position.x += move.x;
      if (!blocked(g.position.x, pz + move.z, def)) g.position.z += move.z;
      const targetYaw = Math.atan2(move.x, move.z);
      let d = targetYaw - g.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 12);
      speed.current = running ? 2 : 1;
      // kamera ikut bergeser sejauh pemain bergeser
      const dx = g.position.x - px;
      const dz = g.position.z - pz;
      camera.position.x += dx;
      camera.position.z += dz;
    } else {
      speed.current = 0;
    }
    ctl.target.set(g.position.x, 1.2, g.position.z);
    ctl.update();

    // interaksi terdekat
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of def.interactables) {
      const d = Math.hypot(it.x - g.position.x, it.z - g.position.z);
      if (d < it.radius && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    setNearby(best);
  });

  return (
    <>
      <Kotak ref={body} speedRef={speed} />
      <OrbitControls
        ref={controls}
        enablePan={false}
        minDistance={4}
        maxDistance={16}
        minPolarAngle={0.25}
        maxPolarAngle={1.35}
        enableDamping
      />
    </>
  );
}
