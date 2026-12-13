import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Group, Mesh, SphereGeometry } from "three";
import { CALLS, foghorn, footstep, sfx, splash, trainWhistle } from "../audio/sound";
import { hasAllBallots, useBallots } from "./ballots";
import { LOCATIONS, useWorld, type LocationId } from "./store";
import { routes, type Trip } from "./routes";
import { buildBeast, animateBeast } from "./toon/animals";
import { buildCharacter } from "./toon/cast";
import { animate } from "./toon/rig";
import { bake, detail, ease, flat, G, M, random } from "./toon/geo";
import * as P from "./toon/props";
import { depot, plank, station, track, vehicle } from "./toon/transport";

const half = Math.PI / 2;
// Jalur lurus sepanjang 28 m. Loket di ujung jalur sama dengan loket di peta.
function scenery(id: LocationId) {
  const g = new Group();
  const sea = id === "pier", mine = id === "mine", green = id === "valley";
  const rand = random(859);
  const field = sea ? "#4199ac" : green ? "#90be59" : "#e9b37a";
  plank(g, field, [0, mine ? -5 : -.13, 0], [140, .24, 140]);
  if (mine) {
    for (let i = -25; i <= 25; i++) {
      plank(g, "#af6c40", [0, -.15, i], [3, .26, .96]);
      if (i % 3 === 0) for (const s of [-1, 1]) plank(g, "#76452b", [s * 1.25, -2.5, i], [.3, 5, .32]);
    }
    track(g, 50);
    // Pintu terowongan di ujung jembatan.
    for (const z of [5, 6.5, 8]) {
      for (const s of [-1, 1]) plank(g, "#5a372b", [s * 1.86, 1.85, z], [.35, 3.9, .36]);
      plank(g, "#774129", [0, 3.8, z], [4.5, .45, .44]);
    }
    for (const s of [-1, 1]) plank(g, "#4e302c", [s * 2.4, 1.7, 6.5], [.85, 4, 3.4]);
    plank(g, "#7c4131", [0, 4.55, 6.5], [6, 1.1, 3.5]);
    for (const z of [-16, 16]) plank(g, "#c98653", [0, -2.53, z], [35, 5, 14]);
  } else if (sea) {
    for (let i = 0; i < 125; i++) plank(g, "#a3e1db", [rand() * 25 - 9, 0, rand() * 52 - 26], [.13, .035, rand() * 1.4 + .4]);
    for (const z of [-14, 14]) {
      for (let i = -5; i <= 5; i++) plank(g, "#bf814f", [3.18, .18, z + i * .52], [4.35, .22, .49]);
      for (const side of [-1, 1]) P.post(g, 1.19, z + side * 2.4, 1);
    }
  } else {
    P.path(g, [[0,-55],[0,55]], 4.4, green ? "#e1c184" : "#ce8d5c", .006);
    if (green) {
      P.river(g, [[5,-40],[6,-13],[5,0],[7,14],[6,45]], 3.3);
      P.grass(g, 200, [2, 4, -22, 22], "#61973e", () => false);
      for (let i = 0; i < 60; i++) P.flower(g, 2.2 + rand(), rand() * 33 - 21, i % 2 ? "#ffb32e" : "#fffad7");
    } else P.fence(g, [4, -20], [4, 10]);
  }
  for (let i = 0; i < 20; i++) {
    const z = i * 3 - 30;
    const x = 9 + rand() * 6;
    if (green) P.tree(g, x, z, { s: .8 + rand() * .7, willow: i % 3 === 0 });
    else if (sea) P.rock(g, x, z, .8 + rand() * 2, "#87949d");
    else if (mine || i % 2) P.butte(g, x, z, 2.1 + rand(), 3 + rand() * 6, "#bd6240", "#e78e56");
    else P.cactus(g, 3.4, z, .8 + rand() * .6);
    P.butte(g, 22 + rand() * 6, z, 4, 6 + rand() * 7, green ? "#689769" : sea ? "#6a8998" : "#b76449", green ? "#98bb6b" : sea ? "#83a2a6" : "#df8c50");
  }
  for (const z of [-14, 14]) {
    const base = G(g, [3.4, sea ? .29 : 0, z], [0, -half, 0]);
    P.barrel(base, -2, 0, .9);
    P.crate(base, 1.6, .3);
    if (z > 0) base.add(depot(id));
    else P.lampPost(base, 0, 0);
  }
  return bake(g);
}

function makeSet(id: LocationId) {
  const root = new Group();
  const ride = vehicle(id);
  const bird = buildBeast(id === "pier" ? "flyingGull" : id === "mine" ? "bat" : "eagle");
  root.add(detail(.65, () => scenery(id)), ride.root, bird.root);
  const geo = new SphereGeometry(1, 7, 5);
  const particles: Mesh[] = Array.from({ length: 15 }, () =>
    M(root, geo, flat(id === "pier" ? "#e1ffff" : id === "mine" ? "#ffc04a" : "#f2cc92")));
  return { root, ride, bird, particles };
}

// Empat set dipakai ulang, terpisah dari model parkir yang ada di dunia utama.
const scenes = new Map<LocationId, ReturnType<typeof makeSet>>();
const stations = new Map<LocationId, Group>();
const riders = new Map<boolean, ReturnType<typeof buildCharacter>>();
export function Station({ id }: { id: LocationId }) {
  if (!stations.has(id)) stations.set(id, station(id));
  return <primitive object={stations.get(id)!} dispose={null} />;
}

