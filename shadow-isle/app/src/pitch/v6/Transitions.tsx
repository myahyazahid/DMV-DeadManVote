import {useRef,type RefObject} from "react";
import {useFrame} from "@react-three/fiber";
import {story,runtime,type Shot} from "./story";

export const filmTime={seconds:-1};
const joins:Partial<Record<Shot,string>>={
  widow:"portrait",archive:"paper",swap:"signature",stand:"smoke",wire:"wire",before:"wire",
  ada:"wire",stamp:"paper",map:"stamp",mine:"dive",earth:"wire",find:"dive",book:"paper",
  fund:"paper",order:"window",offer:"gold",after:"wire",count:"wire",return:"flowers"
};
const continuous=new Set<Shot>(["report","photo","manifest","title","end"]);

// Keep one outgoing frame for the dissolve. Capture immediately after WebGL renders,
// while its drawing buffer is valid. No readback on ordinary gameplay frames.
export function Lens({id,still}:{id:Shot;still:RefObject<HTMLCanvasElement|null>}){
  const active=useRef<Shot|undefined>(undefined);
  const captured=useRef<Shot|undefined>(undefined);
  const i=story.findIndex(s=>s[1]===id);
  const next=story[i+1];
  useFrame(({gl,scene,camera})=>{
    gl.render(scene,camera);
    const screen=still.current,now=filmTime.seconds;
    if(!screen||now<0)return;
    if(active.current!==id){
      active.current=id;
      if(captured.current===id){
        screen.getAnimations().forEach(a=>a.cancel());
        const zoom=["portrait","signature","stamp","dive","window"].includes(joins[id]??"");
        screen.animate([{opacity:1,transform:"scale(1)"},{opacity:0,transform:zoom?"scale(1.78)":"scale(1.04)"}],
          {duration:zoom?640:joins[id]?500:245,easing:"ease-out"});
      }
    }
    const left=(next?.[0]??runtime)-now;
    if(next&&left>0&&left<.14&&captured.current!==next[1]&&!continuous.has(next[1])){
      const source=gl.domElement;
      screen.width=source.width;screen.height=source.height;
      screen.getContext("2d")?.drawImage(source,0,0);
      captured.current=next[1];
    }
  },1);
  return null;
}

export function Crossing({id}:{id:Shot}){
  const kind=joins[id];
  if(!kind)return null;
  return <div className={"v6-cross v6-"+kind} key={id}>
    {kind==="wire"&&<svg viewBox="0 0 1200 600" preserveAspectRatio="none">
      {[0,1,2].map(i=><path key={i} transform={"translate(0,"+i*13+")"} d="M-40 325 Q180 395 345 270 T700 295 T1240 230" pathLength="1"/>)}
    </svg>}
    {kind==="gold"&&<strong>50</strong>}
    {kind==="stamp"&&<strong>RUBY MINE</strong>}
    {(kind==="smoke"||kind==="flowers")&&Array.from({length:kind==="smoke"?12:42},(_,i)=>
      <i key={i} style={{left:((i*37)%111-8)+"%",animationDelay:(i%9)*.054+"s",top:kind==="smoke"?((i*17)%55+16)+"%":"-6%",background:kind==="flowers"?["#ffcb44","#fff5bf","#f79b6a"][i%3]:undefined}}/>)}
  </div>;
}
