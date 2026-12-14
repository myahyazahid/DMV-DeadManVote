import { Canvas } from "@react-three/fiber";
import { useEffect,useState,useRef } from "react";
import { NeutralToneMapping } from "three";
import { useWorld } from "../../world/store";
import { Portrait } from "../../world/portrait";
import { useGame,type Panel } from "../../game/store";
import { HINTS,NPC_NAMES } from "../../game/types";
import { GamePanels } from "../../game/Panels";
import { preloadSfx,setMusic,setAmbience,sfx,tone,type Sfx } from "../../audio/sound";
import { prepareReplay } from "../replay";
import { Set } from "../Set";
import { Gameplay } from "../Gameplay";
import { clock,usePitch } from "../timeline";
import { Scenes } from "../v3/Scenes";
import { Machines } from "../v4/Machines";
import { Mystery } from "../v5/Mystery";
import { Investigation } from "./Investigation";
import { FollowUp } from "./FollowUp";
import { Crossing,Lens,filmTime } from "./Transitions";
import "../v5/mystery.css";
import "./case.css";
import { story,frame,replayTime,runtime,type Shot } from "./story";
import "../pitch.css";
import "../automatic.css";
import "../v3/film.css";

const transactions=[
  ["Cast ballot","0xdab80b6e51f6eae544e41190beb36bae89ae03e2890a963fcfc8db3e7f55e7be"],
  ["Record count","0xf9af0a232c3b1f6ad4f6762ef9ce414bea462c487357e0c4881fd6a8aa47778d"],
  ["Reveal case","0x3ae6d46354f0c56b4a993af9ce4051e956161e35aa7a6d65d924a7e062f2279c"],
];
const panel:Partial<Record<Shot,Panel>>={bribe:"bribe",vote:"vote"};
const sounds:[number,Sfx][]=[
  [.45,"knock"],[.86,"knock"],[1.53,"door"],[7.56,"page"],[10,"stamp"],[12,"page"],
  [22,"page"],[23.4,"page"],[24.72,"page"],[26.1,"page"],[29,"page"],[34,"stamp"],[38,"crate"],
  [40,"page"],[44,"gull"],[49,"page"],[57,"key"],[64,"stamp"],[77,"key"],[81,"tick"],
  [85,"page"],[91,"stamp"],[98,"dig"],[98.85,"dig"],[99.7,"dig"],[103,"key"],[109,"dig"],[109.9,"dig"],
  [111,"page"],[115,"cheer"],[119.5,"coins"],[121.5,"coins"],[123,"page"],[131.7,"stamp"],
  [138,"coins"],[142,"coins"],[147,"coins"],[152,"page"],[155.6,"key"],[157,"page"],[160,"key"],
  [166,"stamp"],[167,"cheer"],[169,"key"],[172,"gull"]
];
function Stage({id}:{id:Shot}){
  switch(id){
    case "visitor":case "report":case "photo":case "archive":case "manifest":case "fear":case "book":case "window":
      return <Investigation id={id}/>;
    case "find":return <FollowUp/>;
    case "mine":case "bribe":case "vote":case "interview":return <Gameplay id={id}/>;
    case "widow":case "title":case "return":case "end":case "stamp":case "fund":
    case "stand":case "support":case "demand":return <Mystery id={id}/>;
    case "offer":case "coins":case "earth":return <Set clip={id}/>;
    case "wire":case "before":case "after":case "ada":case "booth":
    case "count":case "verify":return <Machines id={id}/>;
    case "test":return <Machines id="compute"/>;
    case "board":return <Scenes id="chain"/>;
    case "map":return <Mystery id="stamp"/>;
    default:return <Scenes id={id}/>;
  }
}
function Records(){
  return <div className="cut3-records"><b>SEPOLIA　 /　 SEPARATE ON-CHAIN CASE</b><strong>Follow the public record</strong>
    {transactions.map(([name,hash])=><a key={hash} href={"https://eth-sepolia.blockscout.com/tx/"+hash} target="_blank" rel="noreferrer">
      {name}<code>{hash.slice(0,12)}…{hash.slice(-10)}</code></a>)}</div>;
}
function Insert({id,t}:{id:Shot;t:number}){
  if(id==="verify")return <div className="v6-record">Separate Sepolia case · {transactions[0][1].slice(0,12)}…</div>;
  if(id==="mine"&&t<6.45)return <div className={"v6-coordinate"+(t>3.3?" private":"")}>
    <b>{t>3.3?"ZAMA FHE":"PLAINTEXT EXAMPLE"}</b>
    <span>{t>3.3?"X  ▧▧▧   Y  ▧▧▧":"X  2   Y  4"}</span>
    <small>{t>3.3?"Coordinates sealed":"Anyone can look it up"}</small>
  </div>;
  if(id==="map")return <div className="cut3-map"><strong>Old Ruby Mine</strong><svg viewBox="0 0 600 220">
    <path fill="none" stroke="#9e341b" strokeWidth="5" strokeDasharray="10 6" d="M95 172 Q130 10 300 117 T507 42"/>
    <circle cx="95" cy="172" r="8"/><path stroke="#962416" strokeWidth="9" d="M488 25l38 36m0-36l-38 36"/>
    <text x="25" y="210">Dusty Hollow</text><text x="322" y="37">Encrypted site</text>
  </svg></div>;
  if(id==="board")return <div className="cut3-board">
    <b>CAMPAIGN FUND　 /　 FOUR SUSPECTS</b>
    <div>{(["rusty","ruby","pebble","tibbs"] as const).map((who,i)=>
      <section key={who} style={{animationDelay:(.22*i)+"s",rotate:(i%2?4:-4)+"deg"}}>
        <Portrait who={who} size={120}/>{NPC_NAMES[i]}</section>)}</div>
    <strong>Who took the money?</strong>
  </div>;
  return null;
}

