import {Canvas} from "@react-three/fiber";
import {useCallback,useEffect,useState} from "react";
import {NeutralToneMapping} from "three";
import {Howler} from "howler";
import {preloadSfx,setMusic,setAmbience,sfx,toggleSound,useSound,type Sfx} from "../../audio/sound";
import {preferences} from "../../menu/preferences";
import {Portrait} from "../../world/portrait";
import {usePitch} from "../timeline";
import {duration,story,prepare,frame,times,type Shot} from "./story";
import {Stage,syncFilm} from "./Island";
import {Receipts} from "../v7/Overlay";
import {Overlay} from "./Overlay";
import "../automatic.css";
import "../v7/product.css";
import "../v8/island.css";
import "./tour.css";

const cues:[number,Sfx][]=[
  [1,"gull"],[12,"page"],[12.6,"stamp"],[19,"page"],[35,"tick"],[43,"key"],[54,"crate"],[58,"page"],
  ...times.slice(1,7).map(t=>[t-.56,"dig"] as [number,Sfx]),[times[5],"crate"],[81,"key"],
  [95,"coins"],[103,"page"],[106.66,"tick"],[110.33,"tick"],[116,"stamp"],[117,"cheer"],
  [126,"coins"],[134,"coins"],[144,"click"],[146,"key"],[153,"cheer"],[157,"page"],
  [164,"key"],[169,"page"],[172,"gull"]
];
type Phase="warm"|"ready"|"running"|"done"|"error";
function FilmSound({phase}:{phase:Phase}){
  const [status,update]=useState("Enable sound");
  const [enabled,confirm]=useState(false);
  const enable=useCallback(async()=>{
      try{
        if(!useSound.getState().on)toggleSound();
        const {master,music,effects}=preferences.getState();
        if(!master||(!music&&!effects)){
          update("Volume is zero in game settings");
          return;
        }
        // Resume inside the user gesture. sfx() alone skips suspended contexts.
        const audio=Howler.ctx;
        if(!audio)throw Error("No audio context");
        update("Enabling sound…");
        await audio.resume();
        if(Howler.ctx!==audio)await Howler.ctx.resume();
        if(Howler.ctx.state!=="running")throw Error("Playback blocked");
        sfx("click");
        update("✓ Sound enabled");
        confirm(true);
      }catch{
        update("Retry sound");
      }
  },[]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.code==="KeyM"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)void enable();
    };
    document.addEventListener("keydown",key);
    return ()=>document.removeEventListener("keydown",key);
  },[enable]);
  return <button type="button" className="film-sound9" onClick={enable} aria-live="polite"
    hidden={enabled&&phase==="running"}>{status}{!enabled&&"  ·  M"}</button>;
}
export default function Film(){
  const [phase,set]=useState<Phase>("warm");
  const [mounted,mount]=useState(false);
  const [id,show]=useState<Shot>("pier");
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
        setMusic(now>=12&&now<43||now>=92&&now<120?"music-duel":now<54||now>=172?"music-town":"music-theme");
        setAmbience(now>=62&&now<90?"amb-cave":now>=92&&now<136?"amb-crickets":"amb-wind");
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
  return <div className="world auto-movie product7 island9" data-phase={phase}>
    <Canvas onCreated={()=>mount(true)} frameloop={phase==="done"?"never":"always"} dpr={1}
      camera={{near:.1,far:320,fov:45}} gl={{toneMapping:NeutralToneMapping}}><Stage id={id} at={story.find(r=>r[1]===id)![0]}/></Canvas>
    {phase==="warm"&&<div hidden>{(["rusty","ruby","pebble","tibbs","jack","maize","fatwell"] as const).map(who=><Portrait key={who} who={who}/>)}</div>}
    {phase==="running"?<Overlay s={s}/>:<div className="auto-slate">
      <b>DEAD MEN VOTE　 /　 PRODUCT DEMO 09　 /　 03:00</b>
      {phase==="done"?<>
        <Receipts/><div><a href={location.pathname}>Open game</a>　<button onClick={()=>location.reload()}>Replay film</button></div>
      </>:<>
        <strong>{phase==="warm"?"Preparing case № 02…":phase==="error"?"Archive unavailable":"Rolling in "+count}</strong>
        <p>Recorded Sepolia transactions · Reconstructed gameplay · No wallet requests</p>
      </>}
    </div>}
    {phase!=="done"&&phase!=="error"&&<FilmSound phase={phase}/>}
  </div>
}
