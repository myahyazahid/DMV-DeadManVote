import {useEffect,useMemo,useRef,useState} from "react";
import {sfx} from "../audio/sound";
import {LOCATIONS,playerPos,useWorld,type LocationId} from "../world/store";
import {routes} from "../world/routes";
import {LOCATION_DEFS} from "../world/locations";
import {usePlaces,PLACE_TOTAL} from "../world/discover";
import {useBallots,BALLOT_TOTAL} from "../world/ballots";
import {book} from "../world/casebook";
import {useGoal,drawBase} from "../world/Guide";
import {useGame} from "../game/store";
import {Phase} from "../game/types";
import {Toolkit,Zoom} from "./Toolkit";
import {waypoint} from "./waypoint";
import {preferences} from "./preferences";

const coords={mine:[436,102],pier:[155,345],dusty:[211,165],valley:[505,302]};
const ids=Object.keys(coords) as LocationId[];
function Art({id}:{id:LocationId}){
  return <g stroke="#542f26" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
    <ellipse rx="68" ry="14" cy="16" fill={id==="valley"?"#87a457":"#d89953"}/>
    {id==="mine"?<>
      <path fill="#a85339" d="M-68 12l37-65 16 21 28-41 52 85Z"/>
      <path fill="#ffda96" d="M-45-29l14-24 16 21-13-6-5 8-6-6ZM-8-42l21-31 23 38-17-9-8 7-7-9Z"/>
      <path fill="#39232a" stroke="#81432f" strokeWidth="7" d="M-19 16v-19a20 20 0 0 1 40 0v19Z"/>
      <path d="M-7 9l-10 21M8 9l9 21M-10 16h21M-13 23h26"/>
    </>:id==="pier"?<>
      <path fill="#ffe7ac" d="M-41 12l8-58h21l7 58Z"/><path fill="#b73524" d="M-39-24h30l2 14h-34ZM-43-49l21-16 20 16Z"/>
      <path fill="#773e2c" d="M0 4h61l-13 16H13Z"/><path fill="#fff1d5" d="M26 3v-44L57-3H26m-4-30L4-5h18Z"/>
      <path stroke="#32677a" d="M-59 24q10 7 21 0t21 0m19 4q10 7 21 0t21 0" fill="none"/>
    </>:id==="valley"?<>
      {[-44,-19,39,56].map((x,i)=><g key={x} transform={"translate("+x+" "+(i%2?0:-15)+")"}><path d="M0 15V-12"/><path fill="#488360" d="M0-44l-18 28h8L-23 4h46L10-16h8Z"/></g>)}
      <path d="M-13 18v-32h44v32Z" fill="#ffdfa1"/><path d="M-19-15L9-38l29 23Z" fill="#853e30"/><path d="M3 18V1h12v17" fill="#693b2f"/>
    </>:<>
      {[-36,7,42].map((x,i)=><g key={x} transform={"translate("+x+" "+(i===1?-7:0)+")"}><path d="M-19 15v-42h38v42Z" fill={["#b95637","#eeaf5c","#84ac95"][i]}/><path fill="#70362c" d="M-23-27v-10h46v10ZM-6 15V-3H6v18Z"/><path d="M-11-16H11" stroke="#ffe3a7" strokeWidth="5"/></g>)}
      <path stroke="#507d47" strokeWidth="7" d="M-63 20v-33m0 19q-12 0-12-10" fill="none"/>
    </>}
  </g>;
}

