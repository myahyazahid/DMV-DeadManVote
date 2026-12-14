import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { NeutralToneMapping } from "three";
import { useGame, type Panel } from "../game/store";
import { GamePanels } from "../game/Panels";
import { HINTS, NPC_NAMES } from "../game/types";
import { useWorld } from "../world/store";
import { preloadSfx, setMusic, setAmbience, sfx } from "../audio/sound";
import { Set } from "./Set";
import { Gameplay } from "./Gameplay";
import { cues, textAt } from "./Director";
import { cinematic, duration, edits, frameAt, prepareReplay, type SceneId } from "./replay";
import { clock, usePitch } from "./timeline";
import "./automatic.css";

const receipts=[
  ["Cast ballot","0xdab80b6e51f6eae544e41190beb36bae89ae03e2890a963fcfc8db3e7f55e7be"],
  ["Record tally","0xf9af0a232c3b1f6ad4f6762ef9ce414bea462c487357e0c4881fd6a8aa47778d"],
  ["Reveal case","0x3ae6d46354f0c56b4a993af9ce4051e956161e35aa7a6d65d924a7e062f2279c"],
] as const;
const panels:Partial<Record<SceneId,Panel>>={duel:"duel",bribe:"bribe",vote:"vote",file:"file"};
function shots(id:SceneId,t:number):string[]{
  const {known}=useGame.getState();
  if(id==="sunset" && t<4)return ["CASE CLOSED",useGame.getState().checks?.filter(c=>c.state==="pass").length+" local checks passed."];
  if(id==="tally" && t>=8) return ["SIMULATED TALLY   /   21 BALLOTS",textAt("tally",t)[1]];
  if(cinematic(id))return textAt(id,t);
  if(id==="walk")return ["CASE 01   /   DUSTY HOLLOW","Find the missing ballots."];
  if(id==="mine")return t<6?["OLD RUBY MINE   /   DIG 01",t<3.4?"Search the mine.":"Checking square (2, 5)…"]:
    ["PRIVATE CLUE",HINTS[known.cells["2,5"]]+"  ·  Try a neighboring square."];
  if(id==="interview"){
    if(t>=11)return ["ACCUSATION",known.accused?.correct?"Pebble was the insider.":"The insider got away."];
    const i=Math.min(2,Math.floor(t/3.4));
    const clue=known.clues[i];
    return ["NIGHT 0"+(i+1)+"   /   WILLOW VALLEY",NPC_NAMES[i]+(!clue?"…":clue.nervous?" looks nervous.":" seems calm.")];
  }
  return [];
}

function Proof({full=false}:{full?:boolean}){
  return <div className="auto-proof">
    <b>SEPOLIA　 /　 SEPARATE ON-CHAIN CASE</b>
    <strong>Inspect the original transactions</strong>
    {receipts.map(([name,hash])=><a key={hash} target="_blank" rel="noreferrer" href={"https://eth-sepolia.blockscout.com/tx/"+hash}>
      {name}<code>{full?hash:hash.slice(0,12)+"…"+hash.slice(-10)}</code>
    </a>)}
  </div>;
}

function Frame({time}:{time:number}){
  const {id,local:t,length}=frameAt(time);
  const [kicker,line,sub]=shots(id,t);
  const title=!!sub || (id==="arrival" && t<6) || (id==="leak" && t>=17);
  const chosen=(id==="vote"&&t>2)||(id==="duel"&&t>1.7)||(id==="bribe"&&t>1.6)||(id==="file"&&t>1);
  return <div className="auto-frame" data-id={id} data-select={chosen} data-result={id==="file"&&t>=3}>
    <div className="pitch-image">
      {id==="leak" && t>=10.5 && t<17 && <div className="pitch-leak"><span>01　EVIDENCE　  /　  B4</span><span>02　INSIDER　　 /　  EXPOSED</span><span>03　BALLOT　　  /　  EXPOSED</span></div>}
      {line && <div className={title?"pitch-copy hero":"pitch-copy"} key={line}>
        <b>{kicker}</b><strong>{line}</strong>{sub && <i>{sub}</i>}
      </div>}
    </div>
    {panels[id] && <div className="play-hud" inert><GamePanels/></div>}
    {id==="receipt" && <Proof/>}
    {id!=="receipt" && <small className="auto-label">DMV　 /　 GAMEPLAY SIMULATION</small>}
    <div className="pitch-fade" style={{opacity:Math.min(1,Math.max(0,1-t*3,1-(length-t)*3))}}/>
  </div>;
}

