import { Group } from "three";
import { routes } from "../routes";
import type { LocationId } from "../store";
import { animateBeast, buildBeast } from "./animals";
import { bake, box, cylinder, detail, flat, G, glow, M, torus, type P3 } from "./geo";
import * as P from "./props";
import { rowboat } from "./things";

const wood = "#693d2e", brass = "#f2b449", cream = "#ffe1a2";
const half = Math.PI / 2;
export function plank(g: Group, color: string, pos: P3, size: P3, rot?: P3) {
  return M(g, box(...size), flat(color), pos, rot);
}

export function depot(id: LocationId) {
  const g = new Group();
  const { color, stop } = routes[id];
  plank(g, wood, [0, .08, 0], [3.5, .16, 1.8]);
  plank(g, color, [0, .65, 0], [3.1, 1, 1.4]);
  for (let i = -5; i <= 5; i++) {
    plank(g, cream, [i * .27, .64, .71], [.045, .85, .05]);
    plank(g, i % 2 ? cream : color, [i * .32, 2.42, 0], [.325, .16, 2.25], [.13, 0, 0]);
  }
  plank(g, wood, [0, 1.17, 0], [3.4, .15, 1.65]);
  plank(g, "#925438", [0, 1.68, -.62], [3, 1.14, .12]);
  for (const side of [-1, 1]) {
    plank(g, wood, [side * 1.44, 1.74, .55], [.14, 1.36, .16]);
    plank(g, cream, [side * .65, 1.72, -.54], [.72, .78, .05]);
    for (let j = 0; j < 4; j++) plank(g, color, [side * .65, 1.9 - j * .12, -.5], [.49, .04, .03]);
    M(g, cylinder(.12, .14, .24, 8), glow("#ffdf88"), [side * 1.18, 1.9, .55]);
  }
  P.signBoard(g, stop.toUpperCase(), 3.35, [0, 2.7, .84], { bg: color, ink: "#fff6da" });
  M(g, cylinder(.19, .22, .14, 14), flat(brass), [0, 1.32, .36]);
  return bake(g);
}

export function track(g: Group, length: number) {
  for (let z = -length / 2; z < length / 2; z += .68) plank(g, wood, [0, .04, z], [1.8, .1, .22]);
  for (const x of [-.61, .61]) plank(g, "#7e8289", [x, .13, 0], [.1, .09, length]);
}

// Arah maju +Z. Roda, dayung dan kuda punya sendi sendiri.
export function vehicle(id: LocationId) {
  const root = new Group();
  const body = G(root);
  const wheels: Group[] = [], oars: Group[] = [];
  const coach = id === "dusty";
  const horse = coach || id === "valley" ? buildBeast(coach ? "palomino" : "horse") : null;
  const radius = coach ? .49 : .23;
  const gait = { phase: 0, offset: 0, graze: 0 };
  const seat: P3 = coach ? [0, 1.09, 1.14] : id === "valley" ? [0, 1.19, -.1] : id === "mine" ? [0, .53, 0] : [0, .16, -.32];
  if (horse) {
    const harness = G(root, [0, 0, coach ? 3.06 : 0]);
    harness.add(horse.root);
    plank(harness, "#a53428", [0, 1.4, -.12], [.93, .21, .83]);
    plank(harness, wood, [0, 1.52, -.12], [.8, .13, .7]);
    for (const s of [-1, 1]) {
      plank(harness, wood, [s * .415, 1.18, .06], [.045, .55, .11]);
      if (coach) plank(body, wood, [s * .51, .94, 2.21], [.075, .08, 2.15], [-.18, 0, 0]);
    }
  }
  if (coach || id === "mine") {
    for (const s of [-1, 1]) for (const end of [-1, 1]) {
      const wheel = G(root, [s * (coach ? .86 : .61), coach ? radius : radius + .17, end * (coach ? .94 : .56)]);
      wheels.push(wheel);
      M(wheel, torus(radius - .045, .06), flat(coach ? wood : "#374052"), [0, 0, 0], [0, half, 0]);
      for (let i = 0; i < 5; i++) plank(wheel, coach ? brass : "#697480", [0, 0, 0], [.085, radius * 1.83, .055], [i * Math.PI / 5, 0, 0]);
      M(wheel, cylinder(.105, .105, .19, 10), flat(brass), [0, 0, 0], [0, 0, half]);
      bake(wheel);
    }
    if (coach) {
      plank(body, wood, [0, .77, 0], [1.5, .22, 2.92]);
      plank(body, "#aa3029", [0, 1.25, -.36], [1.45, .93, 2.05]);
      plank(body, wood, [0, 1.33, 1.15], [1.36, .22, .6]);
      plank(body, "#442933", [0, 2.63, -.36], [1.78, .23, 2.46]);
      for (const x of [-.67, .67]) {
        for (const z of [-1.3, -.35, .58]) plank(body, "#ab352c", [x, 2, z], [.14, 1.32, .14]);
        for (const y of [1.09, 1.69, 2.49]) plank(body, brass, [x, y, -.36], [.17, .065, 2.12]);
        M(body, cylinder(.14, .14, .29, 10), glow("#ffda7a"), [x, 1.88, .79]);
      }
      P.signBoard(G(body, [-.74, 1.37, -.36], [0, -half, 0]), "EXPRESS", 1.34, [0, 0, 0]);
      P.crate(body, 0, -.62, .63, 2.74);
    } else {
      plank(body, wood, [0, .61, 0], [1.38, .14, 1.85]);
      for (const s of [-1, 1]) {
        plank(body, "#476077", [s * .67, .99, 0], [.13, .78, 1.83], [0, 0, -s * .13]);
        plank(body, "#3d5066", [0, .99, s * .88], [1.4, .78, .14]);
        plank(body, brass, [s * .72, 1.36, 0], [.17, .095, 1.98]);
        for (const z of [-.71, .71]) plank(body, wood, [s * .74, 1, z], [.07, .7, .13]);
      }
      P.gem(body, [0, 1, .99], .26);
    }
  } else if (id === "pier") {
    root.add(rowboat());
    for (const s of [-1, 1]) {
      const oar = G(root, [s * .58, .43, 0]);
      oars.push(oar);
      plank(oar, wood, [s * .45, 0, 0], [1.75, .07, .07]);
      plank(oar, "#d78a40", [s * 1.17, 0, 0], [.58, .085, .26]);
    }
  }
  bake(body);
  function move(t: number, dt: number, distance: number, speed: number) {
    if (horse) animateBeast(horse, t, dt, gait, { speed });
    for (const w of wheels) w.rotation.x = distance / radius;
    if (id === "pier") {
      root.rotation.z = .045 * Math.cos(t * 3);
      root.position.y = .04 * Math.sin(t * 3.5);
      oars.forEach((o, i) => {
        o.rotation.y = (i ? 1 : -1) * .62 * Math.cos(5 * t);
        o.rotation.z = (i ? -1 : 1) * (.27 + .23 * Math.sin(5 * t));
      });
    }
  }
  return { root, seat, move };
}

export function station(id: LocationId) {
  return detail(.68, () => {
    const { booth: [x, z], park: [a, b], yaw } = routes[id];
    const g = new Group();
    const kiosk = depot(id);
    kiosk.position.set(x, 0, z);
    kiosk.rotation.y = id === "pier" ? Math.PI : 0;
    g.add(kiosk);
    const parked = G(g, [a, id === "pier" ? -.3 : 0, b], [0, yaw, 0]);
    const transport = vehicle(id);
    if (id === "pier") transport.move(0, 0, 0, 0);
    parked.add(transport.root);
    if (id === "mine") track(parked, 5);
    return g;
  });
}
