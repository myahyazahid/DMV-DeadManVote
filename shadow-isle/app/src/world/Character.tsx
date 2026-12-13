import { useFrame } from "@react-three/fiber";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, type MutableRefObject } from "react";
import type { Group } from "three";
import { anvil, footstep, sfx } from "../audio/sound";
import { Label } from "./Label";
import { playerPos, useWorld, type Interactable, type Lines } from "./store";
import { buildCharacter, type CastId } from "./toon/cast";
import { G } from "./toon/geo";
import { pickaxe } from "./toon/props";
import { animate, DIG_HIT, digSwing, sweat, type Mode } from "./toon/rig";

/** Kehalusan tokoh di peta; dilihat dari jauh, jadi tidak perlu sehalus cutscene. */
const MAP_DETAIL = 0.55;

/** Karakter pemain. `speed` 0 diam, 1 jalan, 2 lari, 3 di udara, -1 menggali. */
export const PlayerCharacter = forwardRef<Group, { who: CastId; speedRef: MutableRefObject<number> }>(function PlayerCharacter(
  { who, speedRef },
  ref,
) {
  const { rig, tool } = useMemo(() => {
    const rig = buildCharacter(who, MAP_DETAIL);
    const tool = G(rig.armR, [0, -0.5, 0], [2.35, 0, 0]);
    pickaxe(tool, [0, -0.2, 0], [0, Math.PI / 2, 0]);
    return { rig, tool };
  }, [who]);
  const motion = useRef({ phase: 0, offset: 0 });
  const swing = useRef(0);
  useImperativeHandle(ref, () => rig.root, [rig]);
  useFrame(({ clock }, dt) => {
    const s = speedRef.current;
    const digging = s < 0;
    const before = motion.current.phase;
    const mode: Mode = digging ? "dig" : s > 2 ? "jump" : s > 1 ? "run" : s > 0 ? "walk" : "idle";
    animate(rig, mode, clock.elapsedTime, Math.min(dt, 0.05), motion.current);
    // satu langkah tiap setengah putaran kaki
    if (Math.floor(before / Math.PI) !== Math.floor(motion.current.phase / Math.PI)) footstep();
    tool.visible = digging;
    const c = digSwing(clock.elapsedTime);
    if (digging && swing.current < DIG_HIT && c >= DIG_HIT) sfx("dig", 0.92 + Math.random() * 0.16);
    swing.current = c;
  });
  return <primitive object={rig.root} dispose={null} />;
});

const SEE = 7; // jarak NPC mulai menoleh ke pemain
const GREET = 2.6; // jarak NPC menyapa
const FAR = 48; // lebih jauh dari ini tidak digambar

/** Tokoh di peta. `path` = titik-titik yang dikelilingi berjalan; tanpa itu ia berdiri di tempat. */
export type Person = {
  id: string;
  who: CastId;
  name: string;
  x: number;
  z: number;
  rot?: number;
  lines?: Lines;
  label?: string;
  path?: [number, number][];
  /** pejalan: berlari, bukan berjalan */
  run?: boolean;
  /** pose saat tidak ada yang mengajak bicara */
  pose?: Mode;
};
/** Interaksi "ajak bicara". Posisinya diperbarui saat tokohnya berjalan. */
const chats = new Map<string, Interactable>();
export const chat = (p: Person): Interactable => {
  const i: Interactable = {
    id: p.id, label: p.label ?? `Talk to ${p.name}`, x: p.x, z: p.z, radius: p.path ? 2.1 : 1.8,
    action: { kind: "talk", who: p.who, name: p.name, lines: p.lines ?? [] },
  };
  chats.set(p.id, i);
  return i;
};