function Titles({seconds}:{seconds:number}){
  const {id,t,kicker,line,length,act}=frame(seconds);
  const {known}=useGame.getState();
  const hero=id==="title"||id==="end";
  const chosen=(id==="vote"&&t>1.8)||(id==="bribe"&&t>1.4);
  let copy:string=line;
  if(id==="visitor"&&t>3.45)copy="Granny Maize has a case for you.";
  if(id==="archive"&&t>2.7)copy="Seven wins for Fatwell in twenty-eight years.";
  if(id==="manifest"&&t>2.8)copy="Jack. The governor’s own assistant.";
  if(id==="before"&&t>3.17)copy="He could see who voted against him.";
  if(id==="stamp"&&t>3.24)copy="Look at the stamp.";
  if(id==="mine"&&t>3.3)copy="Keep the coordinates secret. Let players dig.";
  if(id==="earth"&&t>1.3)copy=HINTS[known.cells["2,5"]]+"  ·  One square away.";
  if(id==="find"&&t>2.5)copy="Found!";
  if(id==="interview"){
    const last=known.clues.at(-1);
    if(last)copy=NPC_NAMES[last.npc]+(last.nervous?" looks nervous.":" seems calm.");
  }
  if(id==="window"&&known.accused?.correct&&t<1.8)copy=NPC_NAMES[known.accused.npc]+" was the insider!";
  if(id==="offer"&&t>2.55)copy="“Then show me your receipt.”";
  if(id==="count"&&t>2.93)copy="Granny Maize wins!";
  if(id==="return"&&t>1.82)copy="“And this time, you didn’t have to vote.”";
  return <div className="auto-frame" data-act={act} data-id={id} data-select={chosen} >
    <div className="pitch-image">
      <Insert id={id} t={t}/>
      <Crossing id={id}/>
      {!panel[id] && (id!=="visitor"||t>3.45) && <div className={"pitch-copy"+(hero?" hero":"")} key={id}>
        <b>{kicker}</b><strong>{copy}</strong>{id==="end"&&<i>Count every vote. Read none of them.</i>}
      </div>}
    </div>
    {panel[id]&&<div className="play-hud" inert><GamePanels/></div>}
    <small className="auto-label">DMV　 /　 {seconds>=171.8||seconds<55?"SHADOW ISLE":seconds<85?"TECHNOLOGY ILLUSTRATION":"GAMEPLAY SIMULATION"}</small>
    <div className="pitch-fade" style={{opacity:Math.max(0,id==="visitor"?1-t*2:0,id==="end"?1-(length-t)*1.9:0)}}/>
  </div>;
}
type Run=Awaited<ReturnType<typeof prepareReplay>>;
let prepared:Promise<Run>|undefined;
function project(id:Shot,t:number){
  switch(id){
    case "widow":return t+1.85;
    case "interview":return t*1.7;
    case "offer":return 3.45+t*1.24;
    case "order":return t*1.47;
    case "earth":return t*1.96;
    case "count":return t;
    case "verify":return t*1.82;
    case "wire":return t*.75;
    case "ada":return t*7/6;
    case "test":return t*1.36;
    case "map":return 4;
    case "fund":return t*1.66;
    case "demand":return t*1.55;
    case "booth":return t*2.23;
    case "return":return t*7/5.8;
    case "end":return t*1.25;
    default:return t;
  }
}
function run(seek:Run,show:(s:Shot)=>void,display:(t:number)=>void,done:()=>void){
  const origin=performance.now();
  let last=-1,active:Shot|undefined,raf=0;
  const finish=window.setTimeout(done,runtime*1000);
  usePitch.setState({paused:false});
  function tick(){
    const seconds=(performance.now()-origin)/1000;
    if(seconds>=runtime){done();return}
    const {id,t}=frame(seconds);
    filmTime.seconds=seconds;
    clock.time=project(id,t);
    if(id!==active){
      active=id;
      show(id);
      useGame.setState({panel:panel[id]??null});
      setMusic(seconds<15?null:seconds>=166||id==="stand"?"music-town":seconds<44||id==="order"||id==="offer"?"music-duel":"music-theme");
      setAmbience(id==="mine"||id==="earth"||id==="find"?"amb-cave":seconds<44||seconds>=119&&seconds<150?"amb-crickets":"amb-wind");
    }
    if(Math.floor(seconds*30)!==Math.floor(last*30)){
      seek(replayTime(seconds));
      const dig=id==="mine"&&t>=3.4&&t<6?"2,5":id==="find"&&t>.64&&t<2.5?"2,4":null;
      if(dig!==useWorld.getState().digging)useWorld.setState({digging:dig,dugCells:dig?{[dig]:true}:{}});
      display(seconds);
    }
    for(const [at,name] of sounds) if(last<at&&at<=seconds)sfx(name);
    if(id==="count"&&Math.floor(last)!==Math.floor(seconds))tone(220+44*Math.floor(t),0,.45,.04,"sine");
    for(const at of [15,171.9])if(last<at&&at<=seconds){
      tone(392,0,1.8,.045,"sine");tone(784,.025,1.2,.019,"sine");
    }
    last=seconds;
    raf=requestAnimationFrame(tick);
  }
  tick();
  return ()=>{clearTimeout(finish);cancelAnimationFrame(raf);usePitch.setState({paused:true});setMusic(null);setAmbience(null)};
}

