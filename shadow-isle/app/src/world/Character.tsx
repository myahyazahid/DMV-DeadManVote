import { propsFor } from "../menu/gesture";
import { preferences } from "../menu/preferences";
import { useFrame } from "@react-three/fiber";
import { forwardRef, useLayoutEffect, useImperativeHandle, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useGame } from "../game/store";
import type { MotionState } from "./movement";
import { actor } from "./acting";
import { performanceState, action } from "./actions";
import { period } from "./Daylight";
import { porchLine, routine } from "./routine";
import { Group } from "three";
import { useCutscene } from "../cutscene/store";
import { useDialogue } from "../audio/narration";
import { groundStep } from "../audio/Field";
import { anvil, sfx } from "../audio/sound";
import { Label } from "./Label";
import { playerPos, useWorld, type Interactable, type Lines } from "./store";
import { buildCharacter, type CastId } from "./toon/cast";
import { Mesh, MeshStandardMaterial, CylinderGeometry, TorusGeometry } from "three";
import {rideMotion} from "./Ride";
import {rough} from "./Weather";
import { book } from "./casebook";
import {detailRange} from "./quality";
import { G,bake } from "./toon/geo";
import { pickaxe } from "./toon/props";
import { ballot } from "./toon/things";
import { since } from "./fx";
import type { Motion } from "./toon/rig";
import { animate, DIG_HIT, digSwing, sweat, type Mode } from "./toon/rig";

/** Kehalusan tokoh di peta; dilihat dari jauh, jadi tidak perlu sehalus cutscene. */
const MAP_DETAIL = 0.55;

