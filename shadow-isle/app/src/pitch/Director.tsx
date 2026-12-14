import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { DEMO } from "../menu/mode";
import { useGame, type Panel } from "../game/store";
import { useShot } from "../game/presentation";
import { HINTS, Phase, mineDone } from "../game/types";
import { useWorld, type LocationId } from "../world/store";
import { chapters, clock, reel, roll, usePitch, type Clip } from "./timeline";
import { Set } from "./Set";
import { sfx, tone } from "../audio/sound";
import "./pitch.css";

function live(location: LocationId, x: number, z: number, panel: Panel = null) {
  useWorld.setState({ location, spawn: [x,z], yaw: Math.PI, scenic:false, arriving:false,
    talk:null, mapOpen:false, nearby:null, toast:null });
  useGame.setState({ panel, judgeOpen:false });
  usePitch.setState({film:false, paused:false});
}

// Navigation only. Actions and receipts always come from the existing case.
function resume() {
  const {cs, evidence, known, file} = useGame.getState();
  if (!cs?.phase) return live("dusty",0,6);
  switch (cs.phase) {
    case Phase.Digging:
      if (mineDone(cs,evidence)) return live("dusty",-8,-1.6,"duel");
      return live("mine",0,3);
    case Phase.Nights:
      if (cs.interrogations < cs.nightsDone) return live("valley",6,-3.5);
      return live("valley",-6,-2,"lab");
    case Phase.Finale:
      if (!cs.bribeTaken && !known.bribeDeclined) return live("dusty",8,-1.6,"bribe");
      return live("dusty",0,-3.6,"vote");
    default: return live("dusty",0,-3.6,file ? "file" : "vote");
  }
}

export const cues: Partial<Record<Clip, [number, Parameters<typeof sfx>[0]][]>> = {
  leak:[[2,"tick"],[4,"page"],[7,"tick"],[10.6,"stamp"],[11.6,"stamp"],[12.6,"stamp"]],
  seal:[[1.6,"page"],[11.8,"key"]], arrival:[[1,"gull"],[8.5,"page"]],
  earth:[[.6,"dig"],[8.9,"key"]], standoff:[[2.5,"tick"],[5,"tick"]],
  offer:[[4.5,"coins"]], coins:[[.25,"coins"]], voters:[[5.8,"page"]], tally:[[8,"stamp"]],
};

function next(clip: Clip) {
  const {cs} = useGame.getState();
  if (clip === "leak") return roll("seal");
  if (clip === "seal") return roll("arrival");
  if (clip === "arrival") return live("dusty",0,6);
  if (clip === "coins") return roll("voters");
  if ((clip === "standoff" || clip === "compare") && cs?.phase === Phase.Digging) return live("dusty",-8,-1.6,"duel");
  if (clip === "sunset") return usePitch.setState({paused:true});
  resume();
}

export function PitchStage(){
  const {clip,take} = usePitch();
  useFrame((_,dt)=>{
    const state = usePitch.getState();
    if (state.paused || state.take !== take || document.hidden) return;
    const before = clock.time;
    clock.time += Math.min(dt,.15);
    for(const [at,sound] of cues[clip] ?? []) if (before < at && clock.time >= at) sfx(sound);
    if (["compare","seal","earth","tally"].includes(clip)) {
      const beat = Math.floor(clock.time*2);
      if (beat !== Math.floor(before*2) && beat%3===0) tone([220,330,440,494][beat%4],0,.4,.036,"sine");
    }
    if (clock.time >= reel[clip][1]) next(clip);
  },-2);
  return <Set key={take} clip={clip}/>;
}

