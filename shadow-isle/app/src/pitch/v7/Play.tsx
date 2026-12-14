import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {Static,cellPos} from "../../world/locations";
import {buildMine,MineGrid} from "../../world/places/mine";
import {buildCharacter,buildBallotBox} from "../../world/toon/cast";
import {pickaxe} from "../../world/toon/props";
import {animate} from "../../world/toon/rig";
import {useWorld} from "../../world/store";
import {Gameplay} from "../Gameplay";
import {Set} from "../Set";
import {Scenes} from "../v3/Scenes";
import {Mystery} from "../v5/Mystery";
import {clock} from "../timeline";
import {digs,times,hints,type Shot} from "./replay";

export const playback={s:0};
const {smootherstep:step,lerp}=T.MathUtils;
function mineActor(){
  const hero=buildCharacter("william",.8),tool=new T.Group();
  hero.armR.add(tool);tool.position.y=-.5;tool.rotation.x=2.35;
  pickaxe(tool,[0,-.2,0],[0,Math.PI/2,0]);
  const chest=buildBallotBox(),aim=new T.Group();
  const gold=new T.MeshBasicMaterial({color:"#ffe555"});
  for(let i=0;i<4;i++){
    const line=new T.Mesh(new T.BoxGeometry(1.52,.06,.08),gold);
    line.position.set(i<2?0:i===2?.74:-.74,0,i<2?i===0?.74:-.74:0);
    if(i>=2)line.rotation.y=Math.PI/2;
    aim.add(line);
  }
  const motion={phase:0,offset:0};
  return {hero,tool,chest,aim,motion};
}
function Mine(){
  const {hero,tool,chest,aim,motion}=useMemo(mineActor,[]);
  useFrame(({camera},dt)=>{
    const s=Math.max(42,playback.s),c=camera as T.PerspectiveCamera;
    const n=Math.min(5,times.slice(1,6).filter(t=>s>t+1.05).length);
    const [x,z]=cellPos(...digs[n]),[px,pz]=n?cellPos(...digs[n-1]):[.6,6.5];
    const start=n?times[n]+1.05:42,at=times[n+1],walk=step(s,start,at-1.36);
    const digging=s>=at-1.36&&s<at;
    const ax=lerp(px,x,walk),az=lerp(pz,z,walk);
    tool.visible=digging;
    hero.root.position.set(ax+.96,0,az+.2);
    hero.root.rotation.y=walk<.98?Math.atan2(x-px,z-pz):-1.82;
    motion.phase=s*10;
    animate(hero,digging?"dig":walk<1?"run":"idle",s,dt,motion);
    const key=digging?digs[n].join(","):null;
    if(useWorld.getState().digging!==key)useWorld.setState({digging:key,dugCells:key?{[key]:true}:{}});
    aim.visible=s<at;aim.position.set(x,.11+.04*Math.sin(s*9),z);
    const hit=hints.indexOf(3),rise=step(s,times[hit+1],times[hit+1]+.55);
    const [bx,bz]=cellPos(...digs[hit]);
    chest.visible=rise>0;chest.position.set(bx,.14+.52*rise,bz);chest.rotation.y=s*2;
    chest.scale.setScalar(rise*1.54);
    const focus=step(s,43,46)-step(s,70,72),zoom=step(s,63,65.4)-step(s,66,68);
    c.fov=43;c.updateProjectionMatrix();
    const cx=ax*.56*focus+.84,cz=lerp(-1.8,az,.63*focus);
    c.position.set(cx+3.4,13.8-focus*4-zoom*2.15,cz+9.6-zoom*2.8);
    c.lookAt(cx,.32,cz);
  });
  return <>
    <color attach="background" args={["#ffdcac"]}/><fog attach="fog" args={["#ffdcac",16,58]}/>
    <hemisphereLight args={["#fffada","#de7658",1.65]}/>
    <directionalLight position={[4,9,3]} color="#ffecbc" intensity={2}/>
    <Static id="mine" build={buildMine}/><MineGrid/>
    {[hero.root,aim,chest].map(o=><primitive object={o} key={o.uuid} dispose={null}/>)}
  </>;
}

export function project(id:Shot,t:number,s:number){
  switch(id){
    case "title":case "enter":return Math.min(6,(s-14)*.68);
    case "interview":return Math.min(t*.971,10.17);
    case "open":return t*.46;
    case "suspects":return t*1.34;
    case "saloon":return 2.8+t*1.08;
    case "town":return t*1.35;
    case "tally":return 4.1+t*1.08;
    case "party":return t;
    case "end":return t;
    default:return t;
  }
}
export function Play({id}:{id:Shot}){
  switch(id){
    case "split":case "leak":case "mine":case "dig":case "search":case "hit":case "last":
    case "inspect":case "proof":return <Mine/>;
    case "title":case "enter":return <Scenes id="dawn"/>;
    case "walk":return <Gameplay id="walk"/>;
    case "open":return <Scenes id="mission"/>;
    case "suspects":return <Mystery id="fund"/>;
    case "interview":case "accuse":return <Gameplay id="interview"/>;
    case "saloon":return <Set clip="offer"/>;
    case "bribe":case "vote":return <Gameplay id={id}/>;
    case "gold":return <Set clip="coins"/>;
    case "town":return <Set clip="voters"/>;
    case "ballot":return <Mystery id="demand"/>;
    case "tally":return <Set clip="tally"/>;
    case "party":case "receipts":return <Scenes id="celebrate"/>;
    case "end":return <Scenes id="end"/>;
    default:return <Gameplay id="file"/>;
  }
}
export function sync(id:Shot,t:number,s:number){
  playback.s=s;
  clock.time=id==="accuse"?10.16:project(id,t,s);
}
