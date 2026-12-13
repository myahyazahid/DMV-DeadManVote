import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";
import { sfx, tone } from "../audio/sound";
import { preferences } from "./preferences";
import "./toolkit.css";

export function Toolkit({ kind, close, children }: {kind:"atlas"|"journal"|"cipher"; close:()=>void; children:ReactNode}) {
  const reduced = preferences(s=>s.reduced);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    sfx(kind==="cipher"?"key":"page",kind==="atlas"?.78:1);
    if(kind==="cipher") [294,440,587].forEach((f,i)=>tone(f,i*.09,.35,.05));
    return ()=>{el.close();sfx("click",.7)};
  },[kind]);
  return <dialog ref={ref} className={"kit "+kind} data-still={reduced} aria-label={kind}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="kit-inner">
      <button className="kit-close" aria-label="Close panel" title="Close (Esc)" onClick={close}>×</button>
      {children}
    </div>
  </dialog>;
}

export function Zoom({children, initial=1}: {children:ReactNode;initial?:number}) {
  const [z,zoom]=useState(initial);
  const [offset,move]=useState([0,0]);
  const drag=useRef<number[]|null>(null);
  function change(next:number){
    zoom(Math.max(.65,Math.min(4,next)));
    if(next<=1)move([0,0]);
  }
  function start(e:PointerEvent<HTMLDivElement>){
    if((e.target as Element).closest("button, input, [data-pin]"))return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current=[e.clientX-offset[0],e.clientY-offset[1]];
  }
  return <div className="zoom-field" onWheel={e=>{e.stopPropagation(); change(z*(e.deltaY<0?1.15:1/1.15))}}
    onPointerDown={start} onLostPointerCapture={()=>drag.current=null}
    onPointerMove={e=>{
      if(!drag.current)return;
      const limit=(v:number,d:number)=>Math.max(-d*z*.49,Math.min(d*z*.49,v));
      move([limit(e.clientX-drag.current[0],e.currentTarget.clientWidth),limit(e.clientY-drag.current[1],e.currentTarget.clientHeight)]);
    }}>
    <div className="zoom-content" style={{transform:"translate("+offset[0]+"px,"+offset[1]+"px) scale("+z+")"}}>{children}</div>
    <div className="zoom-buttons">
      <button aria-label="Zoom out" onClick={()=>change(z/1.25)}>−</button>
      <button title="Reset view" onClick={()=>{zoom(initial);move([0,0])}}>{Math.round(z*100)}%</button>
      <button aria-label="Zoom in" onClick={()=>change(z*1.25)}>+</button>
    </div>
  </div>
}
