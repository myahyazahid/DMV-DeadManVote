import { useState } from "react";
import { useWorld, type Talk } from "./store";
import { lead, book } from "./casebook";

import "./reading.css";

function Emblem({index}:{index:number}) {
  return <svg aria-hidden viewBox="0 0 140 92" width="140" height="92" fill="currentColor">
    {index===0?<><path d="M19 40Q10 31 45 31L51 8Q60 2 70 10Q82 1 89 8L96 31Q132 32 121 40Q70 51 19 40M44 49L98 49L92 70L69 87L48 71Z"/>
      <path fill="#f4ce87" d="M50 53L67 57L59 61ZM90 53L73 57L81 61Z"/></>:
    index===1?<><path d="M28 40H112V83H28ZM21 25H119V36H21Z"/><path fill="#fceac3" d="M62 47H78V62H62Z"/>
      <path transform="rotate(-17 68 16)" d="M46 3H89V30H46Z" stroke="#ffecbf" strokeWidth="3"/></>:
    <path d="M70 2L83 33L118 36L91 57L99 88L70 71L41 88L49 57L22 36L57 33Z"/>}
  </svg>
}
export function Reading({talk,onPage}:{talk:Talk;onPage:()=>void}) {
  const [zoom,setZoom]=useState(false);
  const leads=book(s=>s.notes.leads);
  const {id,i,lines}=talk;
  const clean=(s:string)=>s.replace(/^\*/,"");
  const text=clean(lines[i]);
  const next=()=>useWorld.getState().nextLine();
  const close=()=>useWorld.setState({talk:null});
  const board=id==="notices";
  const scope=id==="telescope"||id==="scope-coyote";
  const title=id==="gazette"?"Dusty Gazette":id==="pier-end"?"Harbour Works":"The Lost Lady";
  return <div className={"reading talk "+(board?"board":scope?"scope":"press")} role="dialog" aria-label={talk.name}>
    {board?<section>
      <header>Dusty Hollow <small>Public notices</small></header>
      <div className={"sheets"+(zoom?" enlarged":"")}>
        {lines.map((line,n)=><button key={n} aria-pressed={n===i} onClick={()=>{
          onPage();
          useWorld.setState({talk:{...talk,i:n}});
          setZoom(n===i?!zoom:true);
        }}>
          <b>{["Wanted","Missing","Vote"][n]}</b>
          <Emblem index={n}/>
          <strong>{["Cinder Jack","Ballot box","Fatwell"][n]}</strong>
          <span>{clean(line).replace(/^[^.]+\.\s*/,"")}</span>
        </button>)}
      </div>
      <footer>
        <button onClick={()=>setZoom(!zoom)}>{zoom?"All notices":"Enlarge"}</button>
        <button disabled={leads.includes(text)} onClick={()=>{lead(text);onPage()}}>{leads.includes(text)?"Saved":"Save to journal"}</button>
        <button onClick={close}>Close · Esc</button>
      </footer>
    </section>:<>
      {scope?<div className="sight"/>:<article key={i}><small>Shadow Isle · 1871</small><h2>{title}</h2>
        <p>{text.replace(/^DUSTY GAZETTE\. /,"")}</p>
        <small>★ &nbsp; {i+1} / {lines.length} &nbsp; ★</small>
      </article>}
      <button className="advance" onClick={next}>{scope&&<span>{text}</span>}<b>E · {i+1===lines.length?"Close":"Next"}</b></button>
    </>}
  </div>;
}
