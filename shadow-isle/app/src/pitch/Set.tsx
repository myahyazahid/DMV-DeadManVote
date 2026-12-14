import { useMemo, useLayoutEffect } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import * as T from "three";
import { PROPS } from "../cutscene/sets";
import { Static, buildDusty } from "../world/locations";
import { buildCharacter, type CastId } from "../world/toon/cast";
import { animate, type Mode } from "../world/toon/rig";
import { lanternHead, barrel, butte, cloud as puff } from "../world/toon/props";
import { clock, usePitch, type Clip } from "./timeline";

const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos;
const ease=(t:number,a:number,b:number)=>T.MathUtils.smootherstep(t,a,b);
const mix=T.MathUtils.lerp;
const gold="#ffdc49";
type Vec=[number,number,number];
const block=new T.BoxGeometry();
const rim=new T.EdgesGeometry(block);
const line=new T.LineBasicMaterial({color:"#fff293"});
const light=new T.MeshBasicMaterial({color:gold});
const amber=new T.MeshBasicMaterial({color:"#f8ae13",transparent:true,opacity:.32,depthWrite:false});
const cached = new Map<Clip,ReturnType<typeof assemble>>();

function assemble(clip:Clip){
  const root=new T.Group();
  const frames:((t:number,dt:number)=>void)[]=[];
  const add=<O extends T.Object3D>(o:O,x=0,y=0,z=0,parent:T.Object3D=root)=>{
    parent.add(o); o.position.set(x,y,z); return o;
  };
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:string|T.Material,parent:T.Object3D=root)=>{
    const obj=add(new T.Mesh(block,typeof c==="string"?new T.MeshStandardMaterial({color:c}):c),x,y,z,parent);
    obj.scale.set(w,h,d);
    return obj;
  };
  function person(id:CastId,x:number,z:number,yaw:number,mode:(t:number)=>Mode=()=>"idle",size=1){
    const rig=buildCharacter(id,size<1?.48:.8);
    add(rig.root,x,0,z);
    rig.root.rotation.y=yaw;
    rig.root.scale.setScalar(size);
    const motion={phase:0,offset:frames.length*.37};
    frames.push((t,dt)=>animate(rig,mode(t),t,dt,motion));
    const shadow=add(new T.Mesh(new T.CircleGeometry(.61,24),new T.MeshBasicMaterial({color:"#351307",transparent:true,opacity:.28,depthWrite:false})),0,.028,0,rig.root);
    shadow.rotation.x=-pi/2;
    shadow.scale.y=.64;
    return rig;
  }
  function cipher(){
    const g=add(new T.Group());
    add(new T.Mesh(block,amber),0,0,0,g);
    add(new T.LineSegments(rim,line),0,0,0,g);
    const core=add(new T.Mesh(new T.OctahedronGeometry(.32),light),0,0,0,g);
    for(let i=0;i<8;i++) box(.095,.095,.095,(i&1?.49:-.49),(i&2?.49:-.49),(i&4?.49:-.49),light,g);
    frames.push(t=>core.rotation.set(t,2*t,0));
    return g;
  }
  const town=["arrival","standoff","voters","sunset"].includes(clip);
  const room=clip==="leak"||clip==="offer";
  const digital=!town&&!room;
  const card=add(PROPS.ballot());
  card.visible=false;
  let camera:(c:T.PerspectiveCamera,t:number)=>void=()=>{};
  const shot=(c:T.PerspectiveCamera,p:Vec,target:Vec,fov=40)=>{
    c.position.set(...p); c.lookAt(...target);
    if (c.fov!==fov) {c.fov=fov;c.updateProjectionMatrix();}
  };

  if(room){
    // Lamplit timber room, window, shutters, campaign papers and the sheriff's desk.
    for(let i=0;i<19;i++){
      box(.53,.1,12,(i-9)*.54,-.06,0,i%2?"#76432d":"#5b3125");
      box(.53,6,.13,(i-9)*.54,2,-3,i%3?"#75432d":"#5a3126");
    }
    for(const x of [-4,4]) box(.2,6,12,x,2,0,"#593221");
    for(const x of [-2.6,2.6]){
      box(1.72,2.25,.13,x,2,-2.87,new T.MeshBasicMaterial({color:"#6783a7"}));
      for(let i=-1;i<=1;i++) box(.09,2.4,.17,x+i*.83,2,-2.8,"#3d201d");
      for(let i=-1;i<=1;i++) box(1.8,.09,.17,x,2+i*1.11,-2.8,"#3d201d");
      barrel(root,x,-1.8);
    }
    for(let i=0;i<7;i++)box(4,.16,.255,0,.81,(i-3)*.26,i%2?"#ad6736":"#97532a");
    for(const x of [-1.7,1.7])for(const z of [-.68,.68])box(.19,.85,.19,x,.4,z,"#472315");
    lanternHead(root,[1.52,1.26,.34],.84);
    const lamp=add(new T.PointLight("#ffac4a",6,6),1.44,1.56,.35);
    frames.push(t=>lamp.intensity=5.4+.28*sin(t*9)+.17*sin(t*14));
    const fat=person("fatwell",-.44,-1.15,.22,t=>t<4?"idle":"talk");
    const leak=clip==="leak";
    if(leak){
      add(PROPS.box(),-.55,.89,.04);
      for(let i=0;i<4;i++){
        const p=add(PROPS.ballot(),.34+i*.14,.93+i*.023,.14);
        p.rotation.set(-pi/2,0,i*.36);
      }
      card.visible=true;
      frames.push(t=>{
        const lift=ease(t,3.7,7.6);
        fat.armR.rotation.x=-1.6*ease(t,2.2,4.2)+lift*.58;
        card.position.set(-.55+lift*.28,1.33+lift*.52,.09+lift*.38);
        card.rotation.set(-.33+lift*.29,.12*sin(t),-.14*lift);
      });
      camera=(c,t)=>{
        const u=ease(t,0,6),v=ease(t,6,11);
        shot(c,[mix(-1.9,.05,u)-v*.32,2.1+.68*(1-u)-.25*v,5.1-2.7*u-.99*v],[-.27,1.36+.49*u,.4],39);
      };
    }else{
      const detective=person("william",.65,1.34,pi+.34);
      const money=add(new T.Group());
      const coin=new T.CylinderGeometry(.14,.14,.035,24);
      const brass=new T.MeshStandardMaterial({color:"#ffca23",metalness:.38,roughness:.32,emissive:"#864208"});
      for(let i=0;i<18;i++)add(new T.Mesh(coin,brass),(i%3-1)*.275,Math.floor(i/3)*.038+.024,i%3===1?.16:0,money);
      frames.push(t=>{
        const push=ease(t,3,5.3);
        fat.armR.rotation.x=-1.4*sin(pi*ease(t,2.3,6.6));
        detective.head.rotation.x=.32*ease(t,4,6);
        money.position.set(-.5+.88*push,.89,-.48+.89*push);
      });
      camera=(c,t)=>{
        if(t<4) shot(c,[2.95-.32*t,2.04,2.5-.32*t],[-.46,1.55,-1],38);
        else if(t<7.7) shot(c,[-1.73+.1*t,1.58,.75],[.25,1,.32],39);
        else shot(c,[-2.94,1.84,1.3-.24*(t-7.7)],[-.07,1.44,0],48);
      };
    }
  }
  if(town){
    for (let i=0;i<7;i++){
      butte(root,-33+i*11,-27-(i%3)*3,5,8+sin(i*4)*4,"#b86845","#dd935f",true);
      puff(root,[-30+i*10,12+sin(i)*2,-24],1.4,i+8);
    }
    const end=clip==="sunset";
    const hero=person("william",0,6,pi,t=>clip==="arrival"&&t<8?"walk":"idle");
    if(clip==="arrival"){
      const runner=person("ruby",-1.3,-2,.14,t=>t<7?"run":"talk");
      const bird=add(new T.Group());
      const wings=[-1,1].map(side=>{
        const wing=add(new T.Group(),0,0,0,bird);
        box(.88,.055,.25,side*.44,0,0,"#4b2c21",wing).rotation.y=.22*side;
        return wing;
      });
      box(.16,.15,.55,0,0,0,"#583522",bird);
      card.visible=true;
      frames.push(t=>{
        hero.root.position.z=10-4*ease(t,0,8);
        hero.root.rotation.y=pi+.62*ease(t,6,8)-.62*ease(t,10,13);
        runner.root.position.z=-2+7*ease(t,2,7);
        runner.root.rotation.y=.16+.73*ease(t,6,8);
        runner.armL.rotation.x=-1.35*ease(t,6,8);
        hero.armR.rotation.x=-1.25*sin(pi*ease(t,8,11.8));
        const pass=ease(t,8.5,10);
        card.position.set(-1.03+.51*pass,1.14+.18*sin(pass*pi),5.69+.2*pass);
        card.rotation.y=-.79;
        card.visible=t>6.7 && t<11;
        bird.position.set(-3+1.4*t,10-.97*t,17.6-3.35*t);
        wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*sin(t*5)*.49);
      });
      camera=(c,t)=>{
        if(t<5.8)shot(c,[-3+1.4*t,12-.92*t,23-3.35*t],[0,2,0],52);
        else if(t<10.6) shot(c,[-4.65+.1*(t-6),1.83,8.3],[-.64,1.35,5.42],47);
        else { const u=ease(t,10.6,14);shot(c,[-4.19*(1-u),1.83+1.27*u,8.3+6.3*u],[0,1.72,6],47+8*u); }
      };
    }else if(clip==="standoff"){
      hero.root.position.set(-2.4,0,2); hero.root.rotation.y=pi/2;
      person("rusty",2.4,2,-pi/2);
      const weed=add(PROPS.tumbleweed());
      frames.push(t=>{weed.position.set(.3,0,6-t*1.06);weed.rotation.x=-t*2.35});
      camera=(c,t)=>{
        if(t<2.5)shot(c,[-.34-.14*t,1.54,2.23],[-2.4,1.52,2],40);
        else if(t<5)shot(c,[.28+.14*(t-2.5),1.57,2.24],[2.4,1.56,2],40);
        else shot(c,[.15,.36+.1*(t-5),9.6-.29*(t-5)],[0,1.2,2],48);
      };
    }else if(end){
      const hill=add(new T.Mesh(new T.SphereGeometry(1,48,28),new T.MeshStandardMaterial({color:"#995331"})),0,0,18);
      hill.scale.set(10,5,8);
      hero.root.position.set(0,5,18);
      camera=(c,t)=>shot(c,[-1-t*.47,6.4+.56*t,21.8+t*1.05],[0,5.5,16-t*.54],46);
    }else{
      hero.root.position.set(0,0,-2.65);
      const ids:CastId[]=["ada","ruby","tibbs","pebble","rusty","maize","marina","sol","jack","petugas","mandor","digby","birch","penny","annie","pete","moss","brine","coral","flint"];
      ids.forEach((id,i)=>{
        const x=(i%5-2)*1.68;
        const voter=person(id,x,1+Math.floor(i/5)*1.75,pi-x*.08,()=>"walk",.76);
        frames.push(t=>voter.root.position.z=3.5+Math.floor(i/5)*1.75-.22*t);
      });
      add(PROPS.box(),0,.93,-3.56);
      box(1,.96,.72,0,.45,-3.56,"#954e27");
      camera=(c,t)=>shot(c,[6*cos(t*.42),5.4+t*1.8,15-.95*t],[0,.55,3.2],58);
    }
  }

  if(digital){
    const grid=add(new T.GridHelper(60,60,"#846130","#453824"),0,-2.7,0);
    grid.rotation.y=pi/4;
    const rings=[0,1,2].map(i=>add(new T.Mesh(new T.TorusGeometry(2.25+i*.31,.012,6,100),light)));
    frames.push(t=>rings.forEach((r,i)=>r.rotation.set(1.3+.35*sin(t*.62+i),.28*cos(t+i),t*.19)));
    if (clip==="earth") {
      rings.forEach(r=>r.visible=false);
      // Layered cutaway. The grid is schematic and never reads secret coordinates.
      const soil=add(new T.Group(),0,-1.4,0);
      for(let layer=0;layer<4;layer++){
        box(6.5,.32,6.5,0,-layer*.32,0,["#8c4926","#66341d","#51251b","#361916"][layer],soil);
      }
      for(let n=0;n<=6;n++){
        box(6,.022,.018,0,.17,n-3,light,soil);
        box(.018,.022,6,n-3,.17,0,light,soil);
      }
      const ray=box(.028,.028,6,-3,.22,0,light,soil);
      frames.push(t=>{
        ray.position.x=-3+6*ease(t,1,6);
        soil.position.y=-1.4-3*ease(t,6,9);
      });
    }
    const count=clip==="earth"?36:clip==="tally"?21:clip==="compare"?2:clip==="coins"?7:5;
    const cubes=Array.from({length:count},cipher);
    const output=cipher();
    card.visible=clip==="seal";
    const papers=clip==="tally"?cubes.map(()=>add(PROPS.ballot())):[];
    const money=clip==="coins"?cubes.map(()=>add(new T.Mesh(new T.CylinderGeometry(.33,.33,.09,32),light))):[];
    frames.push(t=>{
      const merge=clip==="tally"?ease(t,5,9):clip==="seal"?ease(t,8,12):clip==="coins"?ease(t,1.1,3):clip==="compare"?ease(t,1.4,4):ease(t,6,9);
      const convert=ease(t,1.4,4.3);
      card.rotation.set(0,t*.74,t*.23);
      card.scale.setScalar(3*(1-convert));
      cubes.forEach((o,i)=>{
        const a=t*.44+tau*i/count;
        const radius=(clip==="tally"?3.05:2.15)*(1-merge);
        o.rotation.set(.54+t*.41,a,.5);
        if(clip==="earth"){
          const x=i%6-2.5,z=Math.floor(i/6)-2.5;
          o.position.set(x*(1-merge),-.8+.17*sin(t*2-i)+merge*.75,z*(1-merge));
          o.scale.setScalar(.54*(1-merge));
        }else{
          o.position.set(cos(a)*radius,sin(a)*radius*.72,.74*sin(2*a)*(1-merge));
          if(clip==="compare")o.position.set((i?1:-1)*radius,.26*sin(a),0);
          const change=clip==="tally"?ease(t,.08*i,2+i*.08):clip==="coins"?ease(t,.33,1.8):clip==="seal"?convert:1;
          o.scale.setScalar((clip==="tally"?.45:.89)*(1-merge)*change);
          const p=papers[i]??money[i];
          if(p){
            p.position.copy(o.position);
            p.scale.setScalar(1-change);
            p.rotation.set(clip==="coins"?1.13:0,a*.32,t*.46);
          }
        }
      });
      output.rotation.set(.67,t*.72,.28);
      output.scale.setScalar(1.54*merge+(clip==="seal"?convert*(1-merge):0));
    });
    camera=(c,t)=>{
      if(clip==="earth") {
        const dive=ease(t,0,5);
        shot(c,[3*sin(t*.32),11-7*dive,1.3+8*dive],[0,-1,0],50);
      } else shot(c,[1.42*sin(t*.38),.6*cos(t*.51),clip==="tally"?10.6:8.35+.58*sin(t*.8)],[0,0,0],44);
    };
  }

  // A deterministic stream of dust carries the same gold light between sets.
  const dots=new Float32Array(3*480);
  const coords=new T.BufferAttribute(dots,3);
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",coords);
  const cloud=add(new T.Points(geo,new T.PointsMaterial({color:gold,size:digital?.038:.022,transparent:true,opacity:.76})));
  cloud.frustumCulled=false;
  frames.push(t=>{
    for(let i=0;i<dots.length/3;i++){
      const a=i*2.4+t*.17;
      const r=(.4+(i%61)*.018)*(town?13:4);
      const swirl=clip==="seal"?ease(t,1.5,4)*ease(7-t,0,3):0;
      dots[i*3]=r*cos(a)*(1-swirl*.8);
      dots[i*3+1]=((i*.81+t*.25)%8-(digital?4:0))*(1-.8*swirl);
      dots[i*3+2]=r*sin(a)*(1-swirl*.8)+(town?6:0);
    }
    coords.needsUpdate=true;
  });
  return {root,town,digital,update(c:T.PerspectiveCamera,t:number,dt:number){
    frames.forEach(fn=>fn(t,dt));
    camera(c,t);
  }};
}

