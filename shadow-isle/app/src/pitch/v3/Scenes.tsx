import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Static, buildDusty } from "../../world/locations";
import { buildCharacter, buildBallotBox, type CastId } from "../../world/toon/cast";
import { animate, type Mode } from "../../world/toon/rig";
import { butte, cloud, lanternHead, signBoard, barrel } from "../../world/toon/props";
import { ballot, gravestone, firepit } from "../../world/toon/things";
import { clock } from "../timeline";
import type { Shot } from "./story";

const {PI,sin,cos}=Math, ease=T.MathUtils.smootherstep;
const cube=new T.BoxGeometry(), edges=new T.EdgesGeometry(cube);
const glow=new T.MeshBasicMaterial({color:"#ffdf44"});
const gold=new T.LineBasicMaterial({color:"#fff084"});
const shades=new Map<string,T.Material>();
const cache=new Map<string,ReturnType<typeof build>>();
const inStreet=["dawn","campaign","celebrate","end","title"];
const inOffice=["swap","ledger","spy","sealed","mission","order"];
const dark=["swap","spy","sealed","order","burn","grave","title"];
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
  const paper=add(ballot());
  paper.visible=false;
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
        p.rig.root.visible=id!=="campaign"||i===2||i===4;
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
      }else if(id==="campaign")view(c,[1.5+t*.4,3.2,10-t*.44],[3.6,2.3,4],39);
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
    const fat=actor("fatwell"),jack=actor("jack"),rusty=actor("rusty"),hero=actor("william");
    const old=add(buildBallotBox()),fake=add(buildBallotBox());
    const book=add(new T.Group(),-.12,1.01,.16);
    book.rotation.x=-.16;
    box(1.94,.08,1.08,0,0,0,"#492120",book);
    for(const s of [-1,1]){
      box(.89,.075,1,s*.46,.07,0,"#ffe6ad",book).rotation.z=s*.08;
      for(let i=0;i<6;i++)box(.64-.12*(i%2),.012,.021,s*.48,.116,-.35+.14*i,"#693b25",book).rotation.z=s*.08;
    }
    const pouch=add(new T.Group());
    for(let i=0;i<15;i++)add(new T.Mesh(new T.CylinderGeometry(.126,.126,.038,20),glow),.27*(i%3-1),.02+.04*Math.floor(i/3),.13*(i%2),pouch);
    moves.push((id,t,dt)=>{
      const swap=id==="swap", mission=id==="mission",order=id==="order",ledger=id==="ledger";
      const reach=ease(t,.5,2.5);
      lamp.intensity=5+.22*sin(t*13);
      fat.rig.root.visible=!swap&&!mission&&!ledger;
      rusty.rig.root.visible=mission||ledger;
      hero.rig.root.visible=mission;
      jack.rig.root.visible=swap||order;
      old.visible=fake.visible=swap;
      book.visible=!swap&&!mission&&!order;
      pouch.visible=order;
      paper.visible=mission;
      fat.pose(-.32,-1.25,.21,order?"talk":"idle",t,dt);
      fat.rig.head.rotation.x=.32+.12*sin(t*1.23);
      rusty.pose(-.64,-1.26,.42,"talk",t,dt);
      hero.pose(1.38,.95,PI+.84,"idle",t,dt);
      jack.pose(swap?-1.32+reach*1.66:1.35,swap?-1.22:.87,swap?.1:PI+.93,swap?"walk":"nervous",t,dt);
      old.position.set(.06+1.37*ease(t,1.55,3.65),.96+.5*sin(PI*ease(t,1.55,3.65)),-.15);
      fake.position.set(-1.68+1.72*ease(t,1.9,3.8),1.42-.46*ease(t,1.9,3.8),-.14);
      jack.rig.armR.rotation.x=-1.4*sin(PI*ease(t,.65,3.96));
      rusty.rig.armL.rotation.x=-1.4*reach;
      paper.position.set(-.32+.91*reach,1.04+.31*sin(PI*reach),-.43+.65*reach);
      paper.rotation.set(-1.4+.97*sin(PI*reach),0,-.18);
      pouch.position.set(-.5+1.42*ease(t,2,5),.96,.48);
      if(order)fat.rig.armL.rotation.x=-1.43*sin(PI*ease(t,1.7,5));
    });
    camera=(c,id,t)=>{
      if(id==="swap")view(c,[-1.54+t*.61,2.52,4.62-.45*t],[0,1.37,0],44);
      else if(id==="mission"||id==="order"){
        if(t<3.5)view(c,[-3.3+t*.24,2.1,3.04],[.2,1.37,0],45);
        else view(c,[-1.58,1.62,2.34-.25*(t-3.5)],[.5,1.33,.18],37);
      }else if(id==="ledger")view(c,[.48,4.8-t*.32,2.5-t*.19],[0,1.16,0],44);
      else view(c,[.8-.16*t,1.81,2.75-.16*t],[-.42,1.57,-.8],37);
    };
  }else if(place==="yard"){
    box(50,.18,50,0,-.12,0,"#6c4936");
    for(let i=-6;i<=6;i++)gravestone(root,i*1.65,-1.2-Math.abs(i%2),Math.abs(i));
    for(let i=-4;i<5;i++)butte(root,6*i,-15,4,4+2*sin(i),"#62484d","#906356",true);
    signBoard(root,"ELI COLE   1892",1.44,[0,.6,-.98]);
    const fire=add(new T.Group(),0,0,3.4);
    const moon=add(new T.PointLight("#adc4ff",5,7),0,2.1,.65);
    const sparks=Array.from({length:42},()=>box(.022,.04,.022,0,0,0,glow));
    firepit(fire,0,0);
    const heat=add(new T.PointLight("#ff7928",12,7),0,1.4,3.36);
    const flames=Array.from({length:18},(_,i)=>add(new T.Mesh(new T.ConeGeometry(.15,.86,9),
      new T.MeshBasicMaterial({color:i%2?"#ff8923":"#ffdb54"})),.44*cos(i),.64,.39*sin(i),fire));
    moves.push((id,t)=>{
      const burn=id==="burn";
      fire.visible=heat.visible=paper.visible=burn;
      moon.visible=!burn;
      sparks.forEach((o,i)=>{
        const height=(t*1.5+i*.07)%3;
        o.visible=burn;
        o.position.set(.4*sin(i*3+t)+height*.14,height,3.5+.18*sin(i*1.8));
        o.scale.setScalar(.03*(1-height/3));
      });
      heat.intensity=11+sin(t*17);
      paper.position.set(.35*sin(t*3),2.4-2.2*ease(t,.4,3.6),3.55);
      paper.rotation.set(t*.72,t*.45,t*.5);
      flames.forEach((o,i)=>{o.scale.y=1.16+.56*sin(i+t*9);o.rotation.z=.3*sin(t*7+i)});
    });
    camera=(c,id,t)=>id==="burn"?view(c,[1.45-t*.46,1.62,7.28-.26*t],[0,1.15,3.4]):
      view(c,[-1.98+.56*t,1.16,3.4-t*.34],[0,.7,-1.1],34);
  }else{
    const grid=add(new T.GridHelper(64,64,"#87542d","#403229"),0,-2.7,0);
    grid.rotation.y=PI/4;
    const nodes=Array.from({length:3},()=>{
      const node=add(new T.Group());
      const sheet=add(ballot(),0,0,0,node);
      const seal=add(new T.Group(),0,0,0,node);
      add(new T.Mesh(cube,new T.MeshBasicMaterial({color:"#ffc319",transparent:true,opacity:.27})),0,0,0,seal);
      add(new T.LineSegments(edges,gold),0,0,0,seal);
      add(new T.Mesh(new T.OctahedronGeometry(.31),glow),0,0,0,seal);
      return {node,seal,sheet};
    });
    const links=[-1,1].map(s=>box(2.87,.025,.025,1.43*s,0,0,glow));
    const dust=Array.from({length:140},(_,i)=>box(.016,.016,.016,sin(i)*6,cos(i*23)*4,-2-3*cos(i),glow));
    moves.push((id,t)=>{
      const chain=id==="chain";
      const lock=id==="example"?0:id==="lock"?ease(t,0,2):1;
      const sum=id==="sum"?ease(t,1,4):id==="open"?1:0;
      nodes.forEach(({node,seal,sheet},i)=>{
        const x=(i-1)*2.87;
        node.position.set(x*(1-sum),.09*sin(t*2+i),0);
        sheet.scale.setScalar(1.82*(1-lock));
        seal.scale.setScalar(lock*(1+sum*.45)*(id==="open"?1-ease(t,0,1):1));
        seal.rotation.set(.4,t*.86+i,.63);
        node.visible=(!chain || t>i*.87)&&(!sum||sum<1||i===1);
      });
      links.forEach((o,i)=>o.visible=(chain&&t>(i+1)*.87)||(id==="sum"&&sum<.6));
      dust.forEach((o,i)=>o.position.y=4-((i*2.11+t*.28)%8));
    });
    camera=(c,id,t)=>view(c,[0,.25,id==="chain"?12-t*.53:10.6],[0,0,0],42);
  }
  return {root,update(c:T.PerspectiveCamera,id:Shot,t:number,dt:number){
    moves.forEach(fn=>fn(id,t,dt));
    camera(c,id,t);
  }};
}

export function Scenes({id}:{id:Shot}){
  const place=inStreet.includes(id)?"street":inOffice.includes(id)?"office":
    id==="burn"||id==="grave"?"yard":"data";
  const stage=useMemo(()=>{
    const s=cache.get(place)??build(place);
    cache.set(place,s);
    return s;
  },[place]);
  useFrame(({camera},dt)=>stage.update(camera as T.PerspectiveCamera,id,clock.time,Math.min(.08,dt)));
  const night=dark.includes(id);
  const sky=place==="data"?"#0d1018":night?"#27203d":id==="end"?"#ffae69":"#ffe0ac";
  return <>
    <color attach="background" args={[sky]}/>
    <fog attach="fog" args={[sky,place==="data"?5:9,place==="data"?26:58]}/>
    <hemisphereLight args={[night?"#979ffc":"#fff6de","#eb8d65",night?.69:1.72]}/>
    <directionalLight position={[6,8,3]} color={night?"#a6bdff":"#ffe5b6"} intensity={night?.95:2.2}/>
    {place==="street"&&<Static id="dusty" build={buildDusty} copy/>}
    <primitive object={stage.root} dispose={null}/>
  </>;
}
