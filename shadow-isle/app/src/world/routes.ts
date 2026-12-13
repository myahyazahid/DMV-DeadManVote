import type { LocationId } from "./store";
import type { P2 } from "./toon/geo";

type Route = {
  ride: string;
  stop: string;
  line: string;
  color: string;
  booth: P2;
  park: P2;
  length: number;
  arrival: P2;
};

export const routes: Record<LocationId, Route> = {
  dusty: {
    ride: "Stagecoach", stop: "Dusty Express", line: "Where every rumour gets a head start.",
    color: "#af3931", booth: [-7.8, 12.6], park: [-3.9, 11.4], length: 14, arrival: [-1.45, 10.3],
  },
  mine: {
    ride: "Mine cart", stop: "Ruby Rail", line: "Where secrets are buried.",
    color: "#425a65", booth: [-10.35, 7.6], park: [-6.8, 8], length: 13, arrival: [-4.45, 8],
  },
  valley: {
    ride: "Horseback", stop: "Willow Stables", line: "Follow the river home.",
    color: "#347656", booth: [8.5, 5.8], park: [4, 6.5], length: 15, arrival: [1.9, 6.7],
  },
  pier: {
    ride: "Wooden skiff", stop: "Foggy Ferry", line: "Some things only surface at low tide.",
    color: "#21697b", booth: [8, -3.2], park: [2.75, 3.6], length: 14, arrival: [0, 3.6],
  },
};

export type Trip = { to: LocationId; short: boolean };
const key = (id: LocationId) => "shadowisle.trip.v1." + id;
export function planTrip(to: LocationId): Trip {
  const short = !!localStorage.getItem(key(to)) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { to, short };
}
export function markArrival(to: LocationId) {
  localStorage.setItem(key(to), "1");
}