export function textAt(clip: Clip, t: number): string[] {
  const {cs, known, checks} = useGame.getState();
  const clue = Object.values(known.cells).at(-1);
  const duel = known.duel.at(-1);
  switch(clip) {
    case "leak": return t<6 ? ["SHADOW ISLE   /   ELECTION EVE","Someone opened the ballot box."] :
      t<11 ? ["IMAGINE A TRANSPARENT CONTRACT","Anyone could read the answers."] :
      t<17 ? ["PUBLIC STATE   /   ILLUSTRATION","The whole town can see your secrets."] :
      ["","What’s left to play?"];
    case "seal": return t<5 ? ["01   /   ENCRYPT","Seal the ballot."] :
      t<12 ? ["02   /   COMPUTE","Count the votes while they stay encrypted."] :
      ["ZAMA   /   FULLY HOMOMORPHIC ENCRYPTION","Keep the mystery alive."];
    case "arrival": return t<6 ? ["SHADOW ISLE","Dead Men Vote"] : t<11 ?
      ["DUSTY HOLLOW","A burnt ballot. A lead at the mine."] : [];
    case "earth": return t<5 ? ["ZAMA   /   FHE.randEuint8","The hiding spots are encrypted."] :
      t<9 ? ["FHE.min   /   DISTANCE CHECK","Compare a dig with every hidden spot."] :
      ["PRIVATE CLUE   /   userDecrypt",clue === undefined ? "Only the clue comes back." : HINTS[clue].toUpperCase()];
    case "standoff": return ["DUSTY HOLLOW   /   HIGH NOON","Rusty already chose his moves."];
    case "compare": return t<4 ? ["ZAMA   /   FHE.fromExternal","Two encrypted moves."] :
      ["PRIVATE RESULT   /   userDecrypt",duel ? ["Draw","You win the round","Rusty wins the round"][duel.result] : "One outcome."];
    case "offer": return t<6 ? ["THE SALOON   /   ELECTION EVE","Fatwell has an offer."] : ["50 GOLD","“You know who to vote for.”"];
    case "coins": return ["ZAMA   /   ERC-7984",cs?.bribeTaken ? "50 GOLD accepted. Balance encrypted." : "A confidential balance."];
    case "voters": return ["TOWN HALL","Who gets your vote?"];
    case "tally": return t<8 ? ["ZAMA   /   FHE.add","20 townspeople. One detective."] :
      cs?.electionRecorded ? ["SIGNED TOTALS   /   FHE.checkSignatures","Maize  "+cs.maizeVotes+"     ·     Fatwell  "+cs.fatwellVotes] :
      ["PUBLIC DECRYPTION","The count is still pending."];
    case "sunset": return t<4 && checks ? ["CASE FILE",checks.filter(c=>c.state==="pass").length+" of "+checks.length+" checks passed"] :
      ["POWERED BY ZAMA","Dead Men Vote","Count every vote. Read none of them."];
  }
}

function Caption({clip}:{clip:Clip}) {
  const [tick,set] = useState(0);
  const standby = usePitch(s=>s.take===0 && s.paused);
  useEffect(()=>{
    const timer = setInterval(()=>set(Math.floor(clock.time*10)),90);
    return ()=>clearInterval(timer);
  },[]);
  const t=tick/10;
  const [kicker,line,sub] = textAt(clip,t);
  const title = !!sub || (clip==="arrival" && t<6) || (clip==="leak" && t>=17);
  return <div className="pitch-image" style={{backdropFilter:clip==="leak" && t>=16 ? "grayscale(1)" : undefined}}>
    {standby && <div className="pitch-ready">DEAD MEN VOTE <small>SPACE TO BEGIN　 ·　 H TO HIDE CONTROLS</small></div>}
    {clip==="leak" && t>=10.5 && t<17 && <div className="pitch-leak"><span>01　EVIDENCE　  /　  B4</span><span>02　INSIDER　　 /　  EXPOSED</span><span>03　BALLOT　　  /　  EXPOSED</span></div>}
    {line && !standby && <div className={title?"pitch-copy hero":"pitch-copy"} key={line}>
      <b>{kicker}</b><strong>{line}</strong>{sub && <i>{sub}</i>}
    </div>}
    <div className="pitch-fade" style={{opacity: standby ? 0 : Math.min(1,Math.max(0,1-t*2,1-(reel[clip][1]-t)*2))}}/>
  </div>;
}

