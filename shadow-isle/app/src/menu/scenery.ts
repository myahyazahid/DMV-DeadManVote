import type { Group } from "three";
import type { SetDef } from "../cutscene/sets";
import type { Frame, FullPose } from "../cutscene/timeline";
import { M, box, cylinder, flat, glow, type P2 } from "../world/toon/geo";
import { barrel, signBoard } from "../world/toon/props";
import type { backdrop } from "./mode";

type Dusk = Pick<SetDef, "sky" | "fog" | "sun" | "sunPower" | "ambient">;
export const dusk: Record<ReturnType<typeof backdrop>, Dusk> = {
  pier: { sky: ["#704695", "#ff985e"], fog: [9, 39], sun: "#ffbc69", sunPower: 3.4, ambient: .72 },
  town: { sky: ["#73448a", "#ff9351"], fog: [11, 55], sun: "#ffad60", sunPower: 3, ambient: .78 },
  office: { sky: ["#513e71", "#ee845c"], fog: [12, 36], sun: "#ffbd76", sunPower: 1.3, ambient: .57 },
};

const pose = (at: P2, rot = 0, y = 0, mode?: FullPose["mode"]): FullPose =>
  ({ from: at, to: at, rot, y, mode, lit: 0 });

export const scenes = {
  pier: {
    actors: { ship: pose([4.6, 8]), william: pose([.36, 10.5], 2.74, .08) },
    distance: 6.7, height: 2.45, z: 10.5, x: .2,
  },
  town: {
    actors: { william: pose([.5, 9], -.45), maize: pose([-2.2, 8.1], 1.1, 0, "talk"),
      ruby: pose([4, 6], -.6, 0, "wave"), rusty: pose([-.85, 3.6], .32) },
    distance: 8, height: 2.8, z: 9, x: .4,
  },
  office: {
    actors: { william: pose([.5, 0], -.35, .43), box: pose([1.65, .92], -.34, 1.02) },
    distance: 6.3, height: 2.6, z: 0, x: .25,
  },
} satisfies Record<ReturnType<typeof backdrop>, { actors: Frame["actors"]; distance: number; height: number; z: number; x: number }>;

export function office(g: Group) {
  for (let i = 0; i < 24; i++) {
    M(g, box(.8, 10, .2), flat(i % 2 ? "#48706a" : "#456662"), [(i-12)*.8, 3, -2.6]);
    M(g, box(.8, .18, 14), flat(i % 2 ? "#784436" : "#844c35"), [(i-12)*.8, -.1, 1]);
  }
  M(g, box(5.7, 3.1, .24), flat("#492833"), [.2, 2.7, -2.4]);
  M(g, box(5.45, 2.85, .09), flat("#b66e45"), [.2, 2.7, -2.23]);
  signBoard(g, "SHADOW ISLE", 2.8, [.2, 3.86, -2.07]);
  for (let i = 0; i < 8; i++) {
    const x = -1.75 + (i%4)*1.25, y = i < 4 ? 3 : 1.91;
    M(g, box(.76,.89,.04), flat("#ffe5ae"), [x,y,-2.13], [0,0,.15*Math.cos(i*4)]);
    M(g, box(.11,.11,.1), flat("#be3523"), [x,y+.34,-2.08]);
    for (let j=0; j<3; j++) M(g, box(.45-j*.07,.038,.04), flat("#956845"), [x,y+.1-j*.13,-2.08]);
    if (i%4 !== 3) M(g, box(1.26,.035,.03), flat("#ac211c"), [x+.62,y+.34,-2.04]);
  }
  M(g, box(5,.2,1.65), flat("#a95f38"), [0,.92,1.2]);
  M(g, box(4.7,1,1.4), flat("#65392a"), [0,.4,1.2]);
  for (let i=0; i<4; i++) M(g, box(.78,.018,.63), flat("#ffeac2"), [-.7+i*.24,1.04+i*.02,1.5], [0,i*.45,0]);
  barrel(g, 3.3, -1);
  M(g, cylinder(.18,.29,.12,16), flat("#e0a740"), [-1.45,1.09,1]);
  M(g, cylinder(.05,.05,.8,12), flat("#7d4835"), [-1.45,1.5,1]);
  M(g, cylinder(.24,.47,.52,16), glow("#ffce69"), [-1.45,1.95,1]);
}
