import { isFishing } from "./Leisure";
import { performanceState, advance } from "./actions";
import { frameAction, stageAction } from "./blocking";
import { anvil } from "../audio/sound";
import { burst } from "./fx";
import { preferences } from "../menu/preferences";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { type Group, PerspectiveCamera } from "three";
import { isNarrating } from "../audio/narration";
import { footstep, sfx, splash } from "../audio/sound";
import { hasAllBallots, useBallots } from "./ballots";
import { PlayerCharacter, turn } from "./Character";
import { dust, splashAt, since } from "./fx";
import { useGame } from "../game/store";
import {collection} from "./Keepsakes";
import {saddle,rideMotion} from "./Ride";
import { book } from "./casebook";
import { nearbyDog } from "./BallotDog";
import { blocked, floorAt, lowRoof, STEP } from "./ground";
import { isDown } from "./input";
import { cellPos, type LocationDef } from "./locations";
import { look, useLook } from "./look";
import { playerPos, useWorld, type Interactable } from "./store";
import { spring, workshop } from "./toon/zama";
import { ease } from "./toon/geo";

import { angleDelta, damp, jumpRequested, newMotion, steer } from "./movement";
import { resolveOrbit } from "./orbit";

const JUMP = 6.4; // kecepatan awal lompatan: sekitar 1,35 m tingginya
const GRAVITY = 15;
const DIG_DISTANCE = 1.15; // jarak berdiri dari pusat petak saat menggali
const ARRIVE_S = 5.5; // lama penerbangan kamera saat masuk game
export const EYE = 1.75; // tinggi titik yang dilihat kamera