/** Karakter pemain. `speed` 0 diam, 1 jalan, 2 lari, 3 di udara, -1 menggali. */
export const PlayerCharacter = forwardRef<Group, { who: CastId; speedRef: MutableRefObject<number>; movement: MutableRefObject<MotionState> }>(function PlayerCharacter(
  { who, speedRef, movement },
  ref,
) {
  const { rig, tool, paper, lens, baseScale } = useMemo(() => {
    const rig = buildCharacter(who, MAP_DETAIL);
    const tool = G(rig.armR, [0, -0.5, 0], [2.35, 0, 0]);
    pickaxe(tool, [0, -0.2, 0], [0, Math.PI / 2, 0]);
    const paper = ballot();
    rig.body.add(paper);
    paper.position.set(0, 0.84, 0.64);
    paper.scale.setScalar(0.76);
    paper.rotation.x = -0.65;
    paper.visible = false;
    const lens = G(rig.armL,[0,-.49,0],[1.57,0,0]);
    const brass=new MeshStandardMaterial({color:"#f7be63"});
    const rim=new Mesh(new TorusGeometry(.2,.03,8,24),brass);
    rim.position.y=.34;
    const stem=new Mesh(new CylinderGeometry(.035,.035,.26),brass);
    stem.position.y=.08;
    lens.add(rim,stem);
    return { rig, tool, paper, lens, baseScale: rig.root.scale.clone() };
  }, [who]);
  const props=useMemo(()=>propsFor(rig,lens),[rig,lens]);
  const motion = useRef<Motion & { still: number }>({ phase: 0, offset: 0, still: 0 });
  const act = useMemo(()=>actor(rig),[rig]);
  const meal = useMemo(()=>action("maize","eat",0,0,()=>{}),[rig]);
  const swing = useRef(0);
  const pivot=useMemo(()=>new Group(),[]);
  useImperativeHandle(ref, () => pivot, [pivot]);
  useFrame(({ clock }, dt) => {
    const s = speedRef.current;
    const digging = s < 0;
    const before = motion.current.phase;
    const mode: Mode = digging ? "dig" : s > 2 ? "jump" : s > 1 ? "run" : s > 0 ? "walk" : "idle";
    const m = motion.current;
    const w = useWorld.getState();
    m.still = s === 0 && !w.mapOpen && !w.scenic ? m.still + Math.min(dt, 0.15) : 0;
    const rest = m.still % 24;
    const sound = since("bell") < 1.4 ? [-22.55, -4.15] : since("blast") < 1.2 ? [-9, 12.6] : null;
    const diff = sound ? Math.atan2(sound[0] - playerPos.x, sound[1] - playerPos.z) - pivot.rotation.y : 0;
    const yaw = Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(diff), Math.cos(diff))));
    m.gesture = undefined;
    if (m.still > 0) {
      if (performanceState.current?.pose==="piano" && !w.talk) m.gesture="piano";
      else if (since("dog") < 1.3 || since("pet-animal")<1.25) m.gesture = "pet";
      else if (w.talk?.id === "rest-bench") m.gesture = "sit";
      else if (w.talk?.id === "campfire" || w.talk?.id === "camp-v") m.gesture = "kneel";
      else if (sound) m.gesture = "listen";
      else if (since("examining") < 2.2) m.gesture = "inspect";
      else if (since("found") < 1.7) m.gesture = "happy";
      else if (since("cold") < 1.5 || w.talk?.id.startsWith("grave-")) m.gesture = "sad";
      else if (!w.talk) {
        if (rest > 4 && rest < 5.4) m.gesture = "hat";
        if (rest > 10 && rest < 11.6) m.gesture = "brush";
        if (rest > 19 && rest < 21) m.gesture = "yawn";
      }
    }
    const scene=performanceState.current;
    if (scene && scene.pose!=="bench" && scene.pose!=="piano") {
      m.gesture=["search","mourn","listen","warm","pan","touch","catch"].includes(scene.pose)
        || ["oasis-drink","sandcastle","bones-sign"].includes(scene.id) ? "kneel" : undefined;
    }
    paper.visible = m.gesture === "inspect";
    const stride = s === 1 || s === 2 ? Math.max(.55, movement.current.pace / (s === 1 ? 5 : 8.5)) : 1;
    const answering = w.talk?.who === "william" || (w.talk?.playerOpens && w.talk.i === 0);
    animate(rig, answering ? "talk" : mode, clock.elapsedTime, Math.min(dt, 0.05) * stride, m, yaw);
    lens.visible=book.getState().lens&&!digging&&!paper.visible;
    if(lens.visible)rig.armL.rotation.x=(-1.94+.12*Math.sin(clock.elapsedTime*3))*Math.min(1,since("magnify")*3);
    const { lean, impact } = movement.current;
    const squash = .052 * impact;
    rig.root.scale.set(1 + squash / 2, 1 - squash, 1 + squash / 2).multiply(baseScale);
    rig.root.rotation.z = -lean;
    const seat=rideMotion.height;
    rig.root.position.y=seat*1.19+.24*Math.sin(Math.PI*seat);
    if(seat>0){
      rig.armL.rotation.x=rig.armR.rotation.x=-1.14*seat;
      rig.legL.rotation.z=.97*seat;rig.legR.rotation.z=-.97*seat;
      rig.legL.rotation.x=rig.legR.rotation.x=-.5*seat;
    }
    const game=useGame.getState();
    const kind=w.mapOpen?"map":game.judgeOpen?"eye":game.panel==="book"?"book":"";
    if(kind){paper.visible=false;lens.visible=false;}
    props.update(preferences.getState().reduced?"":kind,dt,playerPos.yaw+Math.PI-pivot.rotation.y);
    if (w.talk?.meal) meal.time=(meal.time+dt)%meal.duration;
    else meal.time=0;
    if (scene || w.talk?.meal) lens.visible=paper.visible=false;
    act(w.talk?.meal ? meal : scene, Math.min(.05,dt));
    // satu langkah tiap setengah putaran kaki
    if (!seat && Math.floor(before / Math.PI) !== Math.floor(motion.current.phase / Math.PI)) groundStep();
    tool.visible = digging;
    const c = digSwing(clock.elapsedTime);
    if (digging && swing.current < DIG_HIT && c >= DIG_HIT) sfx("dig", 0.92 + Math.random() * 0.16);
    swing.current = c;
  });
  return <primitive object={pivot}><primitive object={props.turn}><primitive object={rig.root} dispose={null} /></primitive></primitive>;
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
  mobile?: boolean;
  /** pejalan: berlari, bukan berjalan */
  run?: boolean;
  /** pose saat tidak ada yang mengajak bicara */
  pose?: Mode;
};
/** Interaksi "ajak bicara". Posisinya diperbarui saat tokohnya berjalan. */
const chats = new Map<string, Interactable>();
export const chat = (p: Person): Interactable => {
  const i: Interactable = {
    id: p.id, label: p.label ?? `Talk to ${p.name}`, x: p.x, z: p.z, radius: p.path || p.mobile ? 2.1 : 1.8,
    action: { kind: "talk", who: p.who, name: p.name, lines: p.lines ?? [] },
  };
  chats.set(p.id, i);
  return i;
};

