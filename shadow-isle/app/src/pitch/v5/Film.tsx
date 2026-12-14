import { Canvas } from "@react-three/fiber";
import { useEffect,useState } from "react";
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
import { Mystery } from "./Mystery";
import "./mystery.css";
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
  [.7,"page"],[2.1,"stamp"],[15,"tick"],[21,"crate"],[23,"page"],[26,"gull"],[30,"stamp"],
  [36,"page"],[42,"key"],[47,"stamp"],[55,"key"],[58,"stamp"],[62,"page"],
  [69,"dig"],[69.85,"dig"],[70.7,"dig"],[79,"stamp"],[84,"coins"],[85.4,"coins"],[87.5,"coins"],
  [90,"page"],[102,"stamp"],[108,"coins"],[113,"coins"],[121,"coins"],
  [136,"page"],[141,"key"],[146,"page"],[150,"tick"],[158,"stamp"],[160,"cheer"],
  [165,"key"],[170,"gull"]
];
function Stage({id}:{id:Shot}){
  switch(id){
    case "mine":case "bribe":case "vote":case "interview": return <Gameplay id={id}/>;
    case "roll":case "widow":case "title":case "return":case "end":case "stamp":case "fund":
    case "stand":case "brief":case "support":case "accused":case "demand":return <Mystery id={id}/>;
    case "offer":case "coins":case "voters":case "earth":return <Set clip={id}/>;
    case "wire":case "before":case "after":case "ada":case "booth":
    case "count":case "verify":return <Machines id={id}/>;
    case "board":case "map":case "receipt":return <Scenes id="chain"/>;
    default:return <Scenes id={id}/>;
  }
}
function Records(){
  return <div className="cut3-records"><b>SEPOLIA　 /　 SEPARATE ON-CHAIN CASE</b><strong>Follow the public record</strong>
    {transactions.map(([name,hash])=><a key={hash} href={"https://eth-sepolia.blockscout.com/tx/"+hash} target="_blank" rel="noreferrer">
      {name}<code>{hash.slice(0,12)}…{hash.slice(-10)}</code></a>)}</div>;
}
function Insert({id}:{id:Shot}){
  if(id==="receipt")return <Records/>;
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
  if(id==="roll")return <section className="cut3-paper">
    <b>OFFICIAL VOTER ROLL</b><strong>Eli Cole</strong><em>VOTED</em><small>Election office · No. 07</small>
  </section>;
  return null;
}

function Titles({seconds}:{seconds:number}){
  const {id,t,kicker,line,length,act}=frame(seconds);
  const {known}=useGame.getState();
  const hero=id==="title"||id==="end";
  const chosen=(id==="vote"&&t>1.8)||(id==="bribe"&&t>1.4);
  let copy:string=line;
  if(id==="ada"&&t>3.3)copy="Zama lets the game compute on encrypted data.";
  if(id==="booth"&&t>3.9)copy="The receipt leaves out your choice.";
  if(id==="count"&&t<4.1)copy="The contract adds the votes under encryption.";
  if(id==="count"&&t>=5)copy="Granny Maize wins!";
  if(id==="mine"&&t>3.3)copy="The location stays encrypted. You get a clue.";
  if(id==="earth"&&t>1)copy=HINTS[known.cells["2,5"]]+"  ·  One square away.";
  if(id==="earth"&&t>4.3)copy="One more dig. A ledger!";
  if(id==="fund"&&t>4.2)copy="The fund is short again.";
  if(id==="offer"&&t>3.5)copy="“Then bring me the receipt.”";
  if(id==="return"&&t>2.3)copy="“And this time, you didn’t have to vote.”";
  if(id==="interview"){
    const last=known.clues.at(-1);
    if(last)copy=NPC_NAMES[last.npc]+(last.nervous?" looks nervous.":" seems calm.");
  }
  if(id==="accused"&&known.accused?.correct)copy=NPC_NAMES[known.accused.npc]+" was the insider. More evidence for Maize.";
  const continuous=["widow","title","return","end"].includes(id);
  return <div className="auto-frame" data-act={act} data-id={id} data-select={chosen} >
    <div className="pitch-image">
      <Insert id={id}/>
      {!panel[id] && id!=="receipt" && <div className={"pitch-copy"+(hero?" hero":"")} key={id}>
        <b>{kicker}</b><strong>{copy}</strong>{id==="end"&&<i>Count every vote. Read none of them.</i>}
      </div>}
    </div>
    {panel[id]&&<div className="play-hud" inert><GamePanels/></div>}
    <small className="auto-label">DMV　 /　 {id==="receipt"?"SEPOLIA":seconds>=170||seconds<35?"SHADOW ISLE":seconds<58?"TECHNOLOGY ILLUSTRATION":"GAMEPLAY SIMULATION"}</small>
    <div className="pitch-fade" style={{opacity:Math.max(0,continuous&&id!=="return"?0:1-t*6,["roll","widow","return"].includes(id)?0:1-(length-t)*(id==="end"?1.6:6))}}/>
  </div>;
}
type Run=Awaited<ReturnType<typeof prepareReplay>>;
let prepared:Promise<Run>|undefined;
function project(id:Shot,t:number){
  switch(id){
    case "interview":return t*1.36;
    case "offer":return 2.6+t*1.01;
    case "voters":return t*1.39;
    case "earth":return t*1.96;
    case "count":return t*2/3;
    case "verify":return t*1.2;
    case "ada":return t*7/6;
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
    clock.time=project(id,t);
    if(id!==active){
      active=id;
      show(id);
      useGame.setState({panel:panel[id]??null});
      setMusic(seconds<12?null:seconds>=158||id==="stand"?"music-town":seconds<26||id==="order"||id==="offer"?"music-duel":"music-theme");
      setAmbience(id==="mine"||id==="earth"?"amb-cave":seconds<26||seconds>=83&&seconds<128?"amb-crickets":"amb-wind");
    }
    if(Math.floor(seconds*30)!==Math.floor(last*30)){
      seek(replayTime(seconds));
      const dig=id==="mine"&&t>=3.4&&t<6;
      if(dig!==!!useWorld.getState().digging)useWorld.setState({digging:dig?"2,5":null,dugCells:dig?{"2,5":true}:{}});
      display(seconds);
    }
    for(const [at,name] of sounds) if(last<at&&at<=seconds)sfx(name);
    if(id==="count"&&Math.floor(last)!==Math.floor(seconds))tone(220+44*Math.floor(t),0,.45,.04,"sine");
    for(const at of [.3,5.95,170.25])if(last<at&&at<=seconds){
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
  const [id,show]=useState<Shot>("roll");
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
  return <div className="world auto-movie cut3 cut5" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}>
      <Stage id={id}/>
    </Canvas>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Titles seconds={seconds}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 FILM 05　 /　 03:00</b>
      {phase==="done"?<><Records/><button onClick={()=>location.reload()}>Replay film</button></>:
        <><strong>{phase==="warm"?"Preparing Shadow Isle…":phase==="error"?"Case unavailable":"Rolling in "+countdown}</strong>
        <p>Automatic gameplay simulation · No wallet or live transactions</p>
        {phase==="ready"&&<button onClick={()=>{sfx("stamp");set("running")}}>Play now with sound</button>}</>}
    </div>}
  </div>;
}
