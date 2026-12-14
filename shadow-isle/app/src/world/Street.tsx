import type { Group } from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWorld, playerPos } from "./store";
import { useGame } from "../game/store";
import { Label } from "./Label";
import { Static } from "./places/kit";
import { buildCharacter, type CastId } from "./toon/cast";
import { animate } from "./toon/rig";
import { buildBeast, animateBeast } from "./toon/animals";
import { wagon } from "./toon/things";
import { crate, lanternHead } from "./toon/props";
import { tone, sfx } from "../audio/sound";
import { award } from "./Keepsakes";
import { lead } from "./casebook";
import { burst } from "./fx";

import { performanceState, streetPoses, startAct, action } from "./actions";
const streetX = -1.65, streetZ = 6.4;
const scenes = [
  ["Catch the runaway hen", "She was halfway to the saloon! Back to the coop, Mabel."],
  ["Help lift the wagon", "That did it! I’ll take the slow road home."],
  ["Visit the travelling trader", "Fresh carrots for the horses. First one's on me."],
  ["Listen to a street tune", "My mother played that one on washday."],
  ["Find the missing button", "A brass coat button. Look near the chapel bell."],
  ["Settle a quarrel", "He says a tomato is a fruit! Fine, he can put it in his pie."],
  ["Call the dog", "Here, boy! The kids have been running since breakfast."],
  ["Help stack supplies", "These crates are for the dock. Much obliged."],
  ["Examine the lantern", "A cold wick. Whoever left this was walking in the dark."],
] as const;
const speakers: CastId[] = ["barley", "barley", "barley", "ruby", "barley", "coral", "william", "barley", "william"];
export function streetTune() {
  [330, 392, 440, 494, 440, 392, 330, 294, 262, 330, 392, 330, 294, 247, 262].forEach((f, i) => tone(f, i * 0.23, 0.31, 0.11));
}
function Local({ who, side = 0, running = false }: { who: CastId; side?: number; running?: boolean }) {
  const r = useMemo(() => buildCharacter(who, 0.4), [who]);
  const motion = useRef({ phase: 0, offset: side });
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const chasing=running&&performanceState.current?.id!=="street";
    if(running&&!chasing){
      r.root.position.set(side*2,0,-.3);
      r.root.rotation.y=-side;
    }
    if (chasing) {
      const a = t * 1.45 + side;
      r.root.position.set(1.85 * Math.sin(a), 0, 1.2 * Math.cos(a));
      r.root.rotation.y = a + Math.PI / 2;
    }
    animate(r, chasing ? "run" : Math.sin(t + side * 2) > 0 ? "talk" : "wave", t, dt, motion.current);
  });
  return (
    <primitive
      object={r.root}
      position={[side, 0, 0]}
      rotation={[0, -side * 1.45, 0]}
      scale={r.root.scale.x}
      dispose={null}
    />
  );
}
function Chase({ hen }: { hen: boolean }) {
  const pet = useMemo(() => buildBeast(hen ? "chicken" : "dog"), [hen]);
  const m = useRef({ phase: 0, offset: 0, graze: 0 });
  useFrame(({ clock }, dt) => {
    const a = clock.elapsedTime * 1.45 + 1.7;
    const caught=performanceState.current?.id==="street";
    if(caught)pet.root.position.set(0,0,.35);
    else pet.root.position.set(1.85 * Math.sin(a), 0, 1.2 * Math.cos(a));
    pet.root.rotation.y = caught?0:a + Math.PI / 2;
    animateBeast(pet, clock.elapsedTime, dt, m.current, { speed: caught?0:2.4, flap: hen ? 1 : 0 });
  });
  return <primitive object={pet.root} dispose={null} />;
}
export function Street({ night }: { night: boolean }) {
  const [event, set] = useState(-1);
  const [engaged,engage]=useState(false);
  const talking=useWorld(s=>s.talk?.id==="street");
  const cart=useRef<Group>(null);
  useEffect(()=>{
    if(engaged&&!talking){engage(false);set(-1)}
  },[engaged,talking]);
  useFrame(()=>{
    const act=performanceState.current;
    if(cart.current)cart.current.rotation.z=-.14*(1-(act?.pose==="wagon"?Math.min(1,act.time):0));
  });
  const [close,approach]=useState(false);
  useFrame(()=>{if(event>=0&&close!==near())approach(!close)});
  const at = useWorld((s) => s.location);
  const near = () => Math.hypot(playerPos.x - streetX, playerPos.z - streetZ) < 3.2;
  useEffect(() => {
    set(-1);
    if (at !== "dusty") return;
    let bag: number[] = [];
    const pick = () => {
      const w = useWorld.getState();
      if (performanceState.current || w.talk || w.mapOpen || useGame.getState().panel) return;
      if (!bag.length) bag = Array.from({ length: 8 }, (_, i) => i);
      set(night ? 8 : bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    };
    const first = setTimeout(pick, 9000),
      timer = setInterval(pick, 41000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [at, night]);
  useEffect(() => {
    if (event < 0) return;
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(),
        g = useGame.getState();
      if (e.code !== "KeyG" || e.repeat || !near() || w.mapOpen || w.talk || w.scenic || g.panel || g.busy || g.judgeOpen) return;
      if (performanceState.current) return;
      startAct(action("street",streetPoses[event],streetX,streetZ,()=>{},true));
      const [label, line] = scenes[event];
      if (event === 3) streetTune();
      else sfx("page");
      if (event === 8) lead(line);
      if (event === 4 && localStorage.getItem("dmv.button") !== "returned") localStorage.setItem("dmv.button", "lost");
      if (event === 2) localStorage.setItem("dmv.carrot", "1");
      if (event !== 4) award(label);
      burst({ x: streetX, z: streetZ, y: 1, color: ["#ffca53", "#ffefb3"] });
      w.startTalk({ id: "street", who: speakers[event], name: label, lines: [line] });
      engage(true);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [event]);
  if (event < 0 || at !== "dusty") return null;
  return (
    <group position={[streetX, 0, streetZ]}>
      {!engaged && <Label text={close?"G · " + scenes[event][0]:"?"} p={[0, 2.85, 0]} />}
      {event === 0 ? (
        <Chase hen />
      ) : event === 6 ? (
        <>
          <Chase hen={false} />
          <Local who="button" side={0.5} running />
          <Local who="pip" side={-0.5} running />
        </>
      ) : event === 8 ? (
        <Static id="lost-lantern" build={g=>lanternHead(g,[0,.38,.35],1.55,"#b569fc")} />
      ) : (
        <>
          <Local who={event === 3 ? "ruby" : "barley"} side={event === 5 ? -0.7 : event===1 ? -1.65 : 0} />
          {event === 5 && <Local who="coral" side={0.7} />}
          {event === 1 && (
            <group ref={cart} rotation={[0, 0, -0.14]}>
              <Static id="lost-cart" build={(g) => wagon(g, 0, -.55)} />
            </group>
          )}
          {(event === 7 || event === 2) && (
            <Static
              id="merchant-crates"
              build={(g) => {
                crate(g, 1, 0);
                crate(g, -1, -0.25);
              }}
            />
          )}
        </>
      )}
    </group>
  );
}