function Regional({id}:{id:LocationId}){
  const def=LOCATION_DEFS[id];
  const [x,,z]=def.bounds;
  const base=useMemo(()=>drawBase(def).toDataURL(),[def]);
  const seen=usePlaces(s=>s.found);
  const talks=book(s=>s.notes.talks);
  const pin=waypoint(s=>s.pin);
  const goal=useGoal(true);
  const offer=useGame(s=>s.cs?.phase===Phase.Finale && !s.cs.bribeTaken && !s.known.bribeDeclined);
  const clues=useGame(s=>s.known.clues);
  const here=useWorld(s=>s.location);
  const [label,show]=useState("Click the terrain to drop a violet pin.");
  const start=useRef([0,0]);
  const [,refresh]=useState(0);
  useEffect(()=>{
    if(here!==id)return;
    const timer=setInterval(()=>refresh(i=>i+1),450);
    return ()=>clearInterval(timer);
  },[here,id]);
  const [,x1,,z1]=def.bounds;
  const w=x1-x,h=z1-z;
  function pos(p:{x:number;z:number}){return {left:(p.x-x)*100/w+"%",top:(p.z-z)*100/h+"%"}}
  return <>
    <Zoom><div className="terrain" style={{backgroundImage:"url("+base+")",aspectRatio:w/h}}
      onPointerDown={e=>start.current=[e.clientX,e.clientY]} onClick={e=>{
        if(e.target!==e.currentTarget||Math.hypot(e.clientX-start.current[0],e.clientY-start.current[1])>5)return;
        const r=e.currentTarget.getBoundingClientRect();
        waypoint.setState({pin:{at:id,x:x+w*(e.clientX-r.left)/r.width,z:z+h*(e.clientY-r.top)/r.height}});
        show("Waypoint saved · Violet dot on your compass");sfx("stamp");
      }}>
      {def.interactables.filter(i=>i.action.kind==="travel"||i.action.kind==="door"||i.id.startsWith("npc-")||i.action.kind==="talk"&&i.action.who&&talks?.[i.action.who]).map(i=>{
        const side = offer && i.id === "saloon";
        const interviewed = clues.some(c => i.id === "npc-" + c.npc);
        const text = side ? "Optional · Saloon offer before voting" : interviewed ? i.label + " · Interviewed" : i.label;
        return <button key={i.id} style={{...pos(i),color:side?"#1459a1":interviewed?"#146341":undefined}}
          title={text} aria-label={text} onClick={()=>show(text)}>{side?"◆":interviewed?"✓":i.action.kind==="talk"?"●":"▪"}</button>;
      })}
      {def.landmarks.map(l=><button key={l.id} style={pos(l)} title={seen.includes(l.id)?l.name:"Undiscovered"} onClick={()=>show(seen.includes(l.id)?l.name:"Undiscovered landmark")}>{seen.includes(l.id)?"◆":"?"}</button>)}
      {goal?.at===id&&<b style={pos(goal)}>★</b>}
      {here===id&&<b style={{...pos(playerPos),color:"#b82620"}}>▲</b>}
      {pin?.at===id&&<b style={{...pos(pin),color:"#7e34ca"}}>⚑</b>}
    </div></Zoom>
    <div className="legend">{label}</div>
  </>;
}

