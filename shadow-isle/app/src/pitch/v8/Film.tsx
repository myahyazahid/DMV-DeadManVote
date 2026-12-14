import {Canvas} from "@react-three/fiber";
import {useEffect,useState} from "react";
import {NeutralToneMapping} from "three";
import {preloadSfx,setMusic,setAmbience,sfx,type Sfx} from "../../audio/sound";
import {Portrait} from "../../world/portrait";
import {usePitch} from "../timeline";
import {duration,story,prepare,frame,times,type Shot} from "./story";
import {Stage,syncFilm} from "./Island";
import {Receipts} from "../v7/Overlay";
import {Overlay} from "./Overlay";
import "../automatic.css";
import "../v7/product.css";
import "./island.css";

const cues:[number,Sfx][]=[
  [1,"gull"],[8,"page"],[9,"stamp"],[16,"tick"],[25.4,"key"],[41,"crate"],[46,"page"],
  ...times.slice(1,7).map(t=>[t-.56,"dig"] as [number,Sfx]),[69.4,"crate"],[75,"key"],
  [94,"coins"],[103,"page"],[106.66,"tick"],[110.33,"tick"],[116,"stamp"],[117,"cheer"],
  [126,"coins"],[134,"coins"],[144,"click"],[146,"key"],[153,"cheer"],[157,"page"],
  [164,"key"],[169,"page"],[172,"gull"]
];
type Phase="warm"|"ready"|"running"|"done"|"error";
export default function Film(){
  const [phase,set]=useState<Phase>("warm");
  const [mounted,mount]=useState(false);
  const [id,show]=useState<Shot>("island");
  const [s,display]=useState(0);
  const [count,countdown]=useState(5);
  useEffect(()=>{
    if(!mounted)return;
    let dead=false;
    preloadSfx();
    (async()=>{
      prepare();
      for(const [at,shot] of [...story].reverse()){
        if(dead)return;
        syncFilm(shot,at);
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
      const {id:shot}=frame(now);
      syncFilm(shot,now);
      if(shot!==last){
        last=shot;
        show(shot);
        setMusic(now>=8&&now<28||now>=90&&now<120?"music-duel":now<41||now>=172?"music-town":"music-theme");
        setAmbience(now>=51&&now<90?"amb-cave":now>=90&&now<136?"amb-crickets":"amb-wind");
      }
      seek(now);
      for(const [at,name] of cues)if(previous<at&&at<=now)sfx(name);
      if(Math.floor(now*30)!==Math.floor(previous*30))display(now);
      previous=now;
      raf=requestAnimationFrame(step);
    }
    step();
    return ()=>{clearTimeout(timer);cancelAnimationFrame(raf);setMusic(null);setAmbience(null);usePitch.setState({paused:true})};
  },[phase]);
  return <div className="world auto-movie product7 island8" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={[.8,1.3]}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}><Stage id={id} at={story.find(r=>r[1]===id)![0]}/></Canvas>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Overlay s={s}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 PRODUCT DEMO 08　 /　 03:00</b>
      {phase==="done"?<>
        <Receipts/><div><a href={location.pathname}>Open game</a>　<button onClick={()=>location.reload()}>Replay film</button></div>
      </>:<>
        <strong>{phase==="warm"?"Preparing case № 02…":phase==="error"?"Archive unavailable":"Rolling in "+count}</strong>
        <p>Recorded Sepolia transactions · Reconstructed gameplay · No wallet requests</p>
        {phase==="ready"&&<button onClick={()=>{sfx("click");}}>Enable sound</button>}
      </>}
    </div>}
  </div>
}
