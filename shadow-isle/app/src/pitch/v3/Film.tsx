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
import { Scenes } from "./Scenes";
import { story,frame,replayTime,runtime,type Shot } from "./story";
import "../pitch.css";
import "../automatic.css";
import "./film.css";

const transactions=[
  ["Cast ballot","0xdab80b6e51f6eae544e41190beb36bae89ae03e2890a963fcfc8db3e7f55e7be"],
  ["Record count","0xf9af0a232c3b1f6ad4f6762ef9ce414bea462c487357e0c4881fd6a8aa47778d"],
  ["Reveal case","0x3ae6d46354f0c56b4a993af9ce4051e956161e35aa7a6d65d924a7e062f2279c"],
];
const panel:Partial<Record<Shot,Panel>>={duel:"duel",bribe:"bribe",vote:"vote",file:"file"};
const sounds:[number,Sfx][]=[[1,"gull"],[10,"tick"],[12,"crate"],[14,"page"],[18,"stamp"],[26,"page"],[32,"key"],[38,"stamp"],[55,"key"],[65,"stamp"],[72,"page"],[76,"page"],[83,"dig"],[83.85,"dig"],[84.7,"dig"],[95,"stamp"],[105,"tick"],[114,"stamp"],[119,"coins"],[124,"coins"],[129,"coins"],[145,"page"],[148,"key"],[158,"stamp"],[163,"page"],[170,"cheer"],[173,"fireworks"]];
function Stage({id}:{id:Shot}){
  switch(id){
    case "mine":case "duel":case "bribe":case "vote":case "file":case "interview": return <Gameplay id={id}/>;
    case "standoff":case "offer":case "coins":case "voters":case "earth":case "tally":return <Set clip={id}/>;
    case "result":return <Set clip="tally"/>;
    case "board":case "map":case "receipt":case "question":return <Scenes id="chain"/>;
    default:return <Scenes id={id}/>;
  }
}
function Records(){
  return <div className="cut3-records"><b>SEPOLIA　 /　 SEPARATE ON-CHAIN CASE</b><strong>Follow the public record</strong>
    {transactions.map(([name,hash])=><a key={hash} href={"https://eth-sepolia.blockscout.com/tx/"+hash} target="_blank" rel="noreferrer">
      {name}<code>{hash.slice(0,12)}…{hash.slice(-10)}</code></a>)}</div>;
}
function Insert({id,t}:{id:Shot;t:number}){
  if(id==="receipt")return <Records/>;
  if(id==="map")return <div className="cut3-map"><strong>Shadow Isle</strong><svg viewBox="0 0 600 220">
    <path fill="none" stroke="#9e341b" strokeWidth="5" strokeDasharray="10 6" d="M95 172 Q130 10 300 117 T507 42"/>
    <circle cx="95" cy="172" r="8"/><path stroke="#962416" strokeWidth="9" d="M488 25l38 36m0-36l-38 36"/>
    <text x="25" y="210">Dusty Hollow</text><text x="322" y="37">Old Ruby Mine</text>
  </svg></div>;
  if(id==="board")return <div className="cut3-board">
    <b>CAMPAIGN FUND　 /　 FOUR SUSPECTS</b>
    <div>{(["rusty","ruby","pebble","tibbs"] as const).map((who,i)=>
      <section key={who} style={{animationDelay:(.22*i)+"s",rotate:(i%2?4:-4)+"deg"}}>
        <Portrait who={who} size={120}/>{NPC_NAMES[i]}</section>)}</div>
    <strong>Who took the money?</strong>
  </div>;
  if(id==="spy"||id==="sealed"||id==="grave")return <section className="cut3-paper">
    <b>{id==="grave"?"OFFICIAL VOTER ROLL":id==="spy"?"PUBLIC LEDGER   /   EXAMPLE":"ENCRYPTED LEDGER"}</b>
    <strong>{id==="grave"?"Eli Cole": "William"}</strong>
    <em>{id==="grave"?"VOTED":id==="sealed"?"ENC ( ? )":"VOTE   /   MAIZE"}</em>
    {id==="spy"&&t>3&&<small>Evidence location　 B4</small>}
    {id==="sealed"&&<small>Individual ballot sealed</small>}
  </section>;
  if(id==="example"||id==="lock"||id==="sum"||id==="open"||id==="chain"){
    const labels=id==="example"?["Maize · 1","Fatwell · 0","Maize · 1"]:id==="chain"?["Copy 01","Copy 02","Copy 03"]:["Enc(1)","Enc(0)","Enc(1)"];
    if(id==="sum"||id==="open")return <div className="cut3-math">
      <b>{id==="sum"?"Enc(1) + Enc(0) + Enc(1)":"Decrypt the total"}</b>
      {(t>2||id==="open")&&<strong>{id==="sum"?"= Enc(2)":"2 of 3 votes for Maize"}</strong>}
    </div>;
    return <div className="cut3-labels">{labels.map((v,i)=><span key={i}>{v}</span>)}</div>;
  }
  if(id==="tally")return <div className="cut3-math"><b>Enc(v₁) + Enc(v₂) + … + Enc(v₂₁)</b></div>;
  if(id==="result"){
    const cs=useGame.getState().cs;
    return <div className="cut3-score"><strong>Maize　{cs?.maizeVotes}</strong><strong>Fatwell　{cs?.fatwellVotes}</strong></div>;
  }
  return null;
}

