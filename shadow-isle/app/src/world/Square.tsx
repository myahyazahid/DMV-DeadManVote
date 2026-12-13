import { festival as decorate } from "./toon/zama";
import { fireworks } from "./toon/fireworks";
import { preferences } from "../menu/preferences";
import { useFrame } from "@react-three/fiber";
import { Label } from "./Label";
import { useMemo,useState,useEffect } from "react";
import { useGame } from "../game/store";
import { Phase } from "../game/types";
import { Static } from "./places/kit";
import { buildCharacter, type CastId } from "./toon/cast";
import { animate } from "./toon/rig";
import { billboard } from "./toon/things";
import { bunting } from "./toon/props";
import { playerPos } from "./store";

// Figuran tanpa interaksi berdiri di tepi jalur ke pintu Town Hall.
function Resident({
  who,
  x,
  z,
  yaw,
  act,
}: {
  who: CastId;
  x: number;
  z: number;
  yaw: number;
  act: "line" | "cheer" | "hush" | "watch";
}) {
  const rig = useMemo(() => buildCharacter(who, 0.44), [who]);
  const motion = useMemo(() => ({ phase: 0, offset: Math.abs(x * 3 + z) }), [x, z]);
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime;
    rig.root.visible =
      Math.hypot(camera.position.x - x, camera.position.z - z) > 2 && Math.hypot(playerPos.x - x, playerPos.z - z) < 34;
    if (!rig.root.visible) return;
    const beat = (t + motion.offset) % 6;
    const mode =
      act === "cheer"
        ? "wave"
        : act === "hush" && beat < 2
          ? "talk"
          : act === "line" && beat < 0.8
            ? "walk"
            : act === "watch" && beat < 1
              ? "nervous"
              : "idle";
    rig.root.position.z =
      z +
      (act === "line"
        ? 0.14 * Math.cos((Math.PI * Math.min(beat, 0.8)) / 0.8) + 0.14 * Math.min(1, Math.max(0, beat - 0.8) / 5)
        : 0);
    animate(rig, mode, t, Math.min(dt, 0.05), motion, act === "watch" ? 0.7 * Math.sin(t * 2) : 0);
  });
  return <primitive object={rig.root} dispose={null} position={[x, 0, z]} rotation={[0, yaw, 0]} />;
}
const voters: CastId[] = ["coral", "barley", "brine", "birch", "digby"];
function CountCelebration() {
  const sky = useMemo(fireworks, []);
  const reduced = preferences(s => s.reduced);
  useFrame(({clock}) => {
    if (!reduced) sky.update(clock.elapsedTime);
  });
  return <>
    <Static id="count-lanterns" build={decorate} />
    <primitive object={sky.group} visible={!reduced} />
  </>;
}

export function Square() {
  const phase = useGame((s) => s.cs?.phase ?? Phase.None);
  const evidence = useGame((s) => (s.evidence ?? 0) > 0);
  const cs=useGame(s=>s.cs);
  const local=useGame(s=>s.known.tally);
  const tally=cs?.electionRecorded?{maize:cs.maizeVotes,fatwell:cs.fatwellVotes}:local;
  const [chant,set]=useState(0);
  const vote = phase === Phase.Finale;
  const result = phase >= Phase.Voted && tally ? (tally.maize > tally.fatwell ? "maize" : "fatwell") : null;
  useEffect(()=>{
    if(!vote)return;
    const t=setInterval(()=>set(i=>(i+1)%4),3500);
    return ()=>clearInterval(t);
  },[vote]);
  const festival = vote || phase>=Phase.Voted;
  return (
    <>
      <Static
        id={"east-sign-" + (result ?? "campaign")}
        build={(g) =>
          billboard(
            g,
            33,
            1.5,
            -Math.PI / 2,
            result === "maize" ? "THANK YOU" : "FATWELL",
            result === "maize" ? "Dock volunteers wanted!" : result ? "This time, you chose me!" : "He already won. Vote anyway!",
          )
        }
      />
      {result && <CountCelebration />}
      {vote&&<>
        <Label p={[1.65+chant*.88,2.8,-4+chant*.92]} text={["Maize for the docks!","Who brought the rolls?","I brought the butter.","Four more years of Fatwell!"][chant]}/>
        <Static id="campaign-booths" build={g=>{
          billboard(g,-6,-4,.15,"MAIZE","Finish the pier");
          billboard(g,7,-4,-.15,"FATWELL","Trust tradition");
        }}/>
      </>}
      {vote && <Static id="square-vote" build={g => {
        bunting(g, [-10, 4.4, -3.5], [10, 4.4, -3.5], .94);
      }} />}
      {phase === Phase.Digging && evidence && (
        <>
          <Resident who="barley" x={-4.1} z={2.6} yaw={1.3} act="hush" />
          <Resident who="coral" x={-2.6} z={2.9} yaw={-1.8} act="hush" />
        </>
      )}
      {phase === Phase.Nights && <Resident who="jack" x={10.9} z={-1.7} yaw={-0.7} act="watch" />}
      {festival &&
        voters.map((who, i) => (
          <Resident
            key={who}
            who={who}
            x={vote ? 1.65 + i * 0.88 : -4 + i * 2}
            z={vote ? -4 + i * 0.92 : -2.9 + Math.abs(i - 2) * 0.43}
            yaw={vote ? -2.32 : result === "maize" ? 0 : Math.PI}
            act={vote ? "line" : result === "maize" ? "cheer" : "hush"}
          />
        ))}
    </>
  );
}
