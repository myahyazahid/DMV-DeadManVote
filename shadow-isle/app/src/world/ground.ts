// Pijakan dan penghalang, dipakai pemain dan hewan.
import type { LocationDef } from "./places/kit";
import type { Collider } from "./store";

/** Beda tinggi yang masih bisa dilangkahi tanpa melompat. */
export const STEP = 0.3;
const RADIUS = 0.4;
const WADE = -0.42; // kedalaman berdiri di air dangkal

/** Penghalang dikelompokkan per petak 8 meter, supaya peta luas tetap murah diperiksa. */
const SIZE = 8;
const maps = new WeakMap<Collider[], Map<string, (Collider & { top: number })[]>>();
export function near(def: LocationDef, x: number, z: number) {
  let m = maps.get(def.colliders);
  if (!m) {
    m = new Map();
    for (const c of def.colliders) {
      const pad = Math.max(c.porch ? 3 : 1, (c.crown ?? 0) * 1.65);
      const top = c.h === undefined ? Infinity : c.h + Math.max(0, def.land.at(c.x, c.z)); // benda di pantai berdiri setinggi kota, bukan di dasar air
      for (let i = Math.floor((c.x - c.w / 2 - pad) / SIZE); i <= Math.floor((c.x + c.w / 2 + pad) / SIZE); i++)
        for (let j = Math.floor((c.z - c.d / 2 - pad) / SIZE); j <= Math.floor((c.z + c.d / 2 + pad) / SIZE); j++) {
          const k = `${i},${j}`;
          m.set(k, [...(m.get(k) ?? []), { ...c, top }]);
        }
    }
    maps.set(def.colliders, m);
  }
  return m.get(`${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`) ?? [];
}
// The storefront roof extends two metres past the building's front wall.
export function underPorch(c: Collider, x: number, z: number, pad = .4) {
  if (!c.porch) return false;
  const alongX = c.porch === "x";
  const front = alongX ? x - c.x - c.w / 2 : z - c.z - c.d / 2;
  const edge = alongX ? Math.abs(z - c.z) - c.d / 2 : Math.abs(x - c.x) - c.w / 2;
  return front >= -pad && front < 2 + pad && edge < pad;
}
export function lowRoof(def: LocationDef, x: number, z: number) {
  return near(def, x, z).some(c => underPorch(c, x, z));
}

/** `y` = tinggi kaki. */
export function blocked(x: number, z: number, def: LocationDef, y = def.land.at(x, z), radius = RADIUS) {
  const [x0, x1, z0, z1] = def.bounds;
  if (x < x0 || x > x1 || z < z0 || z > z1) return true;
  return near(def, x, z).some((c) => c.top > y + STEP && Math.abs(x - c.x) < c.w / 2 + radius && Math.abs(z - c.z) < c.d / 2 + radius);
}
/** Tinggi pijakan di bawah kaki: tanah, dasar air, atau atas peti, tong, dan jerami. Lebarnya sama dengan `blocked`, supaya tidak ada celah untuk tersangkut. */
export function floorAt(x: number, z: number, y: number, def: LocationDef) {
  let f = def.water?.(x, z) ? WADE : def.land.at(x, z); // semua air ada di ketinggian 0
  for (const c of near(def, x, z))
    if (c.h !== undefined && c.top > f && c.top <= y + STEP && Math.abs(x - c.x) < c.w / 2 + RADIUS && Math.abs(z - c.z) < c.d / 2 + RADIUS) f = c.top;
  return f;
}
