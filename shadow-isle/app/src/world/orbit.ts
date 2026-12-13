import { near, underPorch } from "./ground";
import type { LocationDef } from "./locations";
import { look } from "./look";
import { damp } from "./movement";

/** Jarak kamera yang tidak menembus bangunan atau bukit. */
function clearDistance(x: number, y: number, z: number, dx: number, dy: number, dz: number, want: number, def: LocationDef) {
  for (let d = 0.8; d < want; d += 0.4) {
    const [px, pz] = [x + dx * d, z + dz * d];
    const above = y + dy * d - def.land.at(px, pz);
    if (above < 0.3) return Math.max(1, d - 0.4);
    for (const c of near(def, px, pz)) {
      const rx = Math.abs(px - c.x), rz = Math.abs(pz - c.z);
      if (above > 2.64 && above < 3.48 && underPorch(c, px, pz, .15)) return Math.max(1, d - .4);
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

// Retract immediately for obstructions, ease back out when the path clears.
export function resolveOrbit(a: { eye: number; side: number; tilt: number; dist: number },
  x: number, z: number, range: number, def: LocationDef, dt: number) {
  const probe = (angle: number, pitch: number, distance = range) => clearDistance(x, a.eye, z,
    -Math.sin(look.yaw + angle) * Math.cos(pitch), Math.sin(pitch),
    -Math.cos(look.yaw + angle) * Math.cos(pitch), distance, def);
  let offset = 0, pitch = look.pitch;
  const direct = probe(0, pitch);
  if (direct < 4.6 && near(def, x, z).some(c => c.crown && Math.hypot(c.x - x, c.z - z) < 6.5)) {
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
  const clearance = probe(a.side, elevation, Math.max(range, a.dist));
  const want = Math.min(range, clearance);
  a.dist = Math.min(clearance, a.dist + (want - a.dist) * damp(want < a.dist ? 11 : 5, dt));
  return elevation;
}
