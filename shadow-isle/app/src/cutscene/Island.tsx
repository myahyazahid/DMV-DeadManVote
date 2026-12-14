import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {LOCATION_DEFS,Static,buildValley} from "../world/locations";
import {buildBallotBox,buildCharacter,type CastId} from "../world/toon/cast";
import {animate,type Mode} from "../world/toon/rig";
import {Daylight,palette} from "../world/Daylight";
import {blocked} from "../world/ground";
import type {Shot} from "../pitch/v9/story";
const {smootherstep:ease,lerp}=T.MathUtils;
const {sin,PI}=Math;
const cast=["william","petugas","jack","ada","fatwell","maize","ruby","tibbs","penny","pip","rusty","pebble"] as const;
type Point=[number,number,number];
type Place="pier"|"valley"|"dusty";
type Pair=[number,number];

// Sample whole paths, including between rendered frames. If scenery changes,
// stop at the last safe point and switch to idle instead of walking into it.
function track(place:Place,from:Pair,to:Pair){
  const [x,z]=from,dx=to[0]-x,dz=to[1]-z;
  const count=Math.ceil(Math.hypot(dx,dz)/.05);
  let limit=1;
  for(let i=0;i<=count;i++){
    if(blocked(x+dx*i/count,z+dz*i/count,LOCATION_DEFS[place])){
      limit=Math.max(0,(i-1)/count);
      if(import.meta.env.DEV)console.warn("V9 shortened path",place,from,to,limit);
      break;
    }
  }
  return {x,z,dx,dz,limit};
}
const routes={
  street:track("dusty",[1.95,8],[1.95,2.55]),
  clerk:track("dusty",[1.87,3.1],[1.87,.78]),
  escape:track("dusty",[2,-.4],[6.05,-.4]),
  ruby:track("dusty",[-1.65,2.1],[.48,2.1]),
  pip:track("dusty",[5.8,2.1],[3.6,2.1]),
  leave:track("dusty",[8.6,2.6],[10.6,2.6]),
  second:track("valley",[4,-3.6],[6,-3.6]),
  third:track("valley",[6,-3.6],[8,-3.6]),
};
function createSet(game:boolean){
  const root=new T.Group();
  const actors=cast.map(name=>{
    const rig=buildCharacter(name,.72);
    root.add(rig.root);
    const shade=new T.Mesh(new T.CircleGeometry(.62,22),new T.MeshBasicMaterial({color:"#491f15",transparent:true,opacity:.29,depthWrite:false}));
    shade.rotation.x=-PI/2;shade.position.y=.041;rig.root.add(shade);
    return {rig,motion:{phase:0,offset:0}};
  });
  const boxes=[buildBallotBox(),buildBallotBox()];
  boxes.forEach(b=>{root.add(b);b.scale.setScalar(1.4)});
  const coin=new T.Mesh(new T.CylinderGeometry(.29,.29,.11,24),new T.MeshStandardMaterial({color:"#ffcd27",emissive:"#bd6900"}));
  root.add(coin);
  // Match the transform used by gravestone() in the west cemetery.
  const stone=new T.Group(),x=-31,z=4.5;
  stone.position.set(x,0,z);
  stone.rotation.set(.05*sin(x*3),.2*sin(z*2),.07*sin(x+z));
  const plaque=document.createElement("canvas");
  plaque.width=768;plaque.height=432;
  const ctx=plaque.getContext("2d")!;
  ctx.fillStyle="#352920";ctx.fillRect(0,0,768,432);
  ctx.strokeStyle="#d6b47e";ctx.lineWidth=9;ctx.strokeRect(15,15,738,402);
  ctx.textAlign="center";ctx.fillStyle="#ffe7b2";
  ctx.font="bold 112px Georgia";ctx.fillText("EZRA PIKE",384,184,690);
  ctx.fillRect(155,231,458,5);
  ctx.font="bold 78px Georgia";ctx.fillText(game?"REST IN PEACE":"DIED 1871",384,340,680);
  const map=new T.CanvasTexture(plaque);
  map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(.68,.383),new T.MeshBasicMaterial({map}));
  plate.position.set(0,.54,.14);
  stone.add(plate);root.add(stone);
  return {actors,boxes,root,coin,stone};
}
const sets = new Map<boolean,ReturnType<typeof createSet>>();
export function Island({id,seconds,game=false,speaking}:{id:Shot;seconds:()=>number;game?:boolean;speaking?:CastId}){
  const {root,actors,boxes,coin,stone}=useMemo(()=>{
    if(!sets.has(game))sets.set(game,createSet(game));
    return sets.get(game)!;
  },[game]);
  const night=id==="swap"||id==="map"||id==="ada"||id==="offer";
  const dusk=id==="sunset"||id==="end"||id==="title";
  const interview=["question","lineup","interview","suspect","accuse","correct"].includes(id);
  const place:Place=id==="pier"?"pier":id==="valley"||interview?"valley":"dusty";
  const time=night||interview&&id!=="question"?"night":dusk?"sunset":id==="pier"?"morning":"day";
  const def=LOCATION_DEFS[place];
  const env=useMemo(()=>palette(place,def,time,1),[place,def,time]);
  useFrame(({camera},dt)=>{
    const s=seconds(),c=camera as T.PerspectiveCamera;
    const view=(from:Point,to:Point,fov=42)=>{
      // Preserve the wide shot on smaller game windows as William enters from the right.
      if(game && (id==="grave" || id==="william")){
        const narrow = 1-ease(c.aspect,.8,16/9);
        fov += 20*narrow*ease(s,18,23);
      }
      c.position.set(...from);c.lookAt(...to);c.fov=fov;c.updateProjectionMatrix();
    };
    function actor(name:CastId,x:number,z:number,yaw:number,mode:Mode="idle"){
      const i=cast.findIndex(n=>n===name),{rig,motion}=actors[i];
      rig.root.visible=true;rig.root.position.set(x,interview&&name!=="william" ? .05 : def.land.at(x,z),z);rig.root.rotation.y=yaw;
      animate(rig,speaking===name&&mode==="idle"?"talk":mode,s+i,Math.min(dt,.08),motion);
    }
    actors.forEach(({rig})=>rig.root.visible=false);
    boxes.forEach(b=>b.visible=false);
    coin.visible=false;
    stone.visible=place==="dusty";
    function travel(who:CastId,path:typeof routes.street,start:number,end:number,yaw:number,mode:"walk"|"run"="walk"){
      const p=T.MathUtils.clamp((s-start)/(end-start),0,path.limit);
      const moving=p>0&&p<path.limit;
      const x=path.x+p*path.dx;
      actor(who,x,path.z+p*path.dz,moving?Math.atan2(path.dx,path.dz):yaw,moving?mode:"idle");
      return x;
    }
    if(place==="pier"){
      view([-4-s*2,9-s*.94,29-s*2.5],[0,2.2,3],46);
    }else if(id==="valley"){
      const t=s-3;
      view([-19+3*t,10-t,23-2*t],[-4,1,1],48);
    }else if(interview){
      const t=id==="question"?s-28:s-103;
      const n=id==="question"?0:t>=7.32?2:t>=3.66?1:0;
      const x=n===0?4:travel("william",n===1?routes.second:routes.third,n===1?106.66:110.32,n===1?107.57:111.23,PI);
      if(!n)actor("william",4,-3.6,PI);
      (["rusty","ruby","pebble","tibbs"] as const).forEach((name,i)=>
        actor(name,4+2*i,-6.2,.12,i===n&&t>=0?(i===2?"nervous":"talk"):"idle"));
      view([x+2.35,2.32,-.52],[x-.12,1.36,-5.3],43);
    }else if(id==="grave"||id==="william"){
      const pull=ease(s,18,23);
      actor("william",-29.55,5.95,-2.36);
      view([-30.87-1.05*pull,1.06+1.1*pull,6.88+2.65*pull],[-31+.12*pull,.57+.6*pull,4.6+.64*pull],39);
    }else if(s<50||s>=172){
      const ending=s>=172,fly=ending?ease(s,172,181):1-ease(s,6,11.8);
      const pan=ending?0:ease(s,25,50);
      travel("william",routes.street,6,10.6,PI);
      if(!ending&&id!=="lead"){
        actor("ruby",-2.8,2.5,1.18,"talk");
        actor("maize",-4.25,2.1,1.4);
        actor("pip",4.1,3.4,-1.26,"talk");
        actor("penny",5.48,3,-1.35);
      }
      if(id==="lead"){
        actor("petugas",3.1,.1,-.65,"talk");
        boxes[0].visible=true;boxes[0].position.set(2.94,.02,1.15);
        view([4.42-.32*(s-25),1.75,5],[2.54,1,1.21],39);
      }else view([2.62+fly*(ending?-20:15)+pan*5,2.65+fly*19+pan*3,7.15+fly*24+pan*4],
        [1.25,1.9,-1.8],46);
    }else if(id==="clerk"||id==="ada"){
      const ada=id==="ada",t=s-(ada?92:50),p=ease(t,0,1.85);
      travel("william",routes.clerk,ada?92:50,ada?93.85:51.85,PI-.9);
      actor(ada?"ada":"petugas",3.02,-.42,-.64,speaking==="william"?"idle":"talk");
      if(!ada){boxes[0].visible=true;boxes[0].position.set(2.59,.02,.84)}
      view([4.2-.31*t,2.05,6.7-p*2],[2.27,1.18,.2],38);
    }else if(s<62){
      const take=ease(s,54,55.5),run=T.MathUtils.clamp((s-55.6)/2.55,0,1);
      const x=travel("jack",routes.escape,55.6,58.15,PI/2,"run");
      boxes.forEach(b=>b.visible=true);
      boxes[0].position.set(x-.9*(1-take),.07+take*(.53+(run>0&&run<1?.055*sin(s*13):0)),.39);
      boxes[1].position.set(3.25-2.15*take,.04+.26*sin(PI*take),.38);
      view([x+1.6-2*take,1.84,4.45+run*.7],[x-.2,1.03,.3],39);
    }else if(id==="support"){
      const p=ease(s,120,125);
      actor("maize",2,0,0,"wave");
      travel("ruby",routes.ruby,120,122.2,2.1);
      travel("pip",routes.pip,120,122.2,-2);
      view([2.4-1.3*p,2.55,9-p*1.3],[2,1.07,0]);
    }else{
      const a=ease(s,126,128),b=ease(s,128,130);
      actor("fatwell",6.64,2.6,.72,"nervous");
      const jack=travel("jack",routes.leave,128,129.7,s<128?-.78:PI/2,"run");
      coin.visible=true;coin.rotation.set(1.35,s,0);
      coin.position.set(lerp(7.18,jack-.25,a),1+.55*sin(a*PI),3.21);
      view([8+2*b,1.86,7.22],[7.7+b*2,1.14,2.6],39);
    }
  });
  return <>
    <fog attach="fog" args={[env.sky[1],env.fog[0],env.fog[1]]}/>
    <Daylight key={place+time} env={env} time={time} film={false} lite/>
    <hemisphereLight args={["#fff5e4","#f8b089",night||interview?1.42:.87]}/>
    <directionalLight position={[4,6,8]} color="#ffe1b6" intensity={night||interview?1.32:.67}/>
    {/* Valley.Scene includes its own four NPCs. Only the staged actors belong on this deck. */}
    {interview?<Static id="valley" build={buildValley}/>:<def.Scene/>}
    <primitive object={root} dispose={null}/>
  </>;
}
