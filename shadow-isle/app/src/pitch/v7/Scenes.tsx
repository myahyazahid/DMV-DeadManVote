import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Static, buildDusty } from "../../world/locations";
import { buildCharacter, type CastId } from "../../world/toon/cast";
import { animate, type Mode } from "../../world/toon/rig";
import { butte, cloud, lanternHead, signBoard, barrel } from "../../world/toon/props";
import { ballot } from "../../world/toon/things";
import { clock } from "../timeline";
type Shot = "dawn" | "mission" | "celebrate" | "end";

const {PI,sin,cos}=Math, ease=T.MathUtils.smootherstep;
const cube=new T.BoxGeometry();
const shades=new Map<string,T.Material>();
const cache=new Map<string,ReturnType<typeof build>>();
const citizens:CastId[]=["maize","ruby","tibbs","brine","penny","button","pip","mandor","pebble","annie"];
type Point=[number,number,number];

function build(place:string){
  const root=new T.Group();
  const moves:((shot:Shot,t:number,dt:number)=>void)[]=[];
  const add=<O extends T.Object3D>(o:O,x=0,y=0,z=0,parent:T.Object3D=root)=>{
    o.position.set(x,y,z);parent.add(o);return o;
  };
  function box(w:number,h:number,d:number,x:number,y:number,z:number,color:string|T.Material,parent=root){
    if(typeof color==="string"&&!shades.has(color)) shades.set(color,new T.MeshStandardMaterial({color}));
    const mesh=add(new T.Mesh(cube,typeof color==="string"?shades.get(color):color),x,y,z,parent);
    mesh.scale.set(w,h,d);return mesh;
  }
  function actor(id:CastId){
    const rig=buildCharacter(id,.68);
    const m={phase:0,offset:0};
    add(rig.root);
    const shadow=add(new T.Mesh(new T.CircleGeometry(.63,24),new T.MeshBasicMaterial({color:"#431c0c",transparent:true,opacity:.27,depthWrite:false})),0,.026,0,rig.root);
    shadow.rotation.x=-PI/2;shadow.scale.y=.63;
    return {rig,pose(x:number,z:number,yaw:number,mode:Mode,t:number,dt:number){
      rig.root.position.set(x,0,z); rig.root.rotation.y=yaw;
      m.phase=t*(mode==="run"?13:8.5);
      animate(rig,mode,t,dt,m);
    }};
  }
  const view=(c:T.PerspectiveCamera,p:Point,q:Point,fov=42)=>{
    c.position.set(...p);c.lookAt(...q);
    if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
  };
  let camera:(c:T.PerspectiveCamera,id:Shot,t:number)=>void=()=>{};
  if(place==="street"){
    for(let i=0;i<8;i++){
      butte(root,-36+i*10,-28,6,9+sin(i*4)*3,"#bf704d","#f2b777",true);
      cloud(root,[-26+8*i,9+cos(i)*2,-19],1.25,i+3);
    }
    const flags=[-1,1].map(s=>{
      const post=add(new T.Group(),s*3.6,0,4);
      box(.14,2.35,.14,0,1.175,-.12,"#583523",post);
      const flag=add(new T.Group(),0,2.36,0,post);
      signBoard(flag,s===1?"FATWELL":"MAIZE",2.75,[0,0,0],{ink:"#fff7df",bg:s===1?"#882f22":"#197367"});
      return flag;
    });
    const crowd=citizens.map(actor);
    const hero=actor("william");
    const confetti=Array.from({length:140},(_,i)=>box(.06,.13,.026,0,0,0,["#ffce28","#fe5940","#53e6cd","#fff4bb"][i%4]));
    moves.push((id,t,dt)=>{
      const party=id==="celebrate"||id==="end";
      const u=id==="end"?t+6:t;
      hero.rig.root.visible=party;
      flags[1].position.y=2.36-(party?2.05*ease(u,.4,2.8):0);
      flags[1].rotation.z=party?-1.2*ease(u,1,3):0;
      hero.pose(-1.5+ease(u,0,9)*2,12-u*.65,PI-.22,"walk",u,dt);
      crowd.forEach((p,i)=>{
        const s=i%2?1:-1;
        const x=party?s*(2+Math.floor(i/2)*.84):s*(1.2+(i%3)*1.5);
        const z=party?6+sin(i)*2:3+(i%5)*1.62;
        p.pose(party?x:x-s*1.45*sin(t*.64+i),party?z:z-.55*t,party?-s*.6:PI+s*.6,party?"wave":i===5||i===6?"run":"walk",u+i,dt);
        if(party)p.rig.root.position.y=.21*Math.max(0,sin(4*u+i));
      });
      confetti.forEach((o,i)=>{
        o.visible=party;
        if(!party)return;
        o.position.set(6*sin(i*13)+sin(u+i),8-(u*1.51+i*.42)%8,6+4*cos(i*31));
        o.rotation.set(u*5,i+u*2,i*3);
      });
    });
    camera=(c,id,t)=>{
      if(id==="dawn"||id==="celebrate"){
        const h=ease(t,0,6);
        view(c,[-6+6*h,10-7*h,20-5*h],[0,1.64,3.5],50);
      }
      else view(c,[.6-t*.34,3.1+t*1.15,14+t*1.42],[0,2,5],49);
    };
  }else if(place==="office"){
    for(let i=-10;i<=10;i++){
      box(.52,6,.16,i*.53,2,-3.2,i%2?"#733b25":"#8c4c2f");
      box(.52,.12,10,i*.53,-.06,0,"#50291e");
    }
    for(const x of [-2.5,2.5]){
      box(1.76,2.5,.1,x,2,-3,new T.MeshBasicMaterial({color:"#547297"}));
      for(const j of [-1,0,1]){
        box(.09,2.7,.16,x+.88*j,2,-2.93,"#2e1b19");
        box(1.9,.09,.16,x,2+j*1.24,-2.93,"#2e1b19");
      }
      barrel(root,x,-1.9);
    }
    signBoard(root,"SHADOW ISLE",2.6,[0,2.93,-3]);
    box(4,.9,1.5,0,.4,0,"#583421");
    for(let j=-3;j<=3;j++)box(4.4,.125,.26,0,.89,j*.265,j%2?"#9e592b":"#b16636");
    lanternHead(root,[1.76,1.32,.34],.66);
    const lamp=add(new T.PointLight("#ffaf44",7,6),1.57,1.69,.24);
    const rusty=actor("rusty"),hero=actor("william");
    const paper=add(ballot());
    moves.push((_,t,dt)=>{
      const reach=ease(t,.5,2.5);
      lamp.intensity=5+.22*sin(t*13);
      rusty.pose(-.64,-1.26,.42,"talk",t,dt);
      hero.pose(1.38,.95,PI+.84,"idle",t,dt);
      rusty.rig.armL.rotation.x=-1.4*reach;
      paper.position.set(-.32+.91*reach,1.04+.31*sin(PI*reach),-.43+.65*reach);
      paper.rotation.set(-1.4+.97*sin(PI*reach),0,-.18);
    });
    camera=(c,_,t)=>{
      if(t<3.5)view(c,[-3.3+t*.24,2.1,3.04],[.2,1.37,0],45);
      else view(c,[-1.58,1.62,2.34-.25*(t-3.5)],[.5,1.33,.18],37);
    };
  }
  return {root,update(c:T.PerspectiveCamera,id:Shot,t:number,dt:number){
    moves.forEach(fn=>fn(id,t,dt));
    camera(c,id,t);
  }};
}

export function Scenes({id}:{id:Shot}){
  const place=id==="mission"?"office":"street";
  const stage=useMemo(()=>{
    const s=cache.get(place)??build(place);
    cache.set(place,s);
    return s;
  },[place]);
  useFrame(({camera},dt)=>stage.update(camera as T.PerspectiveCamera,id,clock.time,Math.min(.08,dt)));
  const sky=id==="end"?"#ffae69":"#ffe0ac";
  return <>
    <color attach="background" args={[sky]}/>
    <fog attach="fog" args={[sky,9,58]}/>
    <hemisphereLight args={["#fff6de","#eb8d65",1.72]}/>
    <directionalLight position={[6,8,3]} color="#ffe5b6" intensity={2.2}/>
    {place==="street"&&<Static id="dusty" build={buildDusty} copy/>}
    <primitive object={stage.root} dispose={null}/>
  </>;
}
