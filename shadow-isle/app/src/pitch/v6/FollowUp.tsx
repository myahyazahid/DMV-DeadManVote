import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import {Group,MathUtils,PerspectiveCamera} from "three";
import {Static} from "../../world/locations";
import {MineGrid,buildMine,cellPos} from "../../world/places/mine";
import {buildCharacter} from "../../world/toon/cast";
import {pickaxe} from "../../world/toon/props";
import {animate} from "../../world/toon/rig";
import {clock} from "../timeline";

export function FollowUp(){
  const [hero,tool]=useMemo(()=>{
    const rig=buildCharacter("william",.75);
    const pick=new Group();rig.armR.add(pick);pick.position.y=-.5;pick.rotation.x=2.35;
    pickaxe(pick,[0,-.2,0],[0,Math.PI/2,0]);
    return [rig,pick] as const;
  },[]);
  useFrame(({camera},dt)=>{
    const t=clock.time,[x,z]=cellPos(2,4);
    const approach=MathUtils.smootherstep(t,0,.64),zoom=MathUtils.smootherstep(t,1.3,3);
    hero.root.position.set(x+.96,0,z+.23+(cellPos(2,5)[1]-z)*(1-approach));
    hero.root.rotation.y=-Math.PI+approach*1.34;
    tool.visible=t>=.64&&t<2.5;
    animate(hero,tool.visible?"dig":t<.64?"walk":"idle",t,dt,{phase:t*8,offset:0});
    const c=camera as PerspectiveCamera;
    c.fov=44;c.updateProjectionMatrix();
    c.position.set(x-1.72+zoom,4.39-zoom*2,z+5.12-zoom*2.25);c.lookAt(x+.4,.55,z);
  });
  return <>
    <color attach="background" args={["#ffd99f"]}/>
    <hemisphereLight args={["#fffae8","#ee9772",1.55]}/>
    <directionalLight position={[5,10,4]} color="#fff4e2" intensity={2}/>
    <Static id="mine" build={buildMine}/><MineGrid/>
    <primitive object={hero.root} dispose={null}/>
  </>;
}
