import {Canvas} from "@react-three/fiber";
import {useEffect,useState} from "react";
import {NeutralToneMapping} from "three";
import {preloadSfx,setMusic,setAmbience,sfx,type Sfx} from "../../audio/sound";
import {Portrait} from "../../world/portrait";
import {usePitch} from "../timeline";
import {duration,story,prepare,frame,times,type Shot} from "./replay";
import {Play,sync} from "./Play";
import {Overlay,Receipts} from "./Overlay";
import "../automatic.css";
import "./product.css";

const cues:[number,Sfx][]=[
  [1,"tick"],[7,"stamp"],[14,"gull"],[26,"click"],[33,"stamp"],[37,"key"],
  ...times.slice(1,7).map(t=>[t-.64,"dig"] as [number,Sfx]),[65,"crate"],[72,"page"],
  [86,"coins"],[91,"tick"],[94.5,"tick"],[98,"tick"],[104,"stamp"],
  [112,"coins"],[118.6,"coins"],[133,"click"],[135,"key"],[143,"stamp"],[145,"cheer"],
  [149,"page"],[157,"key"],[164,"page"],[170,"fireworks"],[176,"gull"]
];
type Phase="warm"|"ready"|"running"|"done"|"error";
export default function Film(){
  const [phase,set]=useState<Phase>("warm");
  const [mounted,mount]=useState(false);
  const [id,show]=useState<Shot>("split");
  const [s,display]=useState(0);
  const [count,countdown]=useState(5);
  useEffect(()=>{
    if(!mounted)return;
    let dead=false;
    preloadSfx();
    (async()=>{
      prepare();
      for(const [,shot] of [...story].reverse()){
        if(dead)return;
        show(shot);
        await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
      }
      if(!dead)set("ready");
    })().catch(error=>{console.error(error);if(!dead)set("error")});
    return ()=>{dead=true};
  },[mounted]);
  useEffect(()=>{
    if(phase==="ready"){
      const until=performance.now()+5000;
      const timer=setInterval(()=>{
        const left=until-performance.now();
        countdown(Math.max(0,Math.ceil(left/1000)));
        if(left<=0)set("running");
      },50);
      return ()=>clearInterval(timer);
    }
    if(phase!=="running")return;
    const seek=prepare(),origin=performance.now();
    let previous=-1,raf=0,last:Shot|undefined;
    const timer=setTimeout(()=>set("done"),duration*1000);
    usePitch.setState({paused:false});
    function step(){
      const now=(performance.now()-origin)/1000;
      if(now>=duration){set("done");return}
      const {id:shot,t}=frame(now);
      sync(shot,t,now);
      if(shot!==last){
        last=shot;
        show(shot);
        setMusic(now<14||now>=85&&now<124?"music-duel":now<42||now>=170?"music-town":"music-theme");
        setAmbience(now>=42&&now<85?"amb-cave":now>=85&&now<124?"amb-crickets":"amb-wind");
      }
      seek(now,shot);
      for(const [at,name] of cues)if(previous<at&&at<=now)sfx(name);
      if(Math.floor(now*30)!==Math.floor(previous*30))display(now);
      previous=now;
      raf=requestAnimationFrame(step);
    }
    step();
    return ()=>{clearTimeout(timer);cancelAnimationFrame(raf);setMusic(null);setAmbience(null);usePitch.setState({paused:true})};
  },[phase]);
  return <div className="world auto-movie product7" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}><Play id={id}/></Canvas>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Overlay s={s}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 PRODUCT DEMO 07　 /　 03:00</b>
      {phase==="done"?<>
        <Receipts/><div><a href={location.pathname}>Play now</a>　<button onClick={()=>location.reload()}>Replay film</button></div>
      </>:<>
        <strong>{phase==="warm"?"Preparing case № 02…":phase==="error"?"Archive unavailable":"Rolling in "+count}</strong>
        <p>Recorded Sepolia transactions · Reconstructed gameplay · No wallet requests</p>
        {phase==="ready"&&<button onClick={()=>{sfx("click");set("running")}}>Play now with sound</button>}
      </>}
    </div>}
  </div>
}