/** Penduduk: menoleh, melambai saat didekati, menggerakkan mulut saat bicara. `nervous` = gelisah (petunjuk interogasi). */
export function Npc({ p, ground, nervous = false }: { p: Person; ground?: (x: number, z: number) => number; nervous?: boolean }) {
  const { who, x, z, rot = 0 } = p;
  const { rig, drip, pick } = useMemo(() => {
    const rig = buildCharacter(who, MAP_DETAIL);
    const pick = G(rig.armR, [0, -0.5, 0], [2.35, 0, 0]);
    if (p.pose === "dig") pickaxe(pick, [0, -0.2, 0], [0, Math.PI / 2, 0]);
    return { rig, drip: sweat(rig), pick };
  }, [who, p.pose]);
  const motion = useRef({ phase: 0, offset: Math.abs(x * 1.7 + z * 0.9) % 5 });
  const st = useRef({ near: false, until: 0, leg: 0, wait: 1 + (Math.abs(x) % 3), swing: 0 });
  const holder = useRef<Group>(null);
  useEffect(() => {
    holder.current?.position.set(x, ground?.(x, z) ?? 0, z);
    rig.root.rotation.y = rot;
  }, [rig, x, z, rot, ground]);
  useFrame(({ clock, camera }, rawDt) => {
    const g = holder.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    const dx = playerPos.x - g.position.x;
    const dz = playerPos.z - g.position.z;
    const d = Math.hypot(dx, dz);
    const talking = useWorld.getState().talk;
    // terlalu jauh, atau menghalangi kamera di belakang pemain: tidak digambar
    const toCam = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z);
    const blocking = toCam < 3.6 && toCam < Math.hypot(camera.position.x - playerPos.x, camera.position.z - playerPos.z) - 0.5;
    g.visible = d < FAR && (talking?.id === p.id || !blocking);
    const speaking = talking?.id === p.id && !talking.lines[talking.i].startsWith("*");
    const near = d < GREET;
    if (near && !s.near) s.until = t + 1.8;
    s.near = near;

    // berjalan keliling, berhenti sebentar di tiap titik atau saat pemain mendekat
    let walking = false;
    if (p.path && d > GREET && talking?.id !== p.id) {
      const [tx, tz] = p.path[s.leg];
      const gx = tx - g.position.x;
      const gz = tz - g.position.z;
      const left = Math.hypot(gx, gz);
      if (s.wait > 0) s.wait -= dt;
      else if (left < 0.15) {
        s.leg = (s.leg + 1) % p.path.length;
        s.wait = p.run ? Math.random() : 1 + Math.random() * 3.5;
      } else {
        const v = Math.min(left, (p.run ? 4.2 : 1.5) * dt);
        g.position.x += (gx / left) * v;
        g.position.z += (gz / left) * v;
        if (ground) g.position.y = ground(g.position.x, g.position.z);
        turn(rig.root, Math.atan2(gx, gz), dt);
        walking = true;
      }
      const spot = chats.get(p.id);
      if (spot) [spot.x, spot.z] = [g.position.x, g.position.z];
    }
    if (!g.visible) return;
    let yaw = 0;
    if (d < SEE && !walking) {
      // yang diajak bicara atau pejalan berbalik badan; lainnya cukup menoleh
      if (talking?.id === p.id || (p.path && near)) turn(rig.root, Math.atan2(dx, dz), dt);
      yaw = Math.atan2(dx, dz) - rig.root.rotation.y;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      yaw = Math.abs(yaw) > 2.2 ? 0 : Math.max(-0.9, Math.min(0.9, yaw));
    } else if (!p.path && d > SEE) turn(rig.root, rot, dt);
    const busy = p.pose && d > GREET;
    const mode: Mode = walking ? (p.run ? "run" : "walk") : nervous ? "nervous" : speaking ? "talk" : t < s.until ? "wave" : busy ? p.pose! : "idle";
    animate(rig, mode, t, dt, motion.current, yaw);
    pick.visible = mode === "dig";
    const c = digSwing(t + motion.current.offset);
    if ((mode === "work" || mode === "dig") && s.swing < DIG_HIT && c >= DIG_HIT && d < 12) (mode === "work" ? anvil : () => sfx("dig", 1.2))();
    s.swing = c;
    drip(nervous, t);
  });
  return (
    <group ref={holder}>
      <primitive object={rig.root} dispose={null} />
      <Label p={[0, 2.72 * rig.root.scale.y, 0]} text={p.name} />
    </group>
  );
}
export function turn(o: { rotation: { y: number } }, to: number, dt: number, k = 8) {
  const d = to - o.rotation.y;
  o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * k));
}
