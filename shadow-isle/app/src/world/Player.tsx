import { preferences } from "../menu/preferences";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { type Group } from "three";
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
import { blocked, floorAt, near, STEP } from "./ground";
import { isDown } from "./input";
import { cellPos, type LocationDef } from "./locations";
import { look } from "./look";
import { playerPos, useWorld, type Interactable } from "./store";
import { ease } from "./toon/geo";

const WALK = 4;
const RUN = 8;
const JUMP = 6.4; // kecepatan awal lompatan: sekitar 1,35 m tingginya
const GRAVITY = 15;
const DIG_DISTANCE = 1.15; // jarak berdiri dari pusat petak saat menggali
const ARRIVE_S = 5.5; // lama penerbangan kamera saat masuk game
export const EYE = 1.75; // tinggi titik yang dilihat kamera

/** Jarak kamera yang tidak menembus bangunan atau bukit. */
function clearDistance(x: number, y: number, z: number, dx: number, dy: number, dz: number, want: number, def: LocationDef) {
  for (let d = 0.8; d < want; d += 0.4) {
    const [px, pz] = [x + dx * d, z + dz * d];
    const above = y + dy * d - def.land.at(px, pz);
    if (above < 0.3) return Math.max(1, d - 0.4);
    for (const c of near(def, px, pz)) {
      const rx = Math.abs(px - c.x), rz = Math.abs(pz - c.z);
      if (c.crown) {
        const h = (y + dy * d - def.land.at(c.x, c.z)) / c.crown;
        const radius = h > 1.8 ? 1.55 : .34;
        if (h < 4.25 && Math.hypot(rx, rz) < radius * c.crown + .18) return Math.max(1.15, d - .4);
      } else if (rx < c.w / 2 + .2 && rz < c.d / 2 + .2 &&
        (c.h === undefined ? above < 4.6 && Math.max(c.w, c.d) > 1.5 : y + dy * d < c.top + .1)) {
        return Math.max(1.2, d - .4);
      }
    }
  }
  return want;
}

/**
 * Kotak + kamera di belakangnya, dikendalikan seperti Minecraft: mouse menentukan arah hadap (look.ts),
 * W/S maju mundur, A/D geser samping, Shift = lari, Spasi = lompat, E atau klik = interaksi lewat `onInteract`.
 */
