import type { LocationId } from "./store";
import type { P2 } from "./toon/geo";

type Route = {
  ride: string;
  stop: string;
  line: string;
  color: string;
  booth: P2;
  park: P2;
  yaw: number;
  arrival: P2;
};

export const routes: Record<LocationId, Route> = {
  dusty: {
    ride: "Stagecoach", stop: "Dusty Express", line: "Where every rumour gets a head start.",
    color: "#af3931", booth: [6.6, 3.6], park: [6.6, 6], yaw: -Math.PI / 2, arrival: [2, 7.6],
  },
  mine: {
    ride: "Mine cart", stop: "Ruby Rail", line: "Where secrets are buried.",
    color: "#425a65", booth: [-7.8, 4.95], park: [-3.7, 6], yaw: Math.PI / 2, arrival: [-3.6, 9.6],
  },
  valley: {
    ride: "Horseback", stop: "Willow Stables", line: "Follow the river home.",
    color: "#347656", booth: [7.8, 3.85], park: [7.8, 5.9], yaw: -Math.PI / 2, arrival: [3.5, 9.35],
  },
  pier: {
    ride: "Wooden skiff", stop: "Foggy Ferry", line: "Some things only surface at low tide.",
    color: "#21697b", booth: [5.9, -2.4], park: [2.45, 4], yaw: 0, arrival: [1.35, -5.2],
  },
};

export type Trip = { to: LocationId; short: boolean; variant: number };
const key = (id: LocationId) => "shadowisle.trip.v1." + id;
export function planTrip(to: LocationId): Trip {
  const short = !!localStorage.getItem(key(to)) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { to, short, variant: Math.random() };
}
export function markArrival(to: LocationId) {
  localStorage.setItem(key(to), "1");
}