function Titles({seconds}:{seconds:number}){
  const {id,t,kicker,line,length}=frame(seconds);
  const {known,checks}=useGame.getState();
  const hero=id==="title"||id==="end"||id==="question";
  const chosen=(id==="vote"&&t>1.8)||(id==="duel"&&t>1)||(id==="bribe"&&t>1.4)||(id==="file"&&t>.4);
  let copy:string=line;
  if(id==="earth"&&t>4)copy=HINTS[known.cells["2,5"]]+"  ·  One square away.";
  if(id==="earth"&&t>6.1)copy="Next dig: a box with a ledger inside.";
  if(id==="interview"){
    const last=known.clues.at(-1);
    copy=known.accused?"Pebble was the insider.":last?NPC_NAMES[last.npc]+(last.nervous?" looks nervous.":" seems calm."):"Question the suspects.";
  }
  return <div className="auto-frame" data-id={id} data-select={chosen} data-result={id==="file"&&!!checks}>
    <div className="pitch-image">
      <Insert id={id} t={t}/>
      {!panel[id] && id!=="receipt" && <div className={"pitch-copy"+(hero?" hero":"")} key={id}>
        <b>{kicker}</b><strong>{copy}</strong>{id==="end"&&<i>Count every vote. Read none of them.</i>}
      </div>}
    </div>
    {panel[id]&&<div className="play-hud" inert><GamePanels/></div>}
    <small className="auto-label">DMV　 /　 {seconds<70?"SHADOW ISLE":id==="receipt"?"SEPOLIA":"GAMEPLAY SIMULATION"}</small>
    <div className="pitch-fade" style={{opacity:Math.max(0,1-t*5,1-(length-t)*5)}}/>
  </div>;
}
type Run=Awaited<ReturnType<typeof prepareReplay>>;
let prepared:Promise<Run>|undefined;
function project(id:Shot,t:number){
  switch(id){
    case "interview": return t*2.12;
    case "standoff":return t*1.59;
    case "offer":return 3.5+t*1.24;
    case "voters":return t*1.39;
    case "earth":return t*1.48;
    case "tally":return t*1.52;
    case "result":return 9+t;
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
      setMusic(seconds<10||seconds>=170?"music-town":seconds<48||id==="offer"||id==="standoff"?"music-duel":"music-theme");
      setAmbience(id==="mine"||id==="earth"?"amb-cave":seconds>=10&&seconds<25?"amb-crickets":"amb-wind");
    }
    if(Math.floor(seconds*30)!==Math.floor(last*30)){
      seek(replayTime(seconds));
      const dig=id==="mine"&&t>=3.4&&t<6;
      if(dig!==!!useWorld.getState().digging)useWorld.setState({digging:dig?"2,5":null,dugCells:dig?{"2,5":true}:{}});
      display(seconds);
    }
    for(const [at,name] of sounds) if(last<at&&at<=seconds)sfx(name);
    if((id==="sum"||id==="tally")&&Math.floor(last)!==Math.floor(seconds))tone(220+44*Math.floor(t),0,.45,.04,"sine");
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
  const [id,show]=useState<Shot>("dawn");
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
  return <div className="world auto-movie cut3" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}>
      <Stage id={id}/>
    </Canvas>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Titles seconds={seconds}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 FILM 03　 /　 03:00</b>
      {phase==="done"?<><Records/><button onClick={()=>location.reload()}>Replay film</button></>:
        <><strong>{phase==="warm"?"Preparing Shadow Isle…":phase==="error"?"Case unavailable":"Rolling in "+countdown}</strong>
        <p>Automatic gameplay simulation · No wallet or live transactions</p>
        {phase==="ready"&&<button onClick={()=>{sfx("stamp");set("running")}}>Play now with sound</button>}</>}
    </div>}
  </div>;
}
