import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera } from "three";
import { Static, buildDusty, buildValley, NPCS } from "../world/locations";
import { buildCharacter, type CastId } from "../world/toon/cast";
import { animate, type Mode } from "../world/toon/rig";
import { useGame } from "../game/store";
import { clock } from "./timeline";
type PlayId = "walk" | "interview" | "bribe" | "vote" | "file";

function actor(who:CastId){
  const rig=buildCharacter(who,.75);
  const motion={phase:0,offset:0};
  return {rig,pose(x:number,z:number,yaw:number,mode:Mode,t:number,dt:number){
    rig.root.position.set(x,0,z);
    rig.root.rotation.y=yaw;
    animate(rig,mode,t,dt,motion);
  }};
}

export function Gameplay({id}:{id:PlayId}){
  const hero=useMemo(()=>actor("william"),[]);
  const cast=useMemo(()=>NPCS.map(n=>actor(n.who)),[]);
  const valley=id==="interview", night=valley||id==="bribe";
  const sky=night?"#644864":"#ffd99f";
  useFrame(({camera},dt)=>{
    const t=clock.time;
    const c=camera as PerspectiveCamera;
    const fov=44;
    if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
    const walk=MathUtils.smootherstep(t,0,3.4);
    if(valley){
      const suspect=Math.min(2,Math.floor(t/3.4));
      const x=4+2*suspect;
      const slide=MathUtils.smootherstep(t%3.4,0,.85);
      const heroX=x-(suspect>0?2*(1-slide):0);
      hero.pose(heroX,-3.6,Math.PI,slide<1&&t<10?"walk":"idle",t,dt);
      const nervous=useGame.getState().known.clues[suspect]?.nervous;
      cast.forEach((a,i)=>a.pose(4+i*2,-6.2,.12,i===suspect?(nervous?"nervous":"talk"):"idle",t+i,dt));
      camera.position.set(heroX+2.2,2.3,-1);
      camera.lookAt(heroX-.25,1.43,-5.3);
    }else{
      const x=id==="bribe"?8:1.8;
      const z=id==="walk"?9-5*walk:1.2;
      hero.pose(x,z,Math.PI,id==="walk"&&walk<1?"walk":"idle",t,dt);
      camera.position.set(id==="bribe"?4.75:x+.6,2.95,z+6.6);
      camera.lookAt(x,1.6,z-1.9);
    }
  });
  return <>
    <color attach="background" args={[sky]}/><fog attach="fog" args={[sky,14,60]}/>
    <hemisphereLight args={[night?"#c8d5ff":"#fffae8","#ee9772",1.55]}/>
    <directionalLight position={[5,10,4]} color={night?"#ffbb88":"#fff4e2"} intensity={2}/>
    {valley?
      <Static id="valley" build={buildValley}/>:<Static id="dusty" build={buildDusty}/>}
    <primitive object={hero.rig.root} dispose={null}/>
    {valley&&cast.map((a,i)=><primitive key={i} object={a.rig.root} dispose={null}/>)}
  </>;
}
