import { useRef, useState } from "react";
import { sfx } from "../audio/sound";
import { book, writeNotes } from "../world/casebook";
import { NPCS } from "../world/locations";
import { Portrait } from "../world/portrait";
import { Zoom } from "./Toolkit";

type Point = [number,number];
export function Board({pins}:{pins:string[]}) {
  const n=book(s=>s.notes);
  const [note,setNote]=useState("");
  const [color,tint]=useState("#a72c21");
  const [selected,pick]=useState("");
  const stickies=n.stickies??[];
  const items=[...new Set([...pins,...stickies])];
  const chosen=items.includes(selected)?selected:items[0];
  const drag=useRef<{x:number;y:number;px:number;py:number;id:string}|null>(null);
  const moved=useRef(false);
  const [preview,move]=useState<{id:string;p:Point}|null>(null);
  const spots=n.spots??{};
  const point=(id:string, fallback:Point)=>preview?.id===id ? preview.p : spots[id]??fallback;
  const evidence=point("finding:"+chosen,[50,24]);
  const people=NPCS.map((_,i)=>point("person"+i,[14+i*24,73]));
  function pin(id:string,p:Point){
    return {
      "data-pin":true,
      style:{left:p[0]+"%",top:p[1]+"%"},
      onPointerDown:(e:React.PointerEvent<HTMLButtonElement>)=>{
        moved.current=false;
        drag.current={id,x:e.clientX,y:e.clientY,px:p[0],py:p[1]};
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove:(e:React.PointerEvent<HTMLButtonElement>)=>{
        const d=drag.current;
        if(!d || id!==d.id)return;
        const dx=e.clientX-d.x,dy=e.clientY-d.y;
        if(Math.hypot(dx,dy)<4)return;
        moved.current=true;
        const r=e.currentTarget.parentElement!.getBoundingClientRect();
        const clamp=(x:number,min:number)=>Math.max(min,Math.min(100-min,x));
        move({id,p:[clamp(d.px+100*dx/r.width,id.startsWith("finding")?26:12),clamp(d.py+100*dy/r.height,18)]});
      },
      onPointerUp:()=>{
        if(preview)writeNotes({spots:{...spots,[id]:preview.p}});
        drag.current=null;move(null);
      },
      onPointerCancel:()=>{drag.current=null;move(null)}
    };
  }
  function link(i:number){
    if(!chosen)return;
    const key=i+"|"+chosen;
    writeNotes({links:n.links.includes(key)?n.links.filter(v=>v!==key):[...n.links,key],inks:{...n.inks,[key]:color}});
    sfx("key");
  }
  return <>
    <div className="board-bar">
      <select aria-label="Finding" value={chosen??""} onChange={e=>pick(e.target.value)}>
        {!items.length && <option>Add a note or gather evidence</option>}
        {items.map(x=><option key={x}>{x}</option>)}
      </select>
      <select aria-label="Thread color" value={color} onChange={e=>tint(e.target.value)}>
        <option value="#a72c21">Red</option><option value="#275783">Blue</option><option value="#216349">Green</option>
      </select>
      <button onClick={()=>writeNotes({spots:{}})}>Reset layout</button>
    </div>
    <Zoom>
      <div className="cork">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {people.map(([x,y],i)=>n.links.includes(i+"|"+chosen) &&
            <line key={i} x1={x} y1={y} x2={evidence[0]} y2={evidence[1]} vectorEffect="non-scaling-stroke" strokeWidth="3" stroke={n.inks?.[i+"|"+chosen]??"#b12d20"}/>)}
        </svg>
        <button className="finding" {...pin("finding:"+chosen,evidence)}>{chosen??"Your first lead goes here"}</button>
        {NPCS.map((p,i)=><button key={p.name} {...pin("person"+i,people[i])}
          aria-pressed={n.links.includes(i+"|"+chosen)} onClick={e=>{if(!e.detail||!moved.current)link(i)}}>
          <Portrait who={p.who} size={46}/>{p.name}
        </button>)}
      </div>
    </Zoom>
    <div className="board-bar">
      <input placeholder="New sticky note" aria-label="Sticky note" value={note} maxLength={100} onChange={e=>setNote(e.target.value)}/>
      <button disabled={!note.trim()} onClick={()=>{
        const text="Note · "+note.trim();
        writeNotes({stickies:[...new Set([...stickies,text])]});pick(text);setNote("");sfx("stamp");
      }}>Pin note</button>
      {stickies.includes(chosen)&&<button onClick={()=>writeNotes({stickies:stickies.filter(x=>x!==chosen),links:n.links.filter(k=>k.slice(2)!==chosen)})}>Remove</button>}
    </div>
  </>;
}
