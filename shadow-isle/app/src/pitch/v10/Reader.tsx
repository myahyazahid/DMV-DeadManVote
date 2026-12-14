import {useEffect, useState} from "react";
import {duration, story} from "../v9/story";
import {script} from "./script";
import "./reader.css";

const lines: readonly string[] & {length: typeof story.length} = script;
const clock = (s:number) => new Date(s * 1000).toISOString().slice(14,19);

export default function Reader(){
  const [time, setTime] = useState(-5);
  const [running, setRunning] = useState(false);
  const done = time >= duration;
  const s = Math.max(0,time);
  const next = story.findIndex(([start]) => start > s);
  const index = (next < 0 ? story.length : next) - 1;
  const start = story[index][0];
  const end = story[index+1]?.[0] ?? duration;

  useEffect(()=>{
    if(!running)return;
    const origin = performance.now() - time*1000;
    const timer = window.setInterval(()=>{
      const now = (performance.now()-origin)/1000;
      setTime(Math.min(duration,now));
      if(now>=duration)setRunning(false);
    },32);
    return ()=>clearInterval(timer);
    // The clock starts from the playhead only when playback resumes.
  },[running]);

  function toggle(){
    if(done)setTime(-5);
    setRunning(v=>!v);
  }
  function jump(i:number){
    setRunning(false);
    setTime(story[Math.max(0,Math.min(i,story.length-1))][0]);
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
      if(e.code==="Space")toggle();
      else if(e.code==="ArrowLeft")jump(done?index:index-1);
      else if(e.code==="ArrowRight")jump(index+1);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[index,done]);

  return <div className="reader10">
    <div className="r10-top">
      <b>DEAD MEN VOTE　 /　 VO 10</b>
      <span>{clock(s)} / 03:00</span>
    </div>
    <div className="r10-center">
      <div className="r10-status">
        {done?"SELESAI":time<0 ? running ? "MULAI DALAM "+Math.ceil(-time) : "SIAPKAN PEREKAM MIKROFON" :
          (running?"BACA":"JEDA")+"　·　"+(index+1)+" / "+lines.length}
      </div>
      <div className="r10-line">{done?"Simpan rekaman suaramu.":lines[index]}</div>
      <div className="r10-track"><div style={{transform:"scaleX("+(time<0?(time+5)/5:(s-start)/(end-start))+")"}}/></div>
      <div className="r10-next">{!done && lines[index+1]}</div>
    </div>
    <div className="r10-controls">
      <button onClick={()=>{setRunning(false);setTime(-5)}}>Dari awal</button>
      <button aria-label="Sebelumnya" onClick={()=>jump(done?index:index-1)}>←</button>
      <button className="r10-play" onClick={toggle}>{running?"Jeda":done?"Ulang":time===-5?"Mulai":"Lanjut"} · Spasi</button>
      <button aria-label="Berikutnya" onClick={()=>jump(index+1)}>→</button>
    </div>
  </div>;
}
