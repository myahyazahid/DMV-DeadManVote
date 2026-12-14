import { Island } from "./Island";
import { PierGate } from "../world/places/pier";
import { useGame } from "../game/store";
import { backdrop } from "../menu/mode";
import { preferences } from "../menu/preferences";
import { MenuWeather } from "../menu/MenuWeather";
import { office, scenes } from "../menu/scenery";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import { Group, Vector3, type Object3D } from "three";
import { isNarrating } from "../audio/narration";
import { footstep } from "../audio/sound";
import { Static } from "../world/locations";
import { DockDog } from "../world/BallotDog";
import { buildCharacter, type CastId } from "../world/toon/cast";
import { ease } from "../world/toon/geo";
import { animate, sweat, type Motion, type Rig } from "../world/toon/rig";
import { fill, shotSeconds, type ActorId } from "./scripts";
import { PROPS, SETS, fireworks, isProp, key } from "./sets";
import { finish, next, shotsOf, useCutscene } from "./store";
import { timeline } from "./timeline";
import { useReady, warmUp } from "../world/warm";

type Actor = { root: Object3D; rig?: Rig; drip?: ReturnType<typeof sweat>; motion: Motion };
/** Tokoh dan properti dirakit sekali, lalu dipakai ulang di cutscene berikutnya. */
const actors = new Map<ActorId, Actor>();
function actor(id: ActorId): Actor {
  let a = actors.get(id);
  if (!a) {
    const motion = { phase: 0, offset: actors.size * 1.3 };
    if (isProp(id)) a = { root: PROPS[id](), motion };
    else {
      const rig = buildCharacter(id as CastId);
      if(["rusty","maize","tibbs","pebble","ruby"].includes(id)){
        const k=key(); k.visible=false; k.position.set(0,-.56,.14);k.rotation.y=1.57;
        rig.armR.add(k);rig.root.userData.keeperKey=k;
      }
      a = { root: rig.root, rig, drip: sweat(rig), motion };
    }
    actors.set(id, a);
  }
  return a;
}