export function Player({ def, onInteract }: { def: LocationDef; onInteract: (i: Interactable) => void }) {
  const body = useRef<Group>(null);
  const speed = useRef(0);
  const flight = useRef(0);
  const air = useRef({ v: 0, up: false, eye: EYE, dist: look.dist, side: 0, tilt: 0 });
  const { camera } = useThree();
  const spawn = useWorld((s) => s.spawn);
  const location = useWorld((s) => s.location);
  const setNearby = useWorld((s) => s.setNearby);
  const resting = useRef<Group["position"] | null>(null);
  const hat=collection(s=>s.hat);
  const golden = useBallots((s) => hasAllBallots(s.found));

  // reset posisi + kamera tiap pindah lokasi
  useLayoutEffect(() => {
    resting.current=null;
    const { yaw } = useWorld.getState();
    // Setelah cutscene pemain dipasang ulang. Sinkronkan juga posisi yang dipakai saat mengganti topi.
    Object.assign(playerPos, { x: spawn[0], y: def.land.at(...spawn), z: spawn[1], yaw });
    body.current?.position.set(playerPos.x, playerPos.y, playerPos.z);
    if (body.current) body.current.rotation.y = yaw;
    const [height, back] = def.view ?? [3.1, 8.6];
    look.yaw = yaw;
    look.pitch = Math.atan2(height - EYE, back);
    look.dist = Math.hypot(height - EYE, back);
    air.current = { v: 0, up: false, eye: EYE + def.land.at(...spawn), dist: look.dist, side: 0, tilt: 0 };
  }, [location, spawn, def]);
  // topi baru = model baru: kembalikan ke tempatnya berdiri
  useEffect(() => void body.current?.position.set(playerPos.x, playerPos.y, playerPos.z), [golden]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const w = useWorld.getState();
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
      if (e.code === "Space" && !(e.target as HTMLElement | null)?.closest?.("input, textarea, dialog, .hud-map")) {
        e.preventDefault();
        if (saddle.getState().mounted || e.repeat || w.mapOpen || w.digging || air.current.up) return;
        air.current.v = JUMP;
        air.current.up = true;
        sfx("jump", 0.95 + Math.random() * 0.2);
      }
      if (e.code === "KeyE" && !e.repeat && w.nearby) onInteract(w.nearby);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onInteract]);

  useFrame((_, rawDt) => {
    const g = body.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const w = useWorld.getState();
    if (w.trip) return;
    const a = air.current;
    const p = g.position;
    const meal = w.talk?.meal;
    const keys = location==="dusty" && since("piano")<2 && !w.talk && !a.up;
    const seated = w.talk?.id === "rest-bench" || meal || keys;
    if (!seated && resting.current) {
      p.copy(resting.current);
      resting.current = null;
    }
    // arah depan dan kanan menurut pandangan
    const [fx, fz] = [Math.sin(look.yaw), Math.cos(look.yaw)];
    const [rx, rz] = [-fz, fx];

    let ahead = 0;
    let side = 0;
    if (!useGame.getState().panel && !useGame.getState().judgeOpen && !keys && !w.talk && !w.mapOpen && !w.scenic) {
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
    speed.current = dig ? -1 : 0;
    if (ahead || side) {
      const v = ((running && ahead >= 0 ? RUN : WALK) * (saddle.getState().mounted?1.55:1) * (wet ? 0.5 : 1) * (ahead < 0 ? 0.75 : 1) * dt) / Math.hypot(ahead, side);
      const mx = (fx * ahead + rx * side) * v;
      const mz = (fz * ahead + rz * side) * v;
      // geser per sumbu supaya bisa "meluncur" di sepanjang dinding
      if (!blocked(p.x + mx, p.z, def, p.y)) p.x += mx;
      if (!blocked(p.x, p.z + mz, def, p.y)) p.z += mz;
      speed.current = running && ahead >= 0 && !wet ? 2 : 1;
    }
    // badan menghadap ke arah pandang; saat geser samping sedikit miring ke arah langkah
    if (!dig && !w.talk && !w.scenic) turn(g, look.yaw - side * (ahead ? 0.6 * Math.sign(ahead) : 1), dt, 16);

    // naik turun: lompat, jatuh dari peti, masuk air
    const floor = floorAt(p.x, p.z, p.y, def);
    if (a.up) {
      a.v -= GRAVITY * dt;
      p.y += a.v * dt;
      if (a.v < 0 && p.y <= floor) {
        p.y = floor;
        a.up = false;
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
      if(meal) p.set(-14.55,0,10.6);
      else if(keys) p.set(13.1,0,-7.08);
      else p.set(9, def.land.at(9, 8.6), 8.52);
      turn(g, meal?-Math.PI/2:Math.PI, dt);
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
    // Cari jalur di bawah atau di samping tajuk sebelum mendekat ke Kotak.
    const reduced=preferences.getState().reduced;
    const push=reduced?0:Math.sin(Math.PI*Math.min(1,since("found")/2));
    const range = w.scenic && !w.arriving ? 13 : look.dist*(1-.23*push*push);
    const probe = (angle: number, pitch: number) => clearDistance(p.x, a.eye, p.z,
      -Math.sin(look.yaw + angle) * Math.cos(pitch), Math.sin(pitch),
      -Math.cos(look.yaw + angle) * Math.cos(pitch), range, def);
    let offset = 0, pitch = look.pitch;
    const direct = probe(0, pitch);
    if (direct < 4.6 && near(def, p.x, p.z).some(c => c.crown && Math.hypot(c.x - p.x, c.z - p.z) < 6.5)) {
      const low = Math.min(.045, pitch);
      let score = direct;
      for (const angle of [0, .34, -.34, .68, -.68, 1.06, -1.06]) {
        const value = Math.min(6, probe(angle, low)) - Math.abs(angle) * 1.55 + (angle * a.side > 0 ? .45 : 0);
        if (value > score) {
          score = value;
          offset = angle;
          pitch = low;
        }
      }
    }
    const follow = 1 - Math.exp(-dt * 9);
    a.side += (offset - a.side) * follow;
    a.tilt += (pitch - look.pitch - a.tilt) * follow;
    const elevation = look.pitch + a.tilt;
    const want = probe(a.side, elevation);
    a.dist = want < a.dist ? want : a.dist + (want - a.dist) * (1 - Math.exp(-dt * 5));
    const angle = look.yaw + a.side;
    const back = Math.cos(elevation) * a.dist;
    const cx = Math.sin(angle), cz = Math.cos(angle);
    // Di celah yang terlalu sempit untuk kamera, pandang dari mata pemain.
    const tight = a.dist < (g.visible ? 2.3 : 2.8) && !w.arriving;
    g.visible = !tight;
    if (tight) {
      camera.position.set(p.x, a.eye, p.z);
      camera.lookAt(p.x + fx, a.eye - Math.tan(look.pitch), p.z + fz);
    } else {
      camera.position.set(p.x - cx * back, a.eye + Math.sin(elevation) * a.dist, p.z - cz * back);
      camera.lookAt(p.x, a.eye, p.z);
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

    if (meal){
      g.visible=true;
      camera.position.set(-15.25,2.15,15.25);
      camera.lookAt(-15.55,1,10.5);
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
      const score = d - (0.5 * (dx * fx + dz * fz)) / Math.max(0.3, d);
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
    setNearby(dig || w.talk || w.scenic ? null : best);
  });

  return <PlayerCharacter who={hat==="juniper"||hat==="plum"?hat:golden ? "goldie" : "kotak"} ref={body} speedRef={speed} />;
}