export function Atlas(){
  const here=useWorld(s=>s.location);
  const [id,select]=useState(here);
  const [local,regional]=useState(false);
  const [leaving,depart]=useState(false);
  const goal=useGoal(true);
  const places=usePlaces(s=>s.found);
  const papers=useBallots(s=>s.found.length);
  const pin=waypoint(s=>s.pin);
  const still=preferences(s=>s.reduced);
  const path="M"+coords[here]+" Q350 224 "+coords[id];
  const region=LOCATION_DEFS[id];
  useEffect(()=>{
    if(!leaving)return;
    const timer=setTimeout(()=>useWorld.getState().travel(id),still?0:1050);
    return ()=>clearTimeout(timer);
  },[leaving,id,still]);
  return <Toolkit kind="atlas" close={()=>useWorld.getState().setMapOpen(false)}>
    <header><h2>Shadow Isle</h2><small>{places.length}/{PLACE_TOTAL} PLACES · {papers}/{BALLOT_TOTAL} BALLOTS</small></header>
    <nav><button disabled={leaving} aria-pressed={!local} onClick={()=>regional(false)}>Island atlas</button>
      <button disabled={leaving} aria-pressed={local} onClick={()=>regional(true)}>Local map</button>
      <select disabled={leaving} aria-label="Choose region" value={id} onChange={e=>select(e.target.value as LocationId)}>
        {ids.map(k=><option value={k} key={k}>{LOCATIONS[k].name}</option>)}
      </select></nav>
    <div className="atlas-layout"><div>
    {local?<Regional key={id} id={id}/>:<>
      <Zoom><svg className="isle" viewBox="0 0 680 450">
        <path fill="#e9c584" stroke="#865a39" strokeWidth="5" d="M64 192Q38 101 137 77L221 90Q241 35 310 52L428 24Q521 9 534 95L600 161Q670 183 602 263Q684 381 523 385L428 348Q352 404 265 357L164 403Q80 408 109 318L57 279Q30 231 64 192Z"/>
        <g stroke="#966437" strokeWidth="1.1" opacity=".8" fill="none">
          {[0,1,2].map(i=><g key={i} transform={"translate("+(i*3)+" "+(i*4)+")"}>
            <path d="M93 158Q117 78 195 109T316 85 M414 328Q473 397 576 355 M496 73Q543 133 568 150"/>
          </g>)}
        </g>
        {[[120,199],[268,119],[175,245],[277,295],[493,177],[541,207],[587,257],[357,136]].map(([x,y],i)=>
          <g key={i} transform={"translate("+x+" "+y+")"} stroke="#684a2f" strokeWidth="1.8">
            <path d="M0 7V-5"/><path fill="#7f9147" d="M0-20l-8 12h4l-7 9h22l-7-9h4Z"/>
          </g>)}
        {[34,573].map(x=><g key={x} transform={"translate("+x+" 0)"} stroke="#eff4cd" fill="none" strokeWidth="2" opacity=".72">
          <path d="M1 104q8 7 16 0t16 0M12 111q8 7 16 0t16 0M14 399q8 7 16 0t16 0"/>
        </g>)}
        <path d="M382 34Q270 117 356 187T302 391" fill="none" stroke="#7ba9a7" strokeWidth="12"/>
        <path d="M155 345Q85 212 211 165T436 102Q550 120 505 302L211 165" fill="none" stroke="#895737" strokeWidth="3" strokeDasharray="6 7"/>
        {here!==id&&<path d={path} className={leaving?"drawing":""} fill="none" stroke="#ad3629" strokeWidth="5" pathLength="1"/>}
        {ids.map(k=><g key={k} data-pin="" transform={"translate("+coords[k]+")"} role="button" tabIndex={0} aria-label={LOCATIONS[k].name}
          onClick={()=>{if(!leaving){select(k);sfx("click")}}} onKeyDown={e=>{if(!leaving&&e.key==="Enter")select(k)}}>
          <g className="town-art"><Art id={k}/></g>
          <rect x="-83" y="29" width="166" height="31" rx="9" fill={k===id?"#a03929":"#4e3125"}/>
          <text y="50" textAnchor="middle" fill="#fff2c9">{LOCATIONS[k].name}</text>
          {here===k&&<text y="-58" x="-62" fill="#aa3027" stroke="#ffe3b0" strokeWidth="4" paintOrder="stroke">You</text>}
          {goal?.at===k&&<text x="52" y="-40" className="gold-star">★</text>}
        </g>)}
        <g transform="translate(611 63)" textAnchor="middle"><circle r="30" stroke="#66442b" strokeWidth="3" fill="#ffdda0"/><path fill="#ad3d26" d="M0-25L9 7 0 3-9 7Z"/><path d="M0 24L9 7 0 3-9 7Z" fill="#563426"/><text y="-34">N</text></g>
        <path className="clouds" d="M199 58a16 16 0 0 1 19-19 25 25 0 0 1 45 4q16-4 19 15Z M370 411q3-19 22-15 19-29 39 0 17-3 19 15Z" fill="#fff7dc" opacity=".82"/>
        <path className="boat" d="M30 370h46l-8 11H39ZM51 366v-28l20 28Z" fill="#fff3c8" stroke="#573729" strokeWidth="2"/>
        {leaving&&<g><animateMotion path={path} dur="1s" fill="freeze"/><circle r="17" fill="#fff2bd" stroke="#733022" strokeWidth="3"/><text textAnchor="middle" y="7" fontSize="22">{{mine:"🛒",dusty:"🛞",valley:"🐎",pier:"⛵"}[id]}</text></g>}
      </svg></Zoom>
      <div className="legend">★ Current lead · Drag to pan · Scroll to zoom</div></>}
    </div>
    <aside><svg viewBox="-100 -85 200 125"><Art id={id}/></svg>
      <small>{here===id?"YOU ARE HERE":routes[id].stop.toUpperCase()}</small>
      <h3>{LOCATIONS[id].name}</h3><p>{LOCATIONS[id].desc}</p>
      <p>{region.landmarks.filter(l=>places.includes(l.id)).length}/{region.landmarks.length} landmarks {goal?.at===id&&" · ★ Main lead"}</p>
      {pin&&<button onClick={()=>waypoint.setState({pin:null})}>Clear pin · {LOCATIONS[pin.at].name}</button>}
      <button disabled={leaving} onClick={()=>{
        if(id===here){regional(!local);return}
        regional(false);depart(true);sfx("page");
      }}>{leaving?"Departing…":id===here?local?"Island atlas":"Explore local map":"Travel · "+routes[id].ride}</button>
    </aside></div>
  </Toolkit>;
}
