// Empat tempat di Shadow Isle. Isinya ada di folder places/.
import { dusty } from "./places/dusty";
import type { LocationDef } from "./places/kit";
import { mine } from "./places/mine";
import { pier } from "./places/pier";
import { valley } from "./places/valley";
import type { LocationId } from "./store";

export { buildDusty } from "./places/dusty";
export { Static, type LocationDef } from "./places/kit";
export { cellPos } from "./places/mine";
export { buildPier } from "./places/pier";
export { buildValley, NPCS } from "./places/valley";
export const LOCATION_DEFS: Record<LocationId, LocationDef> = { dusty, mine, valley, pier };