let prepared: ReturnType<typeof prepareReplay> | undefined;
export default function Automatic(){
  const [phase,change]=useState<"warm"|"ready"|"running"|"done"|"error">("warm");
  const [id,show]=useState<SceneId>("leak");
  const [time,display]=useState(0);
  const [countdown,count]=useState(5);
  const seek=useRef<Awaited<ReturnType<typeof prepareReplay>>|null>(null);
  const [canvas,loaded]=useState(false);
  useEffect(()=>{
    if(!canvas)return;
    let stopped=false;
    preloadSfx();
    (async()=>{
      seek.current=await (prepared??=prepareReplay());
      // Compile each scene before the recording clock starts.
      for(const [,scene] of [...edits].reverse()){
        if(stopped)return;
        show(scene);
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      }
      if(!stopped)change("ready");
    })().catch(()=>{if(!stopped)change("error")});
    return ()=>{stopped=true};
  },[canvas]);

  useEffect(()=>{
    if(phase!=="ready")return;
    const until=performance.now()+5000;
    const timer=setInterval(()=>{
      const left=until-performance.now();
      count(Math.max(0,Math.ceil(left/1000)));
      if(left<=0)change("running");
    },80);
    return ()=>clearInterval(timer);
  },[phase]);

  useEffect(()=>{
    if(phase!=="running")return;
    const start=performance.now();
    const finish=window.setTimeout(()=>change("done"),duration*1000);
    let previous=-1,active:SceneId|undefined,raf=0;
    usePitch.setState({paused:false});
    const tick=()=>{
      const seconds=(performance.now()-start)/1000;
      if(seconds>=duration){change("done");return;}
      const {id:scene,local}=frameAt(seconds);
      clock.time=local;
      if(active!==scene){
        active=scene;
        show(scene);
        useGame.setState({panel:panels[scene]??null});
        setMusic(scene==="standoff"||scene==="duel"||scene==="offer"?"music-duel":scene==="mine"||scene==="earth"?null:"music-theme");
        setAmbience(scene==="mine"||scene==="earth"?"amb-cave":scene==="interview"||scene==="offer"?"amb-crickets":"amb-wind");
      }
      if(Math.floor(seconds*30)!==Math.floor(previous*30)){
        seek.current!(seconds);
        display(seconds);
        const digging=scene==="mine"&&local>=3.4&&local<6;
        if(digging!==!!useWorld.getState().digging) useWorld.setState({digging:digging?"2,5":null,dugCells:digging?{"2,5":true}:{}});
      }
      if(cinematic(scene))for(const [at,name] of cues[scene]??[]){
        if(previous<seconds-local+at && local>=at)sfx(name);
      }
      for(const at of [62,62.85,63.7,89,109,124,141,160]) if(previous<at && seconds>=at)sfx(at<64?"dig":"stamp");
      previous=seconds;
      raf=requestAnimationFrame(tick);
    };
    tick();
    return ()=>{clearTimeout(finish);cancelAnimationFrame(raf);usePitch.setState({paused:true});setMusic(null);setAmbience(null)};
  },[phase]);

  return <div className="world auto-movie" data-phase={phase}>
    <Canvas onCreated={()=>loaded(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}>
      {cinematic(id)?<Set clip={id}/>:<Gameplay id={id}/>}
    </Canvas>
    {phase==="running"?<Frame time={time}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 PITCH V2　 /　 03:00</b>
      {phase==="done"?<><Proof full/><button onClick={()=>location.reload()}>Replay film</button></>:
        <><strong>{phase==="warm"?"Preparing Shadow Isle…":phase==="error"?"Could not prepare the case":"Rolling in "+countdown}</strong>
        <p>Automatic gameplay simulation · No wallet or live transactions</p>
        {phase==="ready"&&<button onClick={()=>{sfx("stamp");change("running")}}>Play now with sound</button>}</>}
    </div>}
  </div>;
}