export function Journey({ trip }: { trip: Trip }) {
  const id = trip.to;
  if (!scenes.has(id)) scenes.set(id, makeSet(id));
  const { root, ride, bird, particles } = scenes.get(id)!;
  const gold = useBallots((s) => hasAllBallots(s.found));
  if (!riders.has(gold)) riders.set(gold, buildCharacter(gold ? "goldie" : "kotak"));
  const rider = riders.get(gold)!;
  const wings = useRef({ phase: 0, offset: 0, graze: 0 });
  const state = useRef({ t: 0, last: -1, step: -1, phase: 0, offset: 0, graze: 0 });
  const sea = id === "pier", mine = id === "mine", coach = id === "dusty";
  const duration = trip.short ? 2.6 : 7.8;

  useFrame(({ camera }, raw) => {
    const c = state.current;
    const dt = Math.min(raw, .12);
    c.t += dt;
    const t = c.t;
    const start = trip.short ? 0 : 1.45;
    const stop = duration - (trip.short ? .64 : 1.16);
    const progress = ease(start, stop, t);
    const length = trip.short ? (mine ? 3.95 : 8) : 28;
    const distance = progress * length;
    const z = 14 - length + distance;
    const speed = c.last < 0 ? 0 : (distance - c.last) / Math.max(.001, dt);
    if (c.last < 0) {
      if (mine) trainWhistle();
      else if (sea) { sfx("gull"); if (!trip.short) foghorn(); }
      else CALLS.horse(.55);
    }
    if (c.last < length && distance >= length) sfx("knock", .83);
    c.last = distance;
    const step = Math.floor(distance / (sea ? 3.4 : mine ? 1.55 : 1.08));
    if (speed > .5 && step !== c.step) {
      c.step = step;
      if (sea) splash();
      else if (mine) sfx("tick", 1.35);
      else {
        footstep();
        if (coach && step % 5 === 0) sfx("step2", .65);
      }
    }
    ride.root.position.z = z;
    ride.move(t, dt, distance, speed);
    const up = trip.short ? 1 : ease(.65, 1.36, t);
    const down = ease(stop, duration - .08, t);
    const mounted = up - down;
    const [sx, sy, sz] = ride.seat;
    const bounce = Math.sin(mounted * Math.PI);
    const stride = Math.min(1, speed * .32);
    const onFoot = t < .65 && !trip.short;
    const x = onFoot ? 2.25 - .95 * ease(0, .65, t) : (1 - mounted) * (down ? 2 : 1.3);
    animate(rider, onFoot ? "run" : bounce > .08 ? "jump" : "idle", t, dt, c, -.28);
    rider.root.position.set(sx + x, mounted * (sy + ride.root.position.y + stride * .042 * Math.sin(t * 16)) + .51 * bounce + (sea ? .29 * (1 - mounted) : 0), z + sz);
    rider.root.rotation.y = (down ? half : -half) * (1 - mounted);
    if (mounted > .9) {
      rider.armL.rotation.x = rider.armR.rotation.x = sea ? -1.15 + .36 * Math.cos(t * 5) : -1.12;
      rider.legL.rotation.x = rider.legR.rotation.x = id === "valley" ? -.5 : -1.36;
      if (id === "valley") {
        rider.legL.rotation.z = .97;
        rider.legR.rotation.z = -.97;
      }
    }
    bird.root.position.set(5 + trip.variant * 2, 4 + .5 * Math.sin(t * 2), 15 - t * 4.2);
    bird.root.rotation.y = Math.PI;
    animateBeast(bird, t, dt, wings.current, { flap: 1 });
    particles.forEach((p, i) => {
      const a = (i / particles.length + t * 1.5) % 1;
      p.position.set((i % 2 ? -1 : 1) * (.55 + a * (sea ? 1.5 : .48)), .12 + a * (sea ? .05 : .6), z - .7 - a * 3);
      p.scale.setScalar(stride * (mine ? .044 : .18) * Math.sin(a * Math.PI));
      if (sea) p.scale.setY(.035);
    });
    // Kamera dari samping, lalu mengikuti dari belakang saat masuk terowongan.
    const wide = Math.sin(progress * Math.PI);
    const behind = mine && z > 1 && z < 10;
    const zoom = coach ? 9.3 : 6.65;
    if (behind) camera.position.set(-.54, 2.35, z - 4.7);
    else camera.position.set(-zoom - wide * 1.8, 2.3 + wide * (1.9 + trip.variant), z + 3.6 - progress * 3 + (coach ? 1.6 : 0));
    camera.lookAt(behind ? 0 : .7 * (1 - mounted), coach ? 1.5 : 1.2, z + (coach ? 1.08 : .12));
    if (t >= duration) useWorld.getState().arrive(trip);
  });
  return <group dispose={null}><primitive object={root} /><primitive object={rider.root} /></group>;
}

export function JourneyOverlay({ trip }: { trip: Trip }) {
  const arrive = useWorld((s) => s.arrive);
  useEffect(() => {
    const skip = (e: KeyboardEvent) => {
      if (e.repeat || !["Escape", "Space", "Enter"].includes(e.code)) return;
      e.preventDefault();
      arrive(trip);
    };
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [arrive, trip]);
  return <div className="cut journey">
    <div className="cut-bar top" /><div className="cut-bar bottom" />
    <div className="journey-title">
      <small>{routes[trip.to].ride}</small>
      <strong>{LOCATIONS[trip.to].name}</strong>
      <i>{routes[trip.to].line}</i>
    </div>
    <button className="cut-skip" onClick={() => arrive(trip)}>Skip journey <kbd>Space</kbd></button>
  </div>;
}
