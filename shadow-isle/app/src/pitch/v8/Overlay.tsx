import {Portrait} from "../../world/portrait";
import {NPC_NAMES} from "../../game/types";
import {Overlay as ReplayHUD} from "../v7/Overlay";
import {accused,file,indexAt,short,tx} from "../v7/replay";
import {frame,interviews,scale} from "./story";

const names=["rusty","ruby","pebble","tibbs"] as const;
const chapters=["Shadow Isle","The problem","The missing ballots","Old Ruby Mine","Inside a dig","The insider","The offer","Election day","Verify the case","Shadow Isle"];
function Notes({s}:{s:number}){
  const n=Math.min(3,Math.max(0,Math.floor((s-103)/3.66)+1));
  const verdict=s>=117,selected=s>=114?accused:interviews[n-1]?.npc;
  const correct=accused===file.mole;
  const log=tx[indexAt(scale(s))];
  return <>
    {s<103?<div className="v8-lineup">
      <b>HONEST CAMPAIGN FUND</b><h2>Who’s taking the money?</h2>
      <div>{names.map((name,i)=><span key={name}><Portrait who={name} size={160}/>{NPC_NAMES[i]}</span>)}</div>
      <p>4 suspects　 •　 3 nights　 •　 1 insider</p>
    </div>:<>
      <aside className="v8-notes">
        <b>WILLIAM’S NOTEBOOK</b>
        <h2>{s>=114?"My accusation":"Night "+n+" of 3"}</h2>
        {interviews.slice(0,n).map(({npc,hash},i)=><div key={hash} data-active={selected===npc}>
          <Portrait who={names[npc!]} size={66}/><span>{NPC_NAMES[npc!]}<small>{i===2?"Nervous":"Calm"}</small></span>
        </div>)}
        <small>Illustrative reactions<br/>Private clues · 75% reliable</small>
      </aside>
      <aside className="v7-log"><b>SEPOLIA / CASE 02</b><div className="v7-feed"><b>✓ {log.name}()</b><span>{short(log.hash)}</span></div></aside>
      {s>=114&&<div className="v7-toast" key={String(verdict)}>
        {verdict?(correct?"✓ Correct accusation":"Incorrect accusation"):"Accuse "+NPC_NAMES[accused]+"?"}
        <small>{verdict?NPC_NAMES[file.mole]+" was the insider"+(correct?"　 +2 EVIDENCE":""):s<116?"Confirm choice":"✓ Recorded on Sepolia"}</small>
      </div>}
      <div className="v7-tag">{verdict?"Reconstructed from the revealed case":s>=114?"Zama FHE compares the accusation with the encrypted identity":"Zama FHE  /  Only the player can read the clue"}</div>
    </>}
  </>;
}
function Route({t}:{t:number}){
  return <div className="v8-route" style={{transform:"scale("+(1+Math.pow(t/5,16)*1.1)+")",transformOrigin:"73% 35%"}}>
    <svg width="100%" viewBox="0 0 800 360">
      <defs><pattern id="lines" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M0 38V0H38" fill="none" stroke="#784516" opacity=".24"/></pattern></defs>
      <path fill="url(#lines)" d="M0 0H800V360H0z"/>
      <path d="M0 110 Q230 90 330 200 T800 246" fill="none" stroke="#559b9d" strokeWidth="18" opacity=".62"/>
      <path d="M388 115l51-70 38 52 27-29 47 55M240 294l40-55 34 46 17-19 35 41" fill="none" stroke="#75451b" opacity=".52" strokeWidth="4"/>
      <path d="M161 219C242 150 300 278 382 196S481 211 594 117" pathLength="1" fill="none" stroke="#a3371f" strokeWidth="6" strokeDasharray="1" strokeDashoffset={Math.max(0,1-t/3)}/>
      <circle cx="161" cy="219" r="11" fill="#75451b"/>
      <path d="M577 97l36 38m0-38l-36 38" stroke="#ab321c" strokeWidth="9" opacity={Math.min(1,Math.max(0,(t-2.7)*3))}/>
      <text x="70" y="262">Town Hall</text><text x="548" y="74">Old Ruby Mine</text>
    </svg>
  </div>;
}
function Leak({t}:{t:number}){
  const sealed=t>9.4;
  return <div className="v8-paper" data-sealed={sealed}>
    <b>ILLUSTRATION　 /　 {sealed?"ZAMA FHE":"PUBLIC GAME STATE"}</b>
    <h2>{sealed?"Secrets encrypted":"Anyone can read this"}</h2>
    {["Box locations","Insider","My ballot"].map((k,i)=><div key={k}>{k}<strong key={String(sealed)}>{sealed?["0x13af…7d","0x85bd…4a","0xa249…91"][i]:["(1,4) (3,1) (5,2)","Tibbs","Granny Maize"][i]}</strong></div>)}
  </div>;
}
const cuts=[12,16,28,35,41,46,51,75,90,94,98,103,120,125,130,136,141,146,153,157,169,172];
export function Overlay({s}:{s:number}){
  const {id,t,caption,act}=frame(s);
  const replay=s>=51&&s<90||s>=130&&s<172;
  const dip=Math.max(0,1-Math.min(...cuts.map(a=>Math.abs(s-a)))/.37);
  return <div className="v8-stage" data-id={id} data-act={act}>
    {replay&&<ReplayHUD s={scale(s)}/>}
    {s>=51&&s<172&&<div className="v7-head"><b>DMV　 /　 {String(act).padStart(2,"0")}　 {chapters[act-1]}</b><span>● Sepolia testnet　 /　 Case 02 replay</span></div>}
    {id==="roll"&&<div className="v8-paper"><b>TOWN HALL　 /　 1882</b><h2>Voter register</h2>
      {["R. Nails","Ezra Pike","D. Crane"].map((name,i)=><div key={name} data-mark={i===1&&t>1}>{name}<strong>VOTED</strong></div>)}</div>}
    {(id==="exposed"||id==="seal")&&<Leak t={s-16}/>}
    {(id==="title"||id==="end")&&<div className="v7-title"><b>★　 SHADOW ISLE　 ★</b><h1>Dead Men Vote</h1><p>Powered by Zama FHE</p>
      {id==="end"&&<strong>▶　PLAY NOW</strong>}</div>}
    {id==="map"&&<Route t={t}/>}
    {id==="clerk"&&<div className="v8-label">Town Hall <small>Detective William　 /　 Election clerk</small></div>}
    {id==="swap"&&<div className="v8-label">The night before <small>{t<2?"The switch":"Jack takes the original"}</small></div>}
    {id==="ada"&&<div className="v8-label">Dr. Ada <small>Campaign fund audit</small></div>}
    {s>=98&&s<120&&<Notes s={s}/>}
    {id==="support"&&<div className="v7-tag">More evidence　 →　 Greater support for Granny Maize</div>}
    {id==="offer"&&<div className="v7-tag">Governor Fatwell　 →　 Jack　 /　 50 GOLD</div>}
    <div key={id} className="v7-caption">{caption}</div>
    <div className="v7-time" style={{width:s/1.8+"%"}}/>
    <div className="v8-dip" style={{opacity:dip}}/>
  </div>
}