export function Director({start}:{start:()=>Promise<void>}) {
  const {film,clip,controls,paused,take} = usePitch();
  const {cs, busy, error, panel, judgeOpen, known, file, checks} = useGame();
  const [starting,setStarting] = useState(false);
  const [message,report] = useState("");
  const intro = useRef(false);
  const phase = cs?.phase ?? Phase.None;
  const [act,,name] = reel[clip];

  useEffect(()=>useGame.subscribe((g,prev)=>{
    if (!prev.busy || g.busy || g.error || !g.cs || usePitch.getState().film) return;
    const shot = useShot.getState().shot;
    if (shot==="dig" && g.cs.digsUsed===1) roll("earth");
    if (shot==="duel" && g.cs.duelRound===1) roll("compare");
    if (shot==="accuse") roll("offer");
    if (shot==="bribe") roll("coins");
    if ((shot==="vote"||shot==="count") && g.cs.electionRecorded) roll("tally");
  }),[]);

  const blocked = !!busy || !!error || starting;
  const guide = phase===Phase.None ? "Open a case" : phase===Phase.Digging ?
    !cs?.digsUsed ? "Go to the mine" : "Meet Rusty" : phase===Phase.Nights ?
    cs && cs.interrogations<cs.nightsDone ? "Question a suspect" : "Visit the lab" :
    phase===Phase.Finale ? (cs?.bribeTaken || known.bribeDeclined ? "Go to Town Hall" : "Enter the saloon") :
    checks ? "Play the finale" : file ? "Inspect the case file" : "View election results";
  function cue(){
    if (blocked) return;
    if (film) return resume();
    if (!phase) {
      setStarting(true);
      report("");
      void start().catch(()=>report("Connection failed. Check Sepolia and retry.")).finally(()=>setStarting(false));
    } else if (phase===Phase.Digging && cs?.digsUsed && !cs.duelRound) roll("standoff");
    else if (phase===Phase.Finale && known.bribeDeclined) roll("voters");
    else if (checks) roll("sunset");
    else resume();
  }
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      const w=useWorld.getState();
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element)?.closest?.("input,textarea,select,dialog") ||
          w.trip || w.mapOpen || w.scenic || w.talk || judgeOpen || panel==="pause" || panel==="book" || panel==="room") return;
      const code=e.code;
      const nav=film || e.shiftKey;
      if (!film && !["KeyH","Enter"].includes(code) && !(nav && ["ArrowLeft","ArrowRight","KeyR"].includes(code))) return;
      if (!film && code==="Enter" && (panel || (e.target as Element)?.closest?.("button"))) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.repeat) return;
      if (code==="KeyH") usePitch.setState({controls:!controls});
      if (blocked) return;
      if (code==="Space" && film) {
        if (clock.time>=reel[clip][1]) roll(clip);
        else usePitch.setState({paused:!paused});
        if (!intro.current) {sfx("stamp");intro.current=true;}
      }
      if (code==="Enter") cue();
      if (code==="KeyR") roll(clip);
      if (code==="ArrowRight"||code==="ArrowLeft") roll(chapters[Math.max(0,Math.min(7,act-1+(code==="ArrowRight"?1:-1)))]);
    }
    window.addEventListener("keydown",key,true);
    return ()=>window.removeEventListener("keydown",key,true);
  });
  const showStart=!film && !phase && !blocked && !panel;
  return <>
    {film && <Caption key={take} clip={clip}/>}
    {film && DEMO && <div className="dmv-rehearsal">Local rehearsal · No FHE</div>}
    {!film && <div className="pitch-return" key={take}/>}
    {showStart && <button className="pitch-start" onClick={cue}>{message || (DEMO?"Start rehearsal":"Start case on Sepolia")}</button>}
    {controls && !panel && !error && !judgeOpen && <div className="pitch-controls">
      <b>{film ? "ACT 0"+act+"   /   "+name : busy || (starting?"Connecting…":guide)}</b>
      {film ? <span>Space {paused?"play":"pause"}　← → act　R replay　Enter gameplay</span> :
        <span>Enter next location　Shift + ← → act　Shift + R replay　Z HUD</span>}
      <span>H hide</span>
    </div>}
  </>;
}