export default function Film(){
  const [phase,set]=useState<"warm"|"ready"|"running"|"done"|"error">("warm");
  const [mounted,mount]=useState(false);
  const [seconds,display]=useState(0);
  const [countdown,count]=useState(5);
  const [id,show]=useState<Shot>("visitor");
  const still=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!mounted)return;
    let stopped=false;
    preloadSfx();
    (async()=>{
      await (prepared??=prepareReplay());
      for(const [,shot] of [...story].reverse()){
        if(stopped)return;
        show(shot);
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      }
      if(!stopped)set("ready");
    })().catch(e=>{console.error(e);if(!stopped)set("error")});
    return ()=>{stopped=true};
  },[mounted]);
  useEffect(()=>{
    if(phase==="ready"){
      const until=performance.now()+5000;
      const timer=setInterval(()=>{
        const left=until-performance.now();
        count(Math.max(0,Math.ceil(left/1000)));
        if(left<=0)set("running");
      },50);
      return ()=>clearInterval(timer);
    }
    if(phase!=="running")return;
    let stop:(()=>void)|undefined,alive=true;
    prepared!.then(seek=>{if(alive)stop=run(seek,show,display,()=>set("done"))});
    return ()=>{alive=false;stop?.()};
  },[phase]);
  return <div className="world auto-movie cut3 cut5 cut6" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}>
      <Stage id={id}/>
      <Lens id={id} still={still}/>
    </Canvas>
    <canvas ref={still} className="v6-still"/>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Titles seconds={seconds}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 FILM 06　 /　 03:00</b>
      {phase==="done"?<><Records/><button onClick={()=>location.reload()}>Replay film</button></>:
        <><strong>{phase==="warm"?"Preparing Shadow Isle…":phase==="error"?"Case unavailable":"Rolling in "+countdown}</strong>
        <p>Automatic gameplay simulation · No wallet or live transactions</p>
        {phase==="ready"&&<button onClick={()=>{sfx("stamp");set("running")}}>Play now with sound</button>}</>}
    </div>}
  </div>;
}
