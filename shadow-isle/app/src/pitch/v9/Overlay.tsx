import {CLEAN_PITCH} from "../../menu/mode";
import {Overlay as Previous} from "../v8/Overlay";
import {edit,frame} from "./story";
const cuts=[3,6,12,15,25,28,32,46,50];
export function Overlay({s}:{s:number}){
  const {id,t,caption,act}=frame(s);
  const dip=Math.max(0,1-Math.min(...cuts.map(a=>Math.abs(s-a)))/.26);
  return <div className="tour9" data-id={id} data-act={act}>
    {s>=50?<Previous s={edit(s)}/>:<div className="v8-stage" data-id={id}>
      {id==="roll"&&<div className="v8-paper"><b>TOWN HALL　 /　 1882</b><h2>Voter register</h2>
        {["R. Nails","Ezra Pike","D. Crane"].map((name,i)=><div key={name} data-mark={i===1&&t>.5}>{name}<strong>VOTED</strong></div>)}
      </div>}
      {id==="grave"&&<div className="v8-label">Ezra Pike<small>Died 1871　 /　 Voted 1882</small></div>}
      {id==="william"&&<div className="v8-paper notebook9"><b>DETECTIVE WILLIAM　 /　 CASE 02</b>
        <h2>The dead voters</h2>
        {["Who voted for Ezra?","Where’s the evidence?","Who can I trust?"].map((q,i)=>t>i*1.24+.4&&<div key={q}>{q}</div>)}
      </div>}
      {id==="lead"&&<div className="v8-label">Follow the evidence<small>Town Hall</small></div>}
      {id==="question"&&<div className="v8-label">Question the suspects<small>Willow Valley</small></div>}
      {s>=32&&s<46&&<div className="v8-paper" data-sealed={id==="seal"}>
        <b>ILLUSTRATION　 /　 {id==="seal"?"ZAMA FHE":"PUBLIC BLOCKCHAIN"}</b>
        <h2>{id==="seal"?"Secrets encrypted":s<36?"What can people see?":"Anyone can read this"}</h2>
        {["Box locations","Insider","My ballot"].map((k,i)=><div key={k}>{k}
          <strong key={id==="seal"?"sealed":s>35+i*.7?"shown":"unknown"}>{id==="seal"?["0x13af…7d","0x85bd…4a","0xa249…91"][i]:s>35+i*.7?["(1,4) (3,1) (5,2)","Tibbs","Granny Maize"][i]:"?"}</strong></div>)}
      </div>}
      {id==="title"&&<div className="v7-title"><b>★　 SHADOW ISLE　 ★</b><h1>Dead Men Vote</h1><p>Powered by Zama FHE</p></div>}
      <div className="v8-dip" style={{opacity:dip}}/>
    </div>}
    {!CLEAN_PITCH&&<div key={id} className="v7-caption">{caption}</div>}
    {!CLEAN_PITCH&&<div className="v7-time" style={{width:s/1.8+"%"}}/>}
  </div>
}
