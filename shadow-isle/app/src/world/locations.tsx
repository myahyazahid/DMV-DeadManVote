// Empat tempat di Shadow Isle. Isinya ada di folder places/.
import { dusty } from "./places/dusty";
import type { LocationDef } from "./places/kit";
import { mine } from "./places/mine";
import { pier } from "./places/pier";
import { valley } from "./places/valley";
import { routes } from "./routes";
import type { LocationId } from "./store";

export { buildDusty } from "./places/dusty";
export { Static, type LocationDef } from "./places/kit";
export { cellPos } from "./places/mine";
export { buildPier } from "./places/pier";
export { buildValley, NPCS } from "./places/valley";
export const LOCATION_DEFS: Record<LocationId, LocationDef> = { dusty, mine, valley, pier };

// Loket dan kendaraan memakai koordinat yang sama dengan model stasiun.
for (const id of Object.keys(routes) as LocationId[]) {
  const def = LOCATION_DEFS[id];
  const { booth: [x, z], park: [px, pz], stop } = routes[id];
  def.colliders.push({ x, z, w: 3.2, d: 1.5 },
    { x: px + (id === "dusty" ? -1 : 0), z: pz, w: id === "dusty" ? 5.8 : id === "pier" ? 1.3 : 2.4, d: id === "pier" ? 3 : 1.6 });
  def.interactables.push({ id: "station", label: stop + " ? Open the map", x, z, radius: 2.6, action: { kind: "travel" } });
}
