import { actor } from "./acting";
import { action, advance, interiors, performanceState } from "./actions";
import { ease } from "./toon/geo";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Group } from "three";
import { G, M, box, cylinder, flat,bake } from "./toon/geo";
import { barrel, bench, crate, signBoard } from "./toon/props";
import { buildCharacter, type CastId } from "./toon/cast";
import { animate } from "./toon/rig";
import { sfx } from "../audio/sound";
import { useWorld } from "./store";
import { useGame } from "../game/store";
import { isPlaying } from "../cutscene/store";
import { restAt } from "./Weather";
import { award } from "./Keepsakes";
import { streetTune } from "./Street";

const rooms: Record<string, [string, CastId, string, string, string]> = {
  saloon: ["Saloon", "ruby", "#af5044", "Order sarsaparilla", "Cold glass, warm piano. Ruby plays a tune for the road."],
  sheriff: [
    "Sheriff’s Office",
    "rusty",
    "#587d80",
    "Read the duty roster",
    "Rusty took every Sunday shift. He leaves Fridays free to write home.",
  ],
  townhall: ["Town Hall", "tibbs", "#518579", "Inspect the seal", "Five slots, five keys. No one can open a single vote."],
  lab: [
    "Ada’s Laboratory",
    "ada",
    "#626c94",
    "Tilt the ink",
    "The ink shimmers violet. Even held to the light, no letters show.",
  ],
  maize: ["Granny’s Kitchen", "maize", "#be7651", "Break bread", "Granny saves you the corner piece."],
  hotel: [
    "The Lantern Inn",
    "birch",
    "#996085",
    "Stay overnight",
    "Dawn. The innkeeper left a folded newspaper by the bed. Your case clock is unchanged.",
  ],
  store: ["General Store", "barley", "#367f76", "Take a carrot", "A slightly crooked carrot. Good enough for Ginger."],
  bank: ["Island Bank", "tibbs", "#687761", "Read the ledger", "Three charges for the same pier, each marked ‘final payment’."],
};
export const hasRoom = (id: string) => Object.hasOwn(rooms, id);
let current = "saloon";
export function useDoors() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(),
        g = useGame.getState();
      if (
        e.code !== "KeyI" ||
        e.repeat ||
        w.trip ||
        w.scenic ||
        w.talk ||
        w.mapOpen ||
        g.busy ||
        g.panel ||
        g.judgeOpen ||
        isPlaying() ||
        !w.nearby ||
        !hasRoom(w.nearby.id)
      )
        return;
      if (performanceState.current) return;
      current = w.nearby.id;
      sfx("door");
      g.setPanel("room");
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
}
function interior(id: string) {
  const g = new Group(),
    [name, , wall] = rooms[id];
  function block(color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    M(g, box(w, h, d, 0.025), flat(color), [x, y, z]);
  }
  const oak = "#704133",
    gold = "#ebbd61",
    paper = "#fff0be";
  for (let i = 0; i < 16; i++) block(i % 2 ? "#b97849" : "#ae6e43", i * 0.5 - 3.75, -0.1, 0, 0.49, 0.2, 6);
  block(wall, 0, 2, -3, 8, 4, 0.14);
  for (const x of [-3.94, 3.94]) {
    block(wall, x, 2, 0, 0.14, 4, 6);
    block(oak, x, 3.8, 0, 0.26, 0.35, 6);
  }
  for (let i = 0; i < 16; i++) block(oak, i * 0.5 - 3.75, 0.43, -2.88, 0.48, 0.86, 0.15);
  block(oak, 0, 3.77, -2.83, 8, 0.26, 0.28);
  signBoard(g, name, 3.4, [0, 3, -2.76]);
  for (const x of [-2.8, 2.8]) {
    block(paper, x, 2.25, -2.86, 1.48, 1.76, 0.08);
    block(oak, x, 2.25, -2.76, 0.09, 1.86, 0.08);
    block(oak, x, 2.25, -2.76, 1.55, 0.09, 0.08);
  }
  block(wall, 0, 0.015, 1.45, 4, 0.04, 2.4);
  block(gold, 0, 0.041, 1.45, 3.72, 0.015, 2.1);
  block(wall, 0, 0.055, 1.45, 3.62, 0.015, 2);
  block(oak, 0.5, 0.55, -0.26, 4.1, 1, 0.84);
  block("#d69b5b", 0.5, 1.11, -0.26, 4.35, 0.16, 1);
  for (let i = 0; i < 5; i++) block("#925638", -1 + i * 0.75, 0.57, 0.18, 0.65, 0.81, 0.06);
  if (id === "hotel" || id === "maize") {
    block(oak, -2.75, 0.29, 0.3, 1.6, 0.56, 3.4);
    block(paper, -2.75, 0.65, 0.3, 1.64, 0.26, 3.4);
    block(wall, -2.75, 0.85, 0.8, 1.68, 0.18, 2.46);
    block(paper, -2.75, 0.92, -0.88, 1.32, 0.25, 0.58);
  } else if (id === "sheriff" || id === "bank") {
    for (let i = 0; i < 8; i++) block("#383a3e", -3.75 + i * 0.27, 1.75, -0.3, 0.09, 3.5, 0.09);
    block("#49444a", -2.8, 0.91, -1.8, 1.45, 1.8, 1.3);
    block(gold, -2.8, 0.91, -1.12, 0.42, 0.42, 0.09);
  } else if (id === "store") {
    for (let i = 0; i < 3; i++) crate(g, -2.8, 0, 0.85, 0.85 * i);
  } else {
    barrel(g, -2.9, -0.1);
    bench(g, -2.9, 1.4, 1.57);
  }
  if (id === "saloon" || id === "lab") {
    for (let i = 0; i < 5; i++) {
      const mat = flat([gold, "#507959", "#8747b5"][i % 3]);
      M(g, cylinder(0.11, 0.14, 0.38, 12), mat, [0.72 + i * 0.34, 1.38, -0.35]);
      M(g, cylinder(0.055, 0.055, 0.21, 12), mat, [0.72 + i * 0.34, 1.65, -0.35]);
    }
  } else if (id === "townhall") {
    block(oak, 1.52, 1.6, -0.2, 1, 0.85, 0.72);
    block(gold, 1.52, 2.05, -0.2, 1.06, 0.08, 0.8);
    block("#241b1c", 1.52, 2.1, -0.2, 0.55, 0.02, 0.06);
  } else if (id === "maize") {
    for (let i = 0; i < 4; i++) block(gold, 1.2 + i * 0.23, 1.36, -0.15, 0.21, 0.32, 0.47);
  } else for (let i = 0; i < 4; i++) block(i % 2 ? paper : gold, 1.4, 1.24 + i * 0.085, -0.12, 0.93, 0.08, 0.56);
  return bake(g);
}
function View({ focus, take }: { focus: number; take:number }) {
  const visitor=useMemo(()=>buildCharacter("william",.65),[]);
  const perform=useMemo(()=>actor(visitor),[visitor]);
  const step=useRef({phase:0,offset:0});
  const act=useMemo(()=>take?action(current,interiors[current],0,0,()=>{}):null,[take]);
  const room = useMemo(() => interior(current), []);
  const host = useMemo(() => buildCharacter(rooms[current][1], 0.55), []);
  const m = useRef({ phase: 0, offset: 0 });
  useFrame(({ camera, clock }, dt) => {
    visitor.root.rotation.z=0;
    animate(visitor,"idle",clock.elapsedTime,dt,step.current);
    const playing=act && !advance(act,Math.min(dt,.05),false,()=>{}) ? act : null;
    perform(playing,dt);
    const sleep=playing?.pose==="sleep"?ease(0,.35,playing.time)*(1-ease(3.66,4,playing.time)):0;
    visitor.root.position.set(-.7-2.05*sleep,.07+1.32*sleep,1.12+.13*sleep);
    visitor.root.rotation.y=(playing?1.25:2.25)*(1-sleep);
    camera.position.z+=( (playing?4.6:6)-camera.position.z)*(1-Math.exp(-dt*4));
    camera.position.x += (focus - camera.position.x) * (1 - Math.exp(-dt * 4));
    camera.lookAt(playing ? -.48-2.14*sleep : focus*.3, 1.31, playing ? .54 : -.25);
    animate(host, playing ? "talk" : clock.elapsedTime % 7 < 2 ? "wave" : "idle", clock.elapsedTime, dt, m.current);
  });
  return (
    <>
      <hemisphereLight intensity={1.65} />
      <directionalLight position={[3, 7, 4]} intensity={2.1} color="#ffd595" />
      <primitive object={room} />
      <primitive object={visitor.root} dispose={null} />
      <primitive object={host.root} position={[0, .31, -1.5]} />
    </>
  );
}
export function Room() {
  useEffect(()=>()=> {
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
      document.querySelector(".world canvas")?.animate([{opacity:.32},{opacity:1}],{duration:420});
  },[]);
  const [name, , , activity, text] = rooms[current];
  const [result, show] = useState(""),
    [focus, pan] = useState(0);
  const [take,replay] = useState(0);
  const act = () => {
    replay(t=>t+1);
    if (current === "hotel") {
      restAt("night");
      sfx("door");
    }
    if (current === "saloon") streetTune();
    if (current === "store") localStorage.setItem("dmv.carrot", "1");
    if (current === "maize") {
      if (localStorage.getItem("dmv.bouquet")) {
        localStorage.removeItem("dmv.bouquet");
        award("Flowers for Granny");
      }
      useGame.getState().setPanel(null);
      useWorld
        .getState()
        .startTalk({ id: "maize", name: "Granny Maize", who: "maize", meal: true, lines: ["*" + text, "Stay as long as you like."] });
      return;
    }
    sfx("page");
    pan(current==="hotel"?-1.4:1.2);
    show(text);
  };
  return (
    <div className={"inside" + (current === "hotel" && result ? " overnight" : "")}>
      <h2>{name}</h2>
      <div style={{ width: "min(530px,76vw)", height: "min(285px,40vh)" }}>
        <Canvas dpr={1} camera={{ position: [0, 3.1, 6], fov: 42 }}>
          <color attach="background" args={["#562f29"]} />
          <View focus={focus} take={take} />
        </Canvas>
      </div>
      <label>
        Look around{" "}
        <input type="range" min="-2.5" max="2.5" step=".05" value={focus} onChange={(e) => pan(Number(e.target.value))} />
      </label>
      <button onClick={act}>{activity}</button>
      <p role="status">{result}</p>
    </div>
  );
}
