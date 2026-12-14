import {GamePanels} from "../../game/Panels";
import {HINTS,NPC_NAMES} from "../../game/types";
import {Portrait} from "../../world/portrait";
import archive from "./sepolia.json";
import {accused,checks,digs,explorer,file,frame,hints,indexAt,short,tally,times,tx,vote,type Shot} from "./replay";

const portraits=["rusty","ruby","pebble","tibbs"] as const;
const acts=["A public mystery?","Dead Men Vote","Open a case","Old Ruby Mine","What Sepolia sees","The insider","Fifty gold","Election day","Verify the case","Shadow Isle"];
const captions:Partial<Record<Shot,string>>={
  open:"Zama FHE  /  Secrets generated on-chain",
  mine:"12 digs  ·  3 hidden boxes",
  dig:"Private hint  /  Reconstructed after reveal",
  search:"FHE computes distance on encrypted coordinates",
  hit:"Only the detective gets the hint during play",
  last:"6 of 12 digs used",
  interview:"FHE  /  Private replies, 75% reliable",
  accuse:"Accusation recorded on-chain",
  gold:"ERC-7984  /  Confidential GOLD",
  vote:"Illustrative choice  /  Original ballot private",
  tally:"20 NPCs + 1 detective  /  Encrypted tally",
  verify:"Recorded KMS proof  /  Checked on Sepolia",
};
function Grid({open=false,n=0}:{open?:boolean;n?:number}){
  return <div className="v7-grid">{Array.from({length:36},(_,i)=>{
    const spot=open?[4,14,31].includes(i):file.evidenceSpots.some(p=>p.x+6*p.y===i);
    const j=digs.slice(0,n).findIndex(([x,y])=>x+6*y===i);
    return <i key={i} data-hit={open&&spot||hints[j]===3} data-used={j>=0}>
      {open&&spot||hints[j]===3?"★":j>=0?j+1:""}
    </i>
  })}</div>;
}
function Hook({s}:{s:number}){
  const leak=s>=7;
  return <section className="v7-compare">
    {[false,true].map(secure=><article key={String(secure)} className={secure?"safe":"leak"}>
      <b>{secure?"ZAMA FHE":"PLAIN DATA"}</b>
      <h2>{secure?"A sealed case":"A spoiled mystery"}</h2>
      {!leak?<Grid open={!secure}/>:<div className="v7-names">
        <span>Insider · example<strong>{secure?"Encrypted":"Tibbs"}</strong></span>
        <span>My vote · example<strong>{secure?"Encrypted":"Granny Maize"}</strong></span></div>}
      <em>{secure?"Play to find out":"Answers exposed"}</em>
    </article>)}
    <strong>VS</strong>
  </section>
}
function Receipt({i}:{i:number}){
  const r=tx[i];
  return <div className="v7-feed" key={i}><b>✓ {r.name}()</b><span>{short(r.hash)}</span><small>BLOCK {r.block.toLocaleString("en-US")}</small></div>
}
function HUD({s}:{s:number}){
  const i=indexAt(s),n=Math.min(6,Math.max(0,i)),mining=s>=42&&s<72;
  const hint=n>0&&s-times[n]<1.94;
  return <>
    {i>=0&&<aside className="v7-log"><b>SEPOLIA  /  CASE 02</b>
      {tx.slice(Math.max(i-1,0),i+1).map(r=><Receipt key={r.hash} i={tx.indexOf(r)}/>)}
    </aside>}
    {mining&&<>
      <aside className="v7-mission"><b>THE HIDDEN EVIDENCE</b>
        <div>Digs left <strong>{12-n} / 12</strong></div>
        <div>Boxes found <strong>{hints.slice(0,n).filter(x=>x===3).length} / 3</strong></div>
        <Grid n={n}/><small>Old Ruby Mine · 6 × 6</small>
      </aside>
      {hint&&<div className="v7-toast" key={n}>{HINTS[hints[n-1]].toUpperCase()}<small>Dig {n} · ({digs[n-1].join(", ")})</small></div>}
    </>}
    {s>=33&&s<42&&<div className="v7-task"><b>NEW CASE   /   № 02</b>
      <h2>Dead men voted.</h2>
      {s>34&&<span>✓  Three hidden boxes</span>}{s>35.6&&<span>✓  One secret insider</span>}{s>37.2&&<span>✓  Sealed coordinates & moves</span>}
    </div>}
  </>
}
function Compare({ballot=false}:{ballot?:boolean}){
  return <div className="v7-compare evidence">
    <article className="safe"><b>{ballot?"PLAYER VIEW  /  EXAMPLE":"RECONSTRUCTED FROM REVEAL"}</b>
      <h2>{ballot?"My choice":"My first dig"}</h2>
      {ballot?<><Portrait who="maize" size={138}/><em>Granny Maize</em></>:<><Grid n={1}/><em>{HINTS[hints[0]].toUpperCase()} · One square away</em></>}
    </article>
    <article><b>PUBLIC RECORD   /   SEPOLIA</b><h2>{ballot?"What Fatwell sees":"What others see"}</h2>
      <div className="v7-data">
        <span>{ballot?"castVote()":"dig(1, 1)"}<small>TX  {short(ballot?vote.hash:tx[1].hash)}</small></span>
        <span>{ballot?"Encrypted input handle":"Encrypted hint handle"}<code>{ballot?vote.inputHandle:tx[1].hintHandle}</code></span>
        {!ballot&&<span>Sealed X coordinate<code>{archive.opening[0]}</code></span>}
      </div>
      <em>{ballot?"Original vote still private":"Guess public · Hint private"}</em>
    </article>
  </div>
}
function Suspects({s}:{s:number}){
  const night=Math.min(2,Math.max(0,Math.floor((s-90)/3.5)));
  return <div className="v7-suspects">{portraits.map((p,i)=>
    <div key={p} className={i===(s>=101?accused:night)?"selected":""}><Portrait who={p} size={80}/>
      {NPC_NAMES[i]}<small>{s>=104&&i===accused?"ACCUSED":s>=91+i*3.5&&i<3?"SEALED":"•"}</small></div>)}
  </div>
}
function Intro({end}:{end:boolean}){
  return <section className="v7-title"><b>★　 SHADOW ISLE 　★</b><h1>Dead Men Vote</h1>
    <p>{end?"Solve the mystery. Keep your secrets.":"An on-chain detective game"}</p>
    <strong>▶　{end?"PLAY NOW":"START CASE"}</strong>
    <small>ETHEREUM SEPOLIA　 /　 POWERED BY ZAMA FHEVM</small>
  </section>
}
export function Receipts(){
  return <div className="v7-receipts">
    <h2>Case № 02 <small>22 Sepolia transactions</small></h2>
    {tx.map((r,i)=><a key={r.hash} href={explorer+r.hash} target="_blank" rel="noreferrer">
      <b>{String(i+1).padStart(2,"0")}　{r.name}</b> <code>{short(r.hash)} ↗</code></a>)}
  </div>
}
export function Overlay({s}:{s:number}){
  const {id,act,t,caption}=frame(s);
  const panel=["bribe","vote","file","verify"].includes(id);
  const hud=s>=28&&s<72||s>=85&&s<135||id==="tally";
  const chosen=id==="vote"?t>3.1:id==="bribe"?t>3.8:id==="file"&&t>6.2;
  const tag=id==="last"&&s<70?"Distance hint  /  Reconstructed":id==="accuse"&&s<104?"Choose the insider":captions[id];
  return <div className="auto-frame v7-frame" data-id={id} data-act={act} data-select={chosen} data-result={id==="verify"}>
    <div className="v7-head"><b>DMV　 /　 {String(act).padStart(2,"0")}　 {acts[act-1]}</b>
      <span>{s<14?"Illustration":"●  Sepolia replay"}</span></div>
    {s<14&&<Hook s={s}/>}
    {(act===2||id==="end")&&<Intro end={id==="end"}/>}
    {hud&&<HUD s={s}/>}
    {(act===5||id==="ballot")&&<Compare ballot={id==="ballot"}/>}
    {(id==="interview"||id==="accuse")&&<Suspects s={s}/>}
    {panel&&<div className="play-hud" inert><GamePanels/></div>}
    {tag&&<div className="v7-tag" key={tag}>{tag}</div>}
    {id==="gold"&&<div className="v7-toast">+50 GOLD<small>Bribe accepted</small></div>}
    {id==="tally"&&<section className="v7-score"><b>GRANNY MAIZE<strong>{tally.maizeVotes}</strong></b><b>FATWELL<strong>{tally.fatwellVotes}</strong></b></section>}
    {id==="verify"&&<div className="v7-stamp">{checks.length} checks passed · 6 digs reconstructed</div>}
    {id==="receipts"&&<Receipts/>}
    <div className="v7-caption" key={id}>{caption}</div>
    <div className="v7-time" style={{width:(s/1.8)+"%"}}/>
  </div>
}