export function Set({clip}:{clip:Clip}){
  const stage=useMemo(()=>{
    const scene=cached.get(clip)??assemble(clip);
    cached.set(clip,scene);
    return scene;
  },[clip]);
  const c=useThree(s=>s.camera) as T.PerspectiveCamera;
  useLayoutEffect(()=>{
    const fov=c.fov;
    return ()=>{c.fov=fov;c.updateProjectionMatrix()};
  },[c]);
  useFrame((_,dt)=>stage.update(c,clip==="leak"?Math.min(10.85,clock.time):clock.time,
    usePitch.getState().paused?0:Math.min(dt,.1)));
  const sunset=clip==="sunset";
  const sky=stage.town?(sunset?"#f29761":"#ffdfac"):stage.digital?"#100e14":"#301b21";
  return <>
    <color attach="background" args={[sky]}/>
    <fog attach="fog" args={[sky,stage.town?16:6,stage.town?75:28]}/>
    <hemisphereLight args={["#fff7e9","#e7926a",stage.town?1.55:.94]}/>
    <directionalLight position={[5,9,sunset?-10:4]} color={sunset?"#ffb350":"#fff2dc"} intensity={stage.town?2.05:1.12}/>
    {stage.town && <Static id="dusty" build={buildDusty} copy/>}
    {sunset && <mesh position={[7,11,-20]}><sphereGeometry args={[3.1,40,24]}/><meshBasicMaterial color="#fff4a2" fog={false}/></mesh>}
    <primitive object={stage.root} dispose={null}/>
  </>;
}
