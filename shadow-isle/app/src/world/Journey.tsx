import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Group, Mesh, SphereGeometry } from "three";
import { CALLS, foghorn, footstep, sfx, splash, trainWhistle } from "../audio/sound";
import { collection } from "./Keepsakes";
import { hasAllBallots, useBallots } from "./ballots";
import { LOCATIONS, playerPos, useWorld, type LocationId } from "./store";
import { routes, type Trip } from "./routes";
import { buildCharacter } from "./toon/cast";
import { animate } from "./toon/rig";
import { ease, flat, M } from "./toon/geo";
import { station, vehicle } from "./toon/transport";
import { EYE } from "./Player";
import { LOCATION_DEFS } from "./locations";

type Request = RefObject<Trip | null>;
type Overlay = { overlay: RefObject<HTMLDivElement | null> };

// Tunggu satu frame tertutup penuh sebelum mengganti kota, termasuk saat Skip.
export function TravelFade({ trip, riding, setReady, fade, skip }: {
  trip: Trip | null; riding: Trip | null; setReady: (t: Trip) => void;
  fade: RefObject<HTMLDivElement | null>; skip: Request;
}) {
  const opacity = useRef(0);
  useFrame((_, dt) => {
    const skipping = trip && skip.current === trip;
    const cover = trip && (!riding || skipping);
    if (!cover && !opacity.current) return;
    if (cover && opacity.current === 1) {
      if (skipping) useWorld.getState().arrive(trip);
      else setReady(trip);
      return;
    }
    const step = Math.min(dt, .08) / (skipping ? .18 : cover ? .48 : .65);
    opacity.current = Math.max(0, Math.min(1, opacity.current + (cover ? step : -step)));
    if (fade.current)
      fade.current.style.opacity = String(ease(0, 1, opacity.current));
  });
  return null;
}

function makeSet(id: LocationId) {
  const root = new Group();
  const ride = vehicle(id);
  root.add(ride.root);
  const geo = new SphereGeometry(1, 7, 5);
  const particles: Mesh[] = Array.from({ length: 15 }, () =>
    M(root, geo, flat(id === "pier" ? "#e1ffff" : id === "mine" ? "#ffc04a" : "#f2cc92")));
  particles.forEach(p => p.scale.setScalar(0));
  return { root, ride, particles };
}

// Kendaraan yang datang tetap di tempat saat kendali kembali ke pemain.
const scenes = new Map<LocationId, ReturnType<typeof makeSet>>();
const stations = new Map<LocationId, Group>();
const riders = new Map<string, ReturnType<typeof buildCharacter>>();
export function Station({ id }: { id: LocationId }) {
  if (!stations.has(id)) stations.set(id, station(id));
  if (!scenes.has(id)) scenes.set(id, makeSet(id));
  const { root, ride } = scenes.get(id)!;
  const [x, z] = routes[id].park;
  useLayoutEffect(() => {
    root.position.set(x, id === "pier" ? -.3 : 0, z);
    root.rotation.y = Math.PI;
    ride.move(0, 0, 0, 0);
  }, [id, root, ride, x, z]);
  return <group dispose={null}><primitive object={stations.get(id)!} /><primitive object={root} /></group>;
}