/** Penduduk: menoleh, melambai saat didekati, menggerakkan mulut saat bicara. `nervous` = gelisah (petunjuk interogasi). */
export function Npc({ p, ground, nervous = false }: { p: Person; ground?: (x: number, z: number) => number; nervous?: boolean }) {
  const showName=useWorld(s=>!s.talk);
  const { who, x, z, rot = 0 } = p;
  const time = useGame(s => period(s.cs));
  const plan = useMemo(() => routine(p, time), [p, time]);
  const [line, setLine] = useState("");
  const quiet = useGame(s => !!s.panel || s.judgeOpen);
  const exploring = useWorld(s => !s.scenic && !s.mapOpen && !s.trip && !s.talk);
  const film = useCutscene(s => !!s.active);
  useDialogue(exploring && !quiet && !film ? line : undefined, who);
  const currentLine = useRef("");
  const { rig, drip, pick } = useMemo(() => {
    const rig = buildCharacter(who, MAP_DETAIL);
    const pick = G(rig.armR, [0, -0.5, 0], [2.35, 0, 0]);
    if (p.pose === "dig") pickaxe(pick, [0, -0.2, 0], [0, Math.PI / 2, 0]);
    return { rig, drip: sweat(rig), pick };
  }, [who, p.pose]);
  const distant=useMemo(()=>{
    const model=buildCharacter(who,.22).root;
    model.traverse(o=>{o.userData.joint=false;o.castShadow=false});
    model.visible=false;
    return bake(model);
  },[who]);
  const motion = useRef({ phase: 0, offset: Math.abs(x * 1.7 + z * 0.9) % 5 });
  const st = useRef({ near: false, until: 0, leg: 0, wait: 1 + (Math.abs(x) % 3), swing: 0 });
  const holder = useRef<Group>(null);
  useLayoutEffect(() => {
    const [sx, sz] = plan.start;
    holder.current?.position.set(sx, ground?.(sx, sz) ?? 0, sz);
    const spot = chats.get(p.id);
    if (spot) [spot.x, spot.z] = plan.start;
    st.current.leg = 0;
    st.current.wait = plan.run ? 0 : .6;
    rig.root.rotation.y = rot;
  }, [rig, plan, rot, ground, p.id]);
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
    const distance=Math.hypot(camera.position.x-playerPos.x,camera.position.z-playerPos.z);
    const across=Math.abs(dx*(camera.position.z-playerPos.z)-dz*(camera.position.x-playerPos.x))/Math.max(.1,distance);
    const blocking = toCam < distance-.35 && across < (performanceState.current?1.28:.83) && toCam < 5;
    g.visible = d < FAR && (talking?.id === p.id || !blocking);
    const speaking = talking?.id === p.id && !(talking.playerOpens && talking.i === 0) && !talking.lines[talking.i].startsWith("*");
    const near = d < GREET;
    if (near && !s.near) s.until = t + 1.8;
    if (d<10 && (since("bell")<.4 || since("piano")<.4 || since("bucket")<.35)) s.until=t+1.4;
    s.near = near;

    // berjalan keliling, berhenti sebentar di tiap titik atau saat pemain mendekat
    let walking = false;
    if (plan.path && s.leg < plan.path.length && d > GREET && talking?.id !== p.id) {
      const [tx, tz] = plan.path[s.leg];
      const gx = tx - g.position.x;
      const gz = tz - g.position.z;
      const left = Math.hypot(gx, gz);
      if (s.wait > 0) s.wait -= dt;
      else if (left < 0.15) {
        s.leg = plan.finish ? s.leg + 1 : (s.leg + 1) % plan.path.length;
        s.wait = plan.run ? Math.random() * .4 : plan.finish ? .12 : 1 + Math.random() * 3.5;
        if (!plan.run && !plan.finish && Math.random() < .28) s.until = t + 1;
      } else {
        const v = Math.min(left, (plan.run ? 4.2 : 1.5) * dt);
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
    distant.visible=d>detailRange()&&!speaking&&!walking;
    rig.root.visible=!distant.visible;
    if(distant.visible){distant.rotation.y=rig.root.rotation.y;return}
    let yaw = 0;
    const arrived = plan.finish && s.leg === plan.path?.length;
    const mate = chats.get(p.id === "penny" ? "pete" : "penny");
    const social = time === "sunset" && arrived && (p.id === "penny" || p.id === "pete")
      && mate && Math.hypot(mate.x - g.position.x, mate.z - g.position.z) < 3.4 && !talking && d < 13;
    const words = social ? porchLine(p.id, t) : "";
    if (currentLine.current !== words) setLine(currentLine.current = words);
    if (talking?.meal && p.id==="maize") turn(rig.root,1.45,dt);
    else if (arrived && !near) turn(rig.root, plan.facing ?? rot, dt);
    else if (d < SEE && !walking) {
      // yang diajak bicara atau pejalan berbalik badan; lainnya cukup menoleh
      if (talking?.id === p.id || (plan.path && near)) turn(rig.root, Math.atan2(dx, dz), dt);
      yaw = Math.atan2(dx, dz) - rig.root.rotation.y;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      yaw = Math.abs(yaw) > 2.2 ? 0 : Math.max(-0.9, Math.min(0.9, yaw));
    } else if (!plan.path && d > SEE) turn(rig.root, rot, dt);
    const busy = p.pose && d > GREET;
    const mode: Mode = walking ? (plan.run ? "run" : "walk") : nervous || (rough()&&!speaking&&!busy) ? "nervous" : speaking || words ? "talk" : t < s.until ? "wave" : plan.rest ? "idle" : busy ? p.pose! : "idle";
    animate(rig, mode, t, dt, motion.current, yaw);
    if (speaking && !nervous) {
      const startled = talking.lines[talking.i].includes("!");
      const bothered = p.id === "fatwell" || (plan.rest && !!talking);
      rig.face({
        blink: Math.sin(t * 2) > .992 ? 1 : 0,
        brow: bothered ? -.65 : startled ? .85 : .28,
        worry: bothered ? .48 : 0,
        mouth: .32 + .24 * Math.sin(t * 13),
        look: [yaw, 0],
      });
    } else if (plan.rest && !near) {
      rig.head.rotation.x = .24 + .04 * Math.sin(t * 1.4);
      rig.face({blink: 1, brow: 0, worry: 0, mouth: 0, look: [0,0]});
    }
    const scene = performanceState.current;
    if (rig.hammer) rig.hammer.visible=scene?.pose!=="forge" || scene.time<.15 || scene.time>2.72;
    if (scene && d<6 && !walking && !speaking) {
      const u = scene.time;
      if (p.id==="annie" && scene.id==="anvil") {
        rig.head.rotation.y = u<1.95 ? yaw : .64*Math.sin(14*u);
        rig.head.rotation.x = .25;
        rig.armR.rotation.x = -1.27*Math.max(0,1-u*1.45);
        rig.face({blink:0,brow:-.45,worry:.62,mouth:.28,look:[-.4,-.42]});
      } else if (d<4 && ["kick","bell","toss","horn","tree","whistle","dance"].includes(scene.pose)) {
        rig.head.rotation.x = -.18*Math.sin(4*u);
        rig.face({blink:0,brow:.62,worry:0,mouth:.42,look:[yaw,.1]});
      }
    }
    pick.visible = mode === "dig";
    const c = digSwing(t + motion.current.offset);
    if ((mode === "work" || mode === "dig") && s.swing < DIG_HIT && c >= DIG_HIT && d < 12) (mode === "work" ? anvil : () => sfx("dig", 1.2))();
    s.swing = c;
    drip(nervous, t);
  });
  return (
    <group ref={holder}>
      <primitive object={distant} dispose={null}/>
      <primitive object={rig.root} dispose={null} />
      {showName && <Label p={[0, 2.72 * rig.root.scale.y, 0]} text={line || p.name} />}
    </group>
  );
}
export function turn(o: { rotation: { y: number } }, to: number, dt: number, k = 8) {
  const d = to - o.rotation.y;
  o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * k));
}
