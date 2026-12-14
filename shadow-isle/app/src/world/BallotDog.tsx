import {returnedStick} from "./Keepsakes";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Mesh } from "three";
import { CALLS } from "../audio/sound";
import { gustStrength } from "./toon/breeze";
import { useGame } from "../game/store";
import { BALLOTS, useBallots } from "./ballots";
import { turn } from "./Character";
import { hearts, pulse, since } from "./fx";
import { blocked } from "./ground";
import type { LocationDef } from "./places/kit";
import { playerPos, useWorld, type Interactable, type LocationId } from "./store";
import { animateBeast, buildBeast } from "./toon/animals";

const key = "dmv.ballot.friend";
const followDistance = 2.6;
const stayDistance = 4;
const friend = () => localStorage.getItem(key) === "1";
const spot: Interactable = {
  id: "dog",
  x: 2,
  z: 10.5,
  radius: 2,
  label: "Pet Ballot",
  action: {
    kind: "do",
    run() {
      localStorage.setItem(key, "1");
      pulse("dog");
      CALLS.dog(1);
      hearts(spot.x, playerPos.y + 1.15, spot.z);
      useWorld.getState().showToast("Ballot · F to play fetch · R to stay or follow");
    },
  },
};
export function nearbyDog() {
  return useWorld.getState().location === "dusty" || friend() ? spot : null;
}
export function BallotDog({ at, def }: { at: LocationId; def: LocationDef }) {
  const dog = useMemo(() => buildBeast("dog"), []);
  const stick = useRef<Mesh>(null);
  const s = useRef({
    first: true,
    joined: friend(),
    staying: false,
    retreat: 0,
    x: 2,
    z: 10.5,
    stuck: 0,
    tracking: false,
    gaitSpeed: 0,
    rest: 0,
    bark: 0,
    scent: "",
    fetch: null as null | { x: number; z: number; fromX: number; fromZ: number; age: number; back: boolean },
  });
  const motion = useRef({ phase: 0, offset: 0, graze: 0 });
  const safe = (x: number, z: number) => !blocked(x, z, def, undefined, 0.23) && !def.water?.(x, z);
  useEffect(() => {
    function play(e: KeyboardEvent) {
      const m = s.current,
        w = useWorld.getState(),
        g = useGame.getState();
      if (
        (e.code !== "KeyF" && e.code !== "KeyR") ||
        e.ctrlKey || e.altKey || e.metaKey ||
        (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable=true]") ||
        e.repeat ||
        !m.joined ||
        m.fetch ||
        w.talk ||
        w.trip ||
        w.mapOpen ||
        w.scenic ||
        w.digging ||
        g.panel ||
        g.judgeOpen ||
        g.busy
      )
        return;
      const { x, z, yaw } = playerPos;
      if (e.code === "KeyR") {
        m.staying = !m.staying;
        m.retreat = m.staying ? 1.5 : 0;
        m.stuck = 0;
        CALLS.dog(0.7);
        return w.showToast(m.staying ? "Ballot will wait here. Press R to call him." : "Ballot is following you.");
      }
      if (Math.hypot(m.x - x, m.z - z) > 3) return;
      let r = 0.25;
      for (; r <= 6; r += 0.25) if (!safe(x + r * Math.sin(yaw), z + r * Math.cos(yaw))) break;
      if (r < 2.5) return w.showToast("Face an open stretch of ground first.");
      m.staying = false;
      m.retreat = 0;
      m.fetch = { x: x + (r - 0.25) * Math.sin(yaw), z: z + (r - 0.25) * Math.cos(yaw), fromX: x, fromZ: z, age: 0, back: false };
      CALLS.dog(0.7);
    }
    addEventListener("keydown", play);
    return () => removeEventListener("keydown", play);
  }, [def]);
  useFrame(({ clock, camera }, raw) => {
    const t = clock.elapsedTime,
      dt = Math.min(0.08, raw),
      m = s.current,
      o = dog.root;
    const { x, z, yaw } = playerPos;
    const happy = since("dog");
    if (!m.joined && happy < 2) m.joined = true;
    if (useWorld.getState().talk?.meal || (!m.joined && at !== "dusty")) {
      o.visible = false;
      return;
    }
    let d = Math.hypot(m.x - x, m.z - z);
    if (m.joined && !m.staying && (m.first || d > 13 || m.stuck > 2.5)) {
      for (let i = 0; i < 16; i++) {
        const a = yaw + 1.6 + i * 0.4,
          nx = x + followDistance * Math.sin(a),
          nz = z + followDistance * Math.cos(a);
        if (safe(nx, nz)) {
          m.x = nx;
          m.z = nz;
          m.stuck = 0;
          m.fetch = null;
          d = followDistance;
          break;
        }
      }
    }
    m.first = false;
    const f = m.fetch;
    if (f) f.age += dt;
    const chasing = f && !f.back;
    const tx = chasing ? f.x : m.joined ? x : 2 + Math.sin(0.7 * t) * 1.5;
    const tz = chasing ? f.z : m.joined ? z : 10.5 + Math.cos(0.7 * t);
    const left = Math.hypot(tx - m.x, tz - m.z);
    let speed = 0;
    const stop = chasing ? 0.3 : f ? 1.38 : m.joined ? followDistance : 0.18;
    // Only back away briefly, so walking up to a waiting dog is still possible.
    m.retreat = d >= stayDistance - .02 ? 0 : Math.max(0, m.retreat - dt);
    // Leave room to settle before restarting, including on the roaming path.
    const tracking = m.joined && !f;
    const margin = f ? .02 : m.tracking ? .02 : tracking ? .25 : .09;
    const following = !m.staying && left > stop + margin && (m.joined || d > 2) && (happy > 1.25 || !!f);
    m.tracking = following;
    if (m.retreat || following) {
      const a = m.retreat ? Math.atan2(m.x - x, m.z - z) : Math.atan2(tx - m.x, tz - m.z);
      const pace = tracking ? Math.min(9, (left - stop) * 8) : f ? (left > 4 ? 9 : 5) : 1.3;
      const step = m.retreat ? Math.min(stayDistance - d, dt * 4)
        : Math.min(left - stop, dt * pace);
      for (const angle of [a, a + 0.58, a - 0.58, a + 1.18, a - 1.18]) {
        const nx = m.x + Math.sin(angle) * step,
          nz = m.z + Math.cos(angle) * step;
        if (!safe(nx, nz)) continue;
        m.x = nx;
        m.z = nz;
        speed = step / Math.max(0.001, dt);
        turn(o, angle, dt, 10);
        break;
      }
      m.stuck = !speed ? m.stuck + dt : 0;
    } else {
      m.stuck = 0;
      if (f && left <= stop + 0.04 && f.age > 0.6) {
        if (!f.back) f.back = true;
        else {
          m.fetch = null;
          hearts(m.x, playerPos.y + 1.1, m.z);
          useWorld.getState().showToast("Good boy, Ballot!");returnedStick();
        }
      }
    }
    m.rest = speed < 0.1 ? m.rest + dt : 0;
    const y = def.land.at(m.x, m.z);
    o.position.set(m.x, y, m.z);
    o.visible = d < 38 && Math.hypot(camera.position.x - m.x, camera.position.z - m.z) > 1.1;
    spot.x = m.x;
    spot.z = m.z;
    stick.current!.visible = !!m.fetch;
    if (f) {
      const u = Math.min(1, f.age / 0.6);
      if (f.back) stick.current!.position.set(m.x + 0.7 * Math.sin(o.rotation.y), y + 0.75, m.z + 0.7 * Math.cos(o.rotation.y));
      else
        stick.current!.position.set(
          f.fromX + (f.x - f.fromX) * u,
          def.land.at(f.x, f.z) + 0.07 + 1 - u + Math.sin(u * Math.PI) * 1.7,
          f.fromZ + (f.z - f.fromZ) * u,
        );
      stick.current!.rotation.set(0, f.back ? o.rotation.y : 0, Math.PI * 0.5 + Math.PI * 2 * u);
      if (f.age > 10) m.fetch = null;
    }
    const w = useWorld.getState();
    const clue =
      m.joined &&
      !m.staying &&
      !f &&
      !w.talk &&
      !w.scenic &&
      !w.mapOpen &&
      BALLOTS[at].find((b) => !useBallots.getState().found.includes(b.id) && Math.hypot(b.at[0] - m.x, b.at[2] - m.z) < 5);
    if (clue && m.scent !== clue.id) {
      m.scent = clue.id;
      CALLS.dog(0.48);
      w.showToast("Ballot smells burnt paper nearby.");
    }
    if (at === "dusty" && m.joined && t > m.bark && Math.hypot(m.x - 22.8, m.z - 0.6) < 4 && !w.talk) {
      m.bark = t + 20;
      CALLS.dog(0.85);
    }
    if (!speed && (clue || m.joined || d <= 2))
      turn(o, Math.atan2((clue ? clue.at[0] : x) - m.x, (clue ? clue.at[2] : z) - m.z), dt);
    const sleeping = m.joined && !f && m.rest > 6 && happy > 3 && !clue;
    // Limit leg cadence at sprint speed and ease out the last stride.
    m.gaitSpeed += (Math.min(speed, 3.4) - m.gaitSpeed) * (1 - Math.exp(-dt * 16));
    animateBeast(dog, t, dt, motion.current, { speed: m.gaitSpeed, happy, graze: !!clue || sleeping });
    const k = 1 - Math.exp(-dt * 5);
    o.rotation.z += ((sleeping ? 1.29 : 0) - o.rotation.z) * k;
    if (sleeping) o.position.y += 0.12;
    const gust = gustStrength.value;
    dog.head.rotation.z = sleeping ? 0 : gust * (.22 + .1 * Math.sin(14 * t));
    if (!sleeping && !clue) dog.head.rotation.x += .26 * gust;
  });
  return (
    <>
      <primitive object={dog.root} dispose={null} />
      <mesh ref={stick} visible={false}>
        <cylinderGeometry args={[0.038, 0.049, 0.77, 7]} />
        <meshStandardMaterial color="#824822" />
      </mesh>
    </>
  );
}

export function DockDog({ maize,chase=false }: { maize: boolean;chase?:boolean }) {
  const dog = useMemo(() => buildBeast("dog"), []);
  const motion = useRef({ phase: 0, offset: 0, graze: 0 });
  const run=useRef(0);
  useFrame(({clock},dt)=>{
    if(chase){
      run.current=Math.min(1,run.current+dt/4.4);
      dog.root.position.set(-.79+1.45*run.current,0,.92+9.6*run.current);
      dog.root.rotation.y=run.current===1?.57:.15;
    }
    animateBeast(dog,clock.elapsedTime,dt,motion.current,{speed:chase&&run.current<1?2.5:0,happy:maize?0:5});
  });
  return (
    <primitive
      object={dog.root}
      dispose={null}
      position={maize ? [-0.79, 0, 0.92] : [3.85, 0, 1.29]}
      rotation={[0, maize ? 0.67 : -0.82, 0]}
    />
  );
}