export function Journey({ trip, overlay }: { trip: Trip } & Overlay) {
  const id = trip.to;
  if (!scenes.has(id)) scenes.set(id, makeSet(id));
  const { root, ride, particles } = scenes.get(id)!;
  const gold = useBallots((s) => hasAllBallots(s.found));
  const hat = collection(s => s.hat);
  const who = hat === "zama" || hat === "juniper" || hat === "plum" ? hat : gold ? "goldie" : "william";
  if (!riders.has(who)) riders.set(who, buildCharacter(who));
  const rider = riders.get(who)!;
  const def = LOCATION_DEFS[id];
  const { park: [px, pz], arrival: [ax, az], length: approach } = routes[id];
  const [height, back] = def.view ?? [3.1, 8.6];
  const state = useRef({ t: 0, last: -1, step: -1, phase: 0, offset: 0, graze: 0 });
  const sea = id === "pier", mine = id === "mine", coach = id === "dusty";
  useLayoutEffect(() => () => {
    root.position.set(px, sea ? -.3 : 0, pz);
    particles.forEach(p => p.scale.setScalar(0));
    if (sea) ride.move(0, 0, 0, 0);
  }, [root, px, pz, sea, particles, ride]);
  const duration = trip.short ? 2.6 : 6.6;

  useFrame(({ camera }, raw) => {
    const c = state.current;
    const dt = Math.min(raw, .12);
    c.t += dt;
    const t = c.t;
    const stop = duration - (trip.short ? .85 : 1.5);
    const u = Math.min(1, t / stop);
    const progress = u * (1 + u - u * u);
    const length = trip.short ? 5 : approach;
    const distance = progress * length;
    const z = pz + length - distance;
    const level = sea ? -.3 : id === "valley" ? .12 * ease(10.5, 11.2, z) * (1 - ease(14.6, 15.3, z)) : 0;
    root.position.set(px, level, z);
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
    ride.move(t, dt, distance, speed);
    const down = ease(stop, duration - .14, t);
    const mounted = 1 - down;
    const [sx, sy, sz] = ride.seat;
    const bounce = Math.sin(down * Math.PI);
    const stride = Math.min(1, speed * .32);
    animate(rider, bounce > .08 ? "jump" : "idle", t, dt, c, 0);
    const x = (px - sx) * mounted + ax * down;
    const y = (level + sy + ride.root.position.y + stride * .042 * Math.sin(t * 16)) * mounted + .72 * bounce;
    const rz = (z - sz) * mounted + az * down;
    rider.root.position.set(x, y, rz);
    rider.root.rotation.y = Math.PI - Math.sign(ax - px) * bounce * 1.25;
    Object.assign(playerPos, { x, y, z: rz, yaw: Math.PI });
    if (mounted > .9) {
      rider.armL.rotation.x = rider.armR.rotation.x = sea ? -1.15 + .36 * Math.cos(t * 5) : -1.12;
      rider.legL.rotation.x = rider.legR.rotation.x = id === "valley" ? -.5 : -1.36;
      if (id === "valley") {
        rider.legL.rotation.z = .97;
        rider.legR.rotation.z = -.97;
      }
    }
    particles.forEach((p, i) => {
      const a = (i / particles.length + t * 1.5) % 1;
      p.position.set((i % 2 ? -1 : 1) * (.55 + a * (sea ? 1.5 : .48)), .12 + a * (sea ? .05 : .6), -.7 - a * 3);
      p.scale.setScalar(stride * (mine ? .044 : .18) * Math.sin(a * Math.PI));
      if (sea) p.scale.setY(.035);
    });
    // Pandangan tiga perempat berakhir tepat di posisi kamera jalan kaki.
    const wide = 1 - ease(stop * .38, duration, t);
    const side = (coach ? 6.4 : sea ? 4.2 : 3.6) * Math.sign(ax - px);
    const focusX = px + (ax - px) * ease(stop - .45, duration, t);
    const focusZ = z + (az - pz) * ease(stop - .45, duration, t);
    camera.position.set(focusX + side * wide, height + (4.7 - height) * wide + 1.25*Math.sin(wide*Math.PI), focusZ + back - 2.7 * wide);
    camera.lookAt(focusX, EYE - .38 * wide, focusZ - 1.3 * wide);
    if (overlay.current && t > stop) overlay.current.style.opacity = String(1 - ease(stop, duration, t));
    if (t >= duration) useWorld.getState().arrive(trip);
  });
  return <primitive object={rider.root} dispose={null} />;
}

export function JourneyOverlay({ trip, skip, overlay }: { trip: Trip; skip: Request } & Overlay) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !["Escape", "Space", "Enter"].includes(e.code)) return;
      e.preventDefault();
      skip.current = trip;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skip, trip]);
  return <div ref={overlay} className="cut journey">
    <div className="cut-bar top" /><div className="cut-bar bottom" />
    <div className="journey-title">
      <small>{routes[trip.to].ride}</small>
      <strong>{LOCATIONS[trip.to].name}</strong>
      <i>{routes[trip.to].line}</i>
    </div>
    <button className="cut-skip" onClick={() => { skip.current = trip; }}>Skip journey <kbd>Space</kbd></button>
  </div>;
}