export function Player({ def, onInteract }: { def: LocationDef; onInteract: (i: Interactable) => void }) {
  const body = useRef<Group>(null);
  const speed = useRef(0);
  const motion = useRef(newMotion());
  const framing = useRef({ focus: 0, speed: 0 });
  const flight = useRef(0);
  const air = useRef({ v: 0, up: false, eye: EYE, dist: look.dist, side: 0, tilt: 0 });
  const { camera } = useThree();
  const spawn = useWorld((s) => s.spawn);
  const location = useWorld((s) => s.location);
  const setNearby = useWorld((s) => s.setNearby);
  const origin = useRef<Group["position"] | null>(null);
  useLayoutEffect(() => () => {
    origin.current=null;
    performanceState.current=null;
  }, [location,spawn]);
  const resting = useRef<Group["position"] | null>(null);
  const hat=collection(s=>s.hat);
  const golden = useBallots((s) => hasAllBallots(s.found));

  // reset posisi + kamera tiap pindah lokasi
  useLayoutEffect(() => {
    resting.current=null;
    motion.current = newMotion();
    framing.current = { focus: 0, speed: 0 };
    look.center = null;
    look.focus = false;
    const { yaw } = useWorld.getState();
    // Setelah cutscene pemain dipasang ulang. Sinkronkan juga posisi yang dipakai saat mengganti topi.
    Object.assign(playerPos, { x: spawn[0], y: def.land.at(...spawn), z: spawn[1], yaw, facing: yaw });
    body.current?.position.set(playerPos.x, playerPos.y, playerPos.z);
    if (body.current) body.current.rotation.y = yaw;
    const [height, back] = def.view ?? [3.1, 8.6];
    look.yaw = yaw;
    look.pitch = Math.atan2(height - EYE, back);
    look.dist = Math.hypot(height - EYE, back);
    air.current = { v: 0, up: false, eye: EYE + def.land.at(...spawn), dist: look.dist, side: 0, tilt: 0 };
  }, [location, spawn, def]);
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const initial = camera.fov;
    return () => {
      camera.fov = initial;
      camera.updateProjectionMatrix();
    };
  }, [camera]);
  // topi baru = model baru: kembalikan ke tempatnya berdiri
  useEffect(() => void body.current?.position.set(playerPos.x, playerPos.y, playerPos.z), [golden, hat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const w = useWorld.getState();
      if (e.ctrlKey || e.metaKey || e.altKey || w.mapOpen || (e.target as HTMLElement)?.closest?.("input, textarea, dialog")) return;
      if (w.trip || useGame.getState().panel || useGame.getState().judgeOpen) return;
      if (w.scenic) {
        if(e.code==="KeyO"||e.code==="KeyP")return;
        // tombol apa pun mengakhiri menikmati pemandangan
        e.preventDefault();
        if (!e.repeat) useWorld.setState({ scenic: false });
        return;
      }
      if (w.talk) {
        if (!e.repeat && /^Digit[123]$/.test(e.code)) return w.answer(Number(e.code.slice(-1))-1);
        if (e.repeat || !["KeyE", "Space", "Enter"].includes(e.code)) return;
        e.preventDefault();
        return w.nextLine();
      }
      if (performanceState.current) {
        if (performanceState.current.pose==="cast" && isFishing() && !e.repeat && e.code==="KeyE") {
          const spot=def.interactables.find(i=>i.id==="fish");
          if (spot) onInteract(spot);
        }
        return;
      }
      if (e.code === "KeyC" && !e.repeat) look.center = playerPos.facing;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && !w.digging) motion.current.buffer = .15;
      }
      if (e.code === "KeyE" && !e.repeat && w.nearby) onInteract(w.nearby);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [def,onInteract]);

  useFrame((_, rawDt) => {
    const g = body.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const w = useWorld.getState();
    if (w.trip) return;
    const a = air.current;
    const p = g.position;
    const meal = w.talk?.meal;
    const keys = performanceState.current?.pose==="piano";
    const seated = !!meal;
    if (!seated && resting.current) {
      p.copy(resting.current);
      resting.current = null;
    }
    const m = motion.current;
    const mounted = saddle.getState().mounted;
    const game = useGame.getState();
    const act=performanceState.current;
    if(act?.pose==="cast" && act.done && isFishing() && (isDown("KeyW")||isDown("KeyA")||isDown("KeyS")||isDown("KeyD"))) {
      act.hold=false;
    }
    if (act && !a.up && !game.panel && !game.judgeOpen && !w.mapOpen) {
      if(advance(act,dt,act.pose==="cast"?isFishing():w.talk?.id===act.id,()=>{
        anvil();
        burst({x:13.7,y:1,z:10.1,color:["#ffe489","#ff7630"],n:18,speed:2.1,up:3});
      })) performanceState.current=null;
    }
    const staged=act && !a.up;
    if(!staged && origin.current){
      p.copy(origin.current);
      origin.current=null;
    }
    const enabled = !act && !game.panel && !game.judgeOpen && !game.error && !keys && !w.talk && !w.mapOpen && !w.scenic && !w.digging;
    const focus = enabled && look.focus && !mounted;
    if (focus !== useLook.getState().focused) useLook.setState({ focused: focus });
    const reduced = preferences.getState().reduced;
    if (!enabled) {
      look.center = null;
      m.buffer = m.grace = 0;
    }
    if (look.center !== null) {
      const diff = angleDelta(look.center - look.yaw);
      const [height, back] = def.view ?? [3.1, 8.6];
      const k = reduced || Math.abs(diff) < .01 ? 1 : damp(12, dt);
      look.yaw += diff * k;
      look.pitch += (Math.atan2(height - EYE, back) - look.pitch) * k;
      if (k === 1) look.center = null;
    }
    // Follow a moving horse after the rider has stopped looking around.
    if (mounted && enabled && !reduced && m.gait > 1 && performance.now() - look.lastOrbit > 1500) {
      look.yaw += angleDelta(g.rotation.y - look.yaw) * damp(3.4, dt);
    }
    // arah depan dan kanan menurut pandangan
    const [fx, fz] = [Math.sin(look.yaw), Math.cos(look.yaw)];
    const [rx, rz] = [-fz, fx];

    let ahead = 0;
    let side = 0;
    if (enabled) {
      ahead = +(isDown("KeyW") || isDown("ArrowUp")) - +(isDown("KeyS") || isDown("ArrowDown"));
      side = +(isDown("KeyD") || isDown("ArrowRight")) - +(isDown("KeyA") || isDown("ArrowLeft"));
    }

    // menggali: berdiri di samping petak menurut arah kamera, supaya ayunan dan lubangnya kelihatan
    const dig = location === "mine" ? w.digging : null;
    if (dig) {
      const [cx, cz] = cellPos(...(dig.split(",").map(Number) as [number, number]));
      const s = (p.x - cx) * rx + (p.z - cz) * rz > 0 ? 1 : -1;
      const dx = (rx * s - fx * 0.35) * DIG_DISTANCE;
      const dz = (rz * s - fz * 0.35) * DIG_DISTANCE;
      const k = 1 - Math.exp(-dt * 8);
      p.x += (cx + dx - p.x) * k;
      p.z += (cz + dz - p.z) * k;
      turn(g, Math.atan2(-dx, -dz), dt);
      ahead = side = 0;
    }

    const running = isDown("ShiftLeft") || isDown("ShiftRight");
    const wet = p.y < -0.1 && !!def.water?.(p.x, p.z);
    const slow = isDown("KeyX");
    if (enabled && jumpRequested(m, a.up, dt) && !lowRoof(def, p.x, p.z)) {
      a.v = mounted ? 6.9 : JUMP;
      a.up = true;
      sfx("jump", 0.95 + Math.random() * 0.2);
    }
    g.rotation.y = steer(m, { ahead, side, sprint: running, slow, focus, mounted, wet, airborne: a.up, enabled },
      look.yaw, g.rotation.y, dt);
    const oldX = p.x, oldZ = p.z;
    // Small steps keep a galloping horse from skipping narrow obstacles.
    const steps = Math.max(1, Math.ceil(Math.hypot(m.vx, m.vz) * dt / STEP));
    const tall = mounted || a.up;
    for (let n = 0; n < steps; n++) {
      const x = p.x + m.vx * dt / steps, z = p.z + m.vz * dt / steps;
      if (x !== p.x && !blocked(x, p.z, def, p.y) && !(tall && lowRoof(def, x, p.z))) p.x = x;
      else m.vx = 0;
      if (z !== p.z && !blocked(p.x, z, def, p.y) && !(tall && lowRoof(def, p.x, z))) p.z = z;
      else m.vz = 0;
    }
    m.pace = Math.hypot(p.x - oldX, p.z - oldZ) / Math.max(.0001, dt);
    if (mounted && m.pace < .01) m.gait = 0;
    speed.current = dig ? -1 : m.pace > 6 ? 2 : m.pace > .08 ? 1 : 0;
    m.impact *= Math.exp(-14 * dt);

    // naik turun: lompat, jatuh dari peti, masuk air
    const floor = floorAt(p.x, p.z, p.y, def);
    let framingWeight=0;
    if (staged) {
      origin.current??=p.clone();
      framingWeight=stageAction(act,g,origin.current,def,dt,_.clock.elapsedTime);
      if (act.time<.31 && Math.hypot(p.x-origin.current.x,p.z-origin.current.z)>.12) speed.current=1;
    } else if (a.up) {
      a.v -= GRAVITY * dt;
      p.y += a.v * dt;
      if (a.v < 0 && p.y <= floor) {
        p.y = floor;
        a.up = false;
        m.impact = Math.min(1, -a.v / 6.4);
        if (def.water?.(p.x, p.z) && floor < 0) {
          splash();
          splashAt(p.x, p.z);
        } else {
          footstep();
          dust(p.x, floor, p.z, def.dust);
        }
      }
    } else if (floor < p.y - STEP && !def.water?.(p.x, p.z)) {
      a.up = true; // melangkah keluar dari tepi
      a.v = 0;
    } else {
      // di tanah kaki langsung menempel; naik ke peti atau masuk air bergerak halus
      const y = floor === def.land.at(p.x, p.z) && Math.abs(floor - p.y) < STEP ? floor : p.y + (floor - p.y) * (1 - Math.exp(-dt * 14));
      if (y < -0.1 && !wet && def.water?.(p.x, p.z)) {
        splash();
        splashAt(p.x, p.z);
      }
      p.y = y;
    }
    if (a.up) speed.current = 3;
    if (seated && !a.up) {
      resting.current ??= p.clone();
      p.set(-14.55,0,10.6);
      turn(g,-Math.PI/2,dt);
    }
    if (w.talk?.id === "campfire" || w.talk?.id === "camp-v") {
      const fire = def.interactables.find(i => i.id === w.talk?.id);
      if (fire) turn(g, Math.atan2(fire.x - p.x, fire.z - p.z), dt);
    }

    // kamera: di belakang pemain, ikut naik pelan, tidak menembus dinding atau tanah
    const under = def.land.at(p.x, p.z);
    a.eye += (EYE + .92*rideMotion.height + under + Math.max(0, p.y - under) * 0.75 - a.eye) * (1 - Math.exp(-dt * 9));
    if (w.scenic && !w.arriving) {
      // menikmati pemandangan: kamera mundur dan berputar pelan
      look.yaw += dt * 0.09;
      look.pitch += (0.13 - look.pitch) * (1 - Math.exp(-dt * 1.5));
    }
    // Cari jalur di bawah atau di samping tajuk sebelum mendekat ke William.
    const frame = framing.current;
    frame.focus += (Number(focus) - frame.focus) * damp(12, dt);
    frame.speed += (Math.min(1, m.pace / 8.5) - frame.speed) * damp(5, dt);
    const cinematic = w.scenic || !!w.talk || !!dig;
    if (camera instanceof PerspectiveCamera) {
      const target = act?.pose==="scope" && w.talk?.id===act.id ? 23 : cinematic || reduced ? 45 : 55 + frame.speed * 10 - frame.focus * 10;
      const next = cinematic ? target : camera.fov + (target - camera.fov) * damp(7, dt);
      if (Math.abs(camera.fov - next) > .001) {
        camera.fov = next;
        camera.updateProjectionMatrix();
      }
    }
    if (!reduced && !cinematic) a.eye -= m.impact * dt * 1.6;
    const push=reduced?0:Math.sin(Math.PI*Math.min(1,since("found")/2));
    const scale = reduced || cinematic ? 1 : .78 + .12 * frame.speed + .24 * rideMotion.height;
    const close = reduced ? 0 : framingWeight;
    const normal = Math.max(3.2, look.dist * scale * (1 - .25*close));
    const range = w.scenic && !w.arriving ? 13 :
      (normal + (Math.min(normal, 4.3) - normal) * frame.focus) * (1 - .23 * push * push);
    const elevation = resolveOrbit(a, p.x, p.z, range, def, dt);
    const angle = look.yaw + a.side;
    // Collapse the boom continuously when a wall leaves too little room.
    const boom = a.dist * ease(1.2, 2.9, a.dist);
    const back = Math.cos(elevation) * boom;
    const cx = Math.sin(angle), cz = Math.cos(angle);
    // Di celah yang terlalu sempit untuk kamera, pandang dari mata pemain.
    const tight = a.dist < (g.visible ? 2.3 : 2.8) && !w.arriving;
    g.visible = !tight;
    if (boom < .05) {
      camera.position.set(p.x, a.eye, p.z);
      camera.lookAt(p.x + fx, a.eye - Math.tan(look.pitch), p.z + fz);
    } else {
      camera.position.set(p.x - cx * back, a.eye + Math.sin(elevation) * boom, p.z - cz * back);
      const shoulder = .77 * frame.focus * Math.min(1, boom / 4);
      const lead = reduced || cinematic ? 0 : .055 * (1 - frame.focus) * Math.min(1, boom / 4);
      camera.lookAt(p.x - cz * shoulder + m.vx * lead, a.eye - .46*close, p.z + cx * shoulder + m.vz * lead);
      const shock=Math.min(since("blast"),since("found"));
      if(!reduced&&shock<.42)camera.position.y+=.065*Math.sin(shock*51)*(1-shock/.42);
    }
    if (w.arriving) {
      // baru masuk game: turun melengkung dari atas bukit ke posisi kamera biasa
      flight.current = reduced ? 1 : flight.current + dt / ARRIVE_S;
      const far = 1 - ease(0, 1, flight.current);
      camera.position.x += far * 34 + Math.sin(far * Math.PI) * 10;
      camera.position.y += far * far * 24 + far * 3;
      camera.position.z += far * 46;
      camera.lookAt(p.x, a.eye + far * 1.5, p.z - far * 6);
      if ((flight.current >= 1 && !isNarrating()) || !w.scenic) {
        flight.current = 0;
        useWorld.setState({ arriving: false, scenic: false });
      }
    }

    if (staged) frameAction(camera,g,act,reduced);
    if (act?.pose==="scope" && w.talk?.id===act.id) {
      g.visible=false;
      camera.position.set(p.x,a.eye+1.5,p.z);
      if(act.id==="telescope") camera.lookAt(5,1.8,-11);
      else camera.lookAt(0,1.4,0);
    }
    if (meal){
      g.visible=true;
      camera.position.set(-15.85,2.15,6.05);
      camera.lookAt(-15.55,1,10.5);
    } else if (w.talk?.id === "zama-monument" || w.talk?.id === "quill-engine") {
      // Inspect the object over the dialogue panel without the player's hat in frame.
      g.visible = false;
      if (w.talk.id === "zama-monument") {
        camera.position.set(spring[0]-4.6, 3.4, spring[1]-3.5);
        camera.lookAt(spring[0], .83, spring[1]);
      } else {
        camera.position.set(workshop[0]-4.6, 2.06, workshop[1]+1.16);
        camera.lookAt(workshop[0], .86, workshop[1]);
      }
    } else if(w.talk?.who){
      const person = def.interactables.find(i=>i.id===w.talk?.id);
      if(person){
        g.visible=false;
        const x=w.talk.id==="lab"?-4.2:person.x,z=person.z;
        const angle=Math.atan2(x-p.x,z-p.z);
        turn(g,angle,dt);
        const dx=Math.sin(angle),dz=Math.cos(angle);
        camera.position.set(x-dx*3.45+dz*1.14,p.y+1.96,z-dz*3.45-dx*1.14);
        camera.lookAt(x,p.y+1.12,z);
      }
    }
    playerPos.x = p.x;
    playerPos.y = p.y;
    playerPos.z = p.z;
    playerPos.yaw = look.yaw;

    // interaksi terdekat, yang ada di depan pandangan didahulukan
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of def.interactables) {
      if (book.getState().tail!==null && it.id==="npc-"+book.getState().tail) continue;
      const [dx, dz] = [it.x - p.x, it.z - p.z];
      const d = Math.hypot(dx, dz);
      if (d >= it.radius) continue;
      const score = d - ((focus ? 2 : 0.5) * (dx * fx + dz * fz)) / Math.max(0.3, d);
      if (score < bestD) {
        best = it;
        bestD = score;
      }
    }
    const dog = nearbyDog();
    // Interaksi misi tetap bisa dipilih ketika Ballot mengikuti dari belakang.
    const facingDog = dog && ((dog.x - p.x) * fx + (dog.z - p.z) * fz > .15);
    if (dog && (facingDog || !best) && Math.hypot(dog.x - p.x, dog.z - p.z) < Math.min(dog.radius, bestD)) {
      best = dog;
      if (since("dog") < 1.3 && !ahead && !side) turn(g, Math.atan2(dog.x - p.x, dog.z - p.z), dt, 30);
    }
    playerPos.facing = g.rotation.y;
    setNearby(act || dig || w.talk || w.scenic ? null : best);
  });

  return <PlayerCharacter who={hat==="zama"||hat==="juniper"||hat==="plum"?hat:golden ? "goldie" : "william"} ref={body} speedRef={speed} movement={motion} />;
}
