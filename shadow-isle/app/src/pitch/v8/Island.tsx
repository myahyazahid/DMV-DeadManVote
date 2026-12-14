import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {Static,buildDusty} from "../../world/locations";
import {buildBallotBox,buildCharacter,type CastId} from "../../world/toon/cast";
import {animate,type Mode} from "../../world/toon/rig";
import {gravestone} from "../../world/toon/things";
import {bake} from "../../world/toon/geo";
import {cloud,tree,signBoard} from "../../world/toon/props";
import {Mystery} from "../v5/Mystery";
import {Gameplay} from "../Gameplay";
import {clock} from "../timeline";
import {Play,sync} from "../v7/Play";
import {frame as archived} from "../v7/replay";
import {scale,type Shot} from "./story";

const reel={s:0};
const {smootherstep:ease,lerp}=T.MathUtils;
const {sin,cos,PI}=Math;
const cast=["william","petugas","jack","ada","fatwell","maize","ruby","tibbs","penny","pip"] as const;
// Keep the town and replace the large exploration terrain with a coastline.
function buildIslandTown(group:T.Group){
  buildDusty(group);
  for(const o of [...group.children]){
    if(o instanceof T.Mesh&&o.material.vertexColors&&o.geometry.attributes.position.count>10000)group.remove(o);
  }
  for(let i=0;i<26;i++)tree(group,42*sin(i*.72),35*cos(i*.72),{s:.8+.4*sin(i*32)});
  for(let i=0;i<16;i++)tree(group,(i%2?1:-1)*(13+i%5*3),-12+i*2.3,{s:.76+.22*sin(i)});
  for(let i=-2;i<=2;i++)gravestone(group,-31+2*i,4.5,i+3);
  gravestone(group,-31,1.7,2);
}
function createSet(){
  const root=new T.Group();
  const actors=cast.map(name=>{
    const rig=buildCharacter(name,.72);
    root.add(rig.root);
    const shade=new T.Mesh(new T.CircleGeometry(.62,22),new T.MeshBasicMaterial({color:"#491f15",transparent:true,opacity:.29,depthWrite:false}));
    shade.rotation.x=-PI/2;shade.position.y=.041;rig.root.add(shade);
    return {rig,motion:{phase:0,offset:0}};
  });
  const sky=new T.Group();root.add(sky);
  for(let i=0;i<12;i++)cloud(sky,[i*10-57,11+sin(i)*4,-34-cos(i)*8],1.7,i+4);
  const sea=new T.Mesh(new T.PlaneGeometry(520,520),new T.MeshStandardMaterial({color:"#27aec3"}));
  sea.rotation.x=-PI/2;sea.position.y=-1.6;root.add(sea);
  const beach=new T.Mesh(new T.CylinderGeometry(49,52,2.2,48),new T.MeshStandardMaterial({color:"#ffda92"}));
  beach.position.y=-1.104;beach.scale.z=.87;root.add(beach);
  const glints=new T.Group();root.add(glints);
  const white=new T.MeshBasicMaterial({color:"#a4f7ee"});
  for(let i=0;i<320;i++){
    const r=54+i%53;
    const o=new T.Mesh(new T.BoxGeometry(.5+i%4,.02,.26),white);
    o.position.set(r*sin(i*47),-1.53,r*cos(i*47)*.9);
    glints.add(o);
  }
  bake(glints);bake(sky);
  const surf=new T.Mesh(new T.RingGeometry(50,52.4,64),new T.MeshBasicMaterial({color:"#91f5ed"}));
  surf.rotation.x=-PI/2;surf.position.y=-1.57;surf.scale.y=.87;root.add(surf);
  const sun=new T.Mesh(new T.SphereGeometry(8,30,20),new T.MeshBasicMaterial({color:"#fff2ad",fog:false}));
  sun.position.set(31,19,-78);root.add(sun);
  const grave=new T.Group();root.add(grave);
  signBoard(grave,"EZRA PIKE",1.15,[0,.83,0],{ink:"#fff7db",bg:"#564339"});
  signBoard(grave,"DIED 1871",.98,[0,.49,0]);
  grave.position.set(-31,0,4.73);
  const boxes=[buildBallotBox(),buildBallotBox()];
  boxes.forEach(b=>{root.add(b);b.scale.setScalar(1.4)});
  const coin=new T.Mesh(new T.CylinderGeometry(.29,.29,.11,24),new T.MeshStandardMaterial({color:"#ffcd27",emissive:"#bd6900"}));
  root.add(coin);
  return {actors,boxes,root,glints,sky,coin};
}
type Point=[number,number,number];
let cached:ReturnType<typeof createSet>|undefined;
function Island({id}:{id:Shot}){
  const {root,actors,boxes,glints,sky,coin}=useMemo(()=>cached??=createSet(),[]);
  const night=id==="swap"||id==="map"||id==="ada"||id==="offer";
  const dusk=id==="sunset"||id==="end"||id==="title";
  const color=night?"#413963":dusk?"#ffab72":"#9ce3ed";
  useFrame(({camera},dt)=>{
    const s=reel.s,c=camera as T.PerspectiveCamera;
    const view=(from:Point,to:Point,fov=42)=>{
      c.position.set(...from);c.lookAt(...to);c.fov=fov;c.updateProjectionMatrix();
    };
    function actor(name:CastId,x:number,z:number,yaw:number,mode:Mode="idle"){
      const i=cast.findIndex(n=>n===name),{rig,motion}=actors[i];
      rig.root.visible=true;rig.root.position.set(x,0,z);rig.root.rotation.y=yaw;
      motion.phase=s*9+i;animate(rig,mode,s+i,dt,motion);
    }
    actors.forEach(({rig})=>rig.root.visible=false);
    boxes.forEach(b=>b.visible=false);
    coin.visible=false;glints.position.x=sin(s)*1.1;sky.position.x=sin(s*.16)*3;
    if(s<12||s>=16&&s<35||s>=172){
      const ending=s>=172,u=ending?s-172:s>=16?7+(s-16)*.16:s;
      const z=ending?8-u*.7:10-.93*u;
      actor("william",1.6,z,PI,"walk");
      (["ruby","maize","tibbs","pip","penny"] as const).forEach((n,i)=>{
        const side=i%2?-1:1;
        actor(n,side*(2.9+.35*i),i*2-2+sin(u*.45+i),-side*1.15,ending?"wave":"talk");
      });
      const fly=ending?ease(u,0,9):1-ease(u,.5,7.8);
      const pan=s>=16&&!ending?ease(s,16,35):0;
      view([2+fly*(ending?-36:32)+pan*6,3.2+fly*53+pan*5,z+5.6+fly*68+pan*4],
        [1.4,1.3-fly*3,z-2-fly*6],46);
    }else if(s<16){
      const a=ease(s,12,16);
      view([-30.3-.56*a,1.42-.38*a,8.7-1.29*a],[-31,.72,4.6],36);
    }else if(s<41||id==="ada"){
      const ada=id==="ada",t=s-(ada?90:35),p=ease(t,0,2.5);
      actor("william",1.35,2.9-2.3*p,PI-.9,p<1?"walk":"idle");
      actor(ada?"ada":"petugas",3.02,-.42,-.64,"talk");
      if(!ada){boxes[0].visible=true;boxes[0].position.set(2.59,.02,.84)}
      view([4.2-.31*t,2.05,6.7-p*2],[2.27,1.18,.2],38);
    }else if(s<51){
      const take=ease(s,41,42.8),run=ease(s,43,47),x=2+run*6;
      actor("jack",x,-.4,run>0?PI/2:.18,run>0?"run":"work");
      boxes.forEach(b=>b.visible=true);
      boxes[0].position.set(x-.9*(1-take),.07+take*(.53+.055*sin(s*13)),.39);
      boxes[1].position.set(3.25-2.15*take,.04+.26*sin(PI*take),.38);
      view([x+1.6-2*take,1.84,4.45+run*1.6],[x-.2,1.03,.3],39);
    }else if(id==="support"){
      const p=ease(s,120,125);
      actor("maize",2,0,0,"wave");
      actor("ruby",.55-2*(1-p),1.5,2.1,p<1?"walk":"wave");
      actor("pip",3.58+2*(1-p),1.3,-2,p<1?"walk":"wave");
      view([2.4-1.3*p,2.55,9-p*1.3],[2,1.07,0]);
    }else{
      const a=ease(s,126,128),b=ease(s,128,130);
      actor("fatwell",6.64,2,.72,"nervous");actor("jack",8.6+b*2,2,b>0?1.56:-.78,b>0?"run":"talk");
      coin.visible=true;coin.rotation.set(1.35,s,0);
      coin.position.set(7.18+1.17*a+2*b,1+.73*sin(a*PI),2.66);
      view([8+2*b,1.86,6.62],[7.7+b*2,1.14,2],39);
    }
  });
  return <>
    <color attach="background" args={[color]}/><fog attach="fog" args={[color,night?9:52,night?52:207]}/>
    <hemisphereLight args={[night?"#a5b7ff":"#fff9e1","#e69879",night?1:1.53]}/>
    <directionalLight position={[7,10,4]} color={dusk?"#ffb965":"#ffeac3"} intensity={night?1.34:2}/>
    <Static id="island8" build={buildIslandTown}/><primitive object={root} dispose={null}/>
  </>;
}
export function syncFilm(id:Shot,s:number){
  reel.s=s;
  const at=scale(s),r=archived(at);
  sync(r.id,r.t,at);
  if(id==="fund")clock.time=(s-94)*1.5;
  if(["lineup","interview","suspect","accuse","correct"].includes(id))
    clock.time=T.MathUtils.clamp((s-103)*.93,0,10.16);
}
export function Stage({id,at}:{id:Shot;at:number}){
  if(at<51||id==="ada"||id==="support"||id==="offer"||at>=172)return <Island id={id}/>;
  if(id==="fund")return <Mystery id="fund"/>;
  if(at>=98&&at<120)return <Gameplay id="interview"/>;
  return <Play id={archived(scale(at)).id}/>;
}