/** Panggung cutscene: menggantikan lokasi + pemain selama cutscene berjalan, di Canvas yang sama. */
export function Stage() {
  const active = useCutscene((s) => s.active)!;
  const camera = useThree((s) => s.camera);
  const frames = useMemo(() => timeline(active.id), [active.id]);
  const cast = useMemo(() => {
    const poses = active.id === "opening" ? Object.values(scenes) : frames;
    const ids = new Set(poses.flatMap(f => Object.keys(f.actors) as ActorId[]));
    return [...ids].map(id => ({ id, ...actor(id) }));
  }, [frames, active.id]);
  const roots = useMemo(() => cast.map((c) => c.root), [cast]);
  const sky = useMemo(() => fireworks(), []);
  const clock = useRef({ shot: -1, t: 0 });
  const look = useRef(new Vector3());
  const holder = useRef<Group>(null);
  const frame = frames[active.shot];
  const prepared = useReady(s => s.stage);
  const current = shotsOf(active.id)[active.shot];
  const { gate, tour } = current;
  const touring = !!tour;
  useLayoutEffect(() => {
    if (!touring || !("fov" in camera)) return;
    const original = camera.fov;
    return () => { camera.fov = original; camera.updateProjectionMatrix(); };
  }, [camera, touring]);
  const view = useGame(s => backdrop(s.cs?.phase));
  const menu = scenes[view];
  const set = gate && view === "town" ? SETS.dusty : SETS[frame.set];

  // cutscene tidak boleh menggantung kalau panggungnya dilepas (mis. pindah halaman)
  useEffect(
    () => () => {
      const left = useCutscene.getState().active;
      setTimeout(() => {
        const now = useCutscene.getState().active;
        if (left && now && now.resolve === left.resolve && !holder.current) finish();
      });
    },
    [],
  );

  useFrame(({ clock: time, size }, rawDt) => {
    const a = useCutscene.getState().active;
    if (!a || a !== active) return;
    const dt = Math.min(rawDt, 0.1);
    const c = clock.current;
    if (c.shot !== a.shot) {
      c.shot = a.shot;
      c.t = 0;
    }
    c.t += dt;
    const shot = shotsOf(a.id)[a.shot];
    const text = shot.line && fill(shot.line.text, a.vars);
    const seconds = shotSeconds(shot, text);

    if (shot.tour) {
      if (c.t >= seconds && !isNarrating()) next();
      return;
    }
    // kamera: satu gerakan halus per shot. Adegan tunggu bergerak bolak-balik.
    const u = shot.hold || shot.gate ? 0.5 - 0.5 * Math.cos((c.t / shot.dur) * Math.PI) : ease(0, 1, Math.min(1, c.t / seconds));
    const [p0, l0] = shot.cam;
    const [p1, l1] = shot.to ?? shot.cam;
    const mix = (i: 0 | 1 | 2, x: readonly number[], y: readonly number[]) => x[i] + (y[i] - x[i]) * u;
    camera.position.set(mix(0, p0, p1), mix(1, p0, p1), mix(2, p0, p1));
    camera.lookAt(look.current.set(mix(0, l0, l1), mix(1, l0, l1), mix(2, l0, l1)));

    if (shot.gate) {
      const aspect = size.width / size.height;
      const drift = preferences.getState().reduced ? 0 : u - .5;
      const compact = size.width <= 650;
      const offset = Math.min(3.6, aspect * menu.distance * (compact ? .18 : .14));
      camera.position.set(menu.x - offset - .6 + drift, menu.height, menu.z + menu.distance);
      camera.lookAt(menu.x - offset, compact ? 1.1 : 1.48, menu.z);
    }
    const poses: (typeof frames)[number]["actors"] = shot.gate ? menu.actors : timeline(a.id)[a.shot].actors;
    const moved = Math.min(1, c.t / shot.dur);
    for (const { id, root, rig, drip, motion } of cast) {
      const p = poses[id];
      if (!p && warming.on) continue;
      root.visible = !!p;
      if (!p) continue;
      const x = p.from[0] + (p.to[0] - p.from[0]) * moved;
      const z = p.from[1] + (p.to[1] - p.from[1]) * moved;
      const t = time.elapsedTime;
      if (!p.carriedBy) {
        root.position.set(x, p.y + Math.sin(t * 2) * (root.userData.bob ?? 0), z);
        if (shot.gate && id === "ship" && !preferences.getState().reduced) {
          root.position.z += 1.2 * Math.cos(c.t * .19);
          root.position.y += .08 * Math.sin(c.t * 1.2);
        }
        root.rotation.y = root.userData.spin ? t * root.userData.spin : p.rot;
      }
      if(root.userData.keeperKey)root.userData.keeperKey.visible=a.id==="fiveKeepers"&&a.shot<=["maize","rusty","ruby","pebble","tibbs"].indexOf(id);
      root.userData.lit?.(p.lit);
      root.userData.process?.(c.t, p.lit, preferences.getState().reduced);
      root.userData.flame?.scale.set(1 + Math.sin(t * 11) * 0.08, 1 + Math.sin(t * 8.3) * 0.16 + Math.sin(t * 17) * 0.07, 1);
      if (root.userData.roll) {
        root.userData.roll.rotation.x += dt * 5;
        root.position.y = Math.abs(Math.sin(c.t * 3.2)) * 0.45;
      }
      if (rig) {
        if (shot.gate && !preferences.getState().reduced && id === "william") {
          const glance = Math.max(0, Math.sin(c.t * .55)) ** 4;
          root.rotation.y += glance * (view === "pier" ? .82 : -.36);
        }
        if(a.id==="farewell"&&id==="william"&&a.shot>0)root.rotation.y=-2.35;
        const speaking = shot.line?.who === id;
        const walking = p.from !== p.to && moved < 1 && a.id!=="farewell";
        const rest = p.mode === "walk" || p.mode === "run" ? "idle" : p.mode;
        const mode = walking ? (p.mode ?? "walk") : speaking && rest !== "nervous" ? "talk" : (rest ?? "idle");
        const before = motion.phase;
        const lost=a.id==="fiveKeepers"&&shot.big&&Number(a.vars.maize)<Number(a.vars.fatwell);
        animate(rig, lost&&id!=="tibbs"?"nervous":mode, t, Math.min(dt, 0.05), motion);
        if (Math.floor(before / Math.PI) !== Math.floor(motion.phase / Math.PI)) footstep();
        drip?.(mode === "nervous", t);
      }
    }
    // barang bawaan mengikuti pembawanya
    for (const { id, root } of cast) {
      const by = poses[id]?.carriedBy;
      if (!by) continue;
      const o = actor(by).root;
      root.position.set(o.position.x + Math.sin(o.rotation.y) * 0.62, 0.62, o.position.z + Math.cos(o.rotation.y) * 0.62);
      root.rotation.y = o.rotation.y;
    }
    sky.group.visible = shot.fx === "fireworks" && !preferences.getState().reduced;
    if (sky.group.visible) sky.update(time.elapsedTime);

    if (shot.gate || isNarrating()) return;
    if (shot.hold ? a.released && c.t > 1.2 : c.t >= seconds) next();
  });

  return (
    <group ref={holder}>
      {tour ? <Island game id={tour.id} speaking={current.line?.who} seconds={() => {
        const elapsed = clock.current.shot === active.shot ? clock.current.t : 0;
        const t = preferences.getState().reduced ? .5 : Math.min(1, elapsed / shotSeconds(current, current.line?.text));
        return tour.from + (tour.until - tour.from) * t;
      }} /> : <>
      {gate && <MenuWeather view={view} />}
      {gate && view === "office" ? <>
        <Static id="title-office" build={office} />

      </> : <Static id={set.base} build={set.build} copy />}
      {gate && view !== "office" && <group position={[0,.08,menu.z - .62]}><DockDog maize/></group>}
      {set.base === "pier" && !(gate && view === "office") && <PierGate counted={frame.set === "pierDay"} />}
      {active.id==="farewell"&&<DockDog maize chase={active.shot>0}/>}
      {((active.id === "endingMaize" && active.shot >= 2) || (active.id === "endingFatwell" && active.shot >= 1)) &&
        <DockDog maize={active.id === "endingMaize"} />}
      {gate && !prepared && <Prepare frames={frames} cast={roots} />}
      {cast.map((c) => (
        <primitive key={c.id} object={c.root} dispose={null} />
      ))}
      <primitive object={sky.group} />
      </>}
    </group>
  );
}

/** Selagi layar judul tampil, latar dan tokoh film dirakit lalu dipanaskan, supaya pergantian adegan tidak tersendat. */
function Prepare({ frames, cast }: { frames: ReturnType<typeof timeline>; cast: Object3D[] }) {
  const sets = useMemo(() => [...new Map(frames.map((f) => [SETS[f.set].base, SETS[f.set]])).values()], [frames]);
  const [n, setN] = useState(1);
  const group = useRef<Group>(null);
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    if (useReady.getState().stage) return;
    if (n <= sets.length) {
      const id = setTimeout(() => setN(n + 1), 120);
      return () => clearTimeout(id);
    }
    warming.on = true; // tokoh yang belum tampil dibiarkan diatur pemanasan, bukan Stage
    void warmUp([group.current!, ...cast.filter((c) => !c.visible)], gl, camera, scene).finally(() => {
      warming.on = false;
      useReady.setState({ stage: true });
    });
  }, [n, sets, cast, gl, camera, scene]);
  return (
    <group ref={group} visible={false}>
      {sets.slice(1, n).map((s) => (
        <Static key={s.base} id={s.base} build={s.build} copy />
      ))}
    </group>
  );
}
const warming = { on: false };
