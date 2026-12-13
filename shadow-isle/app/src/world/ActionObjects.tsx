import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group,Mesh,MeshStandardMaterial, SphereGeometry } from "three";
import { performanceState } from "./actions";
import { playerPos } from "./store";
import { since } from "./fx";

export function ForgeWork() {
  const tip=useRef<Group>(null);
  const metal=useRef<Mesh>(null);
  useFrame((_,dt)=>{
    const a=performanceState.current;
    const hits=a?.pose==="forge"?a.hits:0;
    const k=1-Math.exp(-18*dt);
    tip.current!.rotation.z+=(-hits*.31-tip.current!.rotation.z)*k;
    metal.current!.scale.y+=(1-hits*.19-metal.current!.scale.y)*k;
  });
  return <group position={[13.7,.978,10.1]}>
    <mesh ref={metal}><boxGeometry args={[.42,.11,.14]}/><meshStandardMaterial color="#ff9f36" emissive="#aa3210"/></mesh>
    <group ref={tip} position={[-.2,0,0]}>
      <mesh position={[-.125,0,0]}><boxGeometry args={[.27,.095,.14]}/><meshStandardMaterial color="#d25920"/></mesh>
    </group>
  </group>;
}

export function Canary() {
  const bird=useRef<Group>(null);
  useFrame(({clock})=>{
    const u=since("canary");
    bird.current!.position.y=1.64+(u<1.4?.145*Math.abs(Math.sin(7*u)):0);
    bird.current!.rotation.y=(u<1.4?.8:.21)*Math.sin(clock.elapsedTime*3);
  });
  return <group ref={bird} position={[-5.7,1.64,-6.6]}>
    <mesh><sphereGeometry args={[.11,12,9]}/><meshStandardMaterial color="#ffcc25"/></mesh>
    <mesh position={[0,.089,.056]}><sphereGeometry args={[.084,12,8]}/><meshStandardMaterial color="#ffe84a"/></mesh>
    <mesh position={[0,.09,.152]} rotation-x={Math.PI/2}><coneGeometry args={[.042,.092,6]}/><meshStandardMaterial color="#fa7728"/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*.045,.116,.118]}><sphereGeometry args={[.014,6,5]}/><meshBasicMaterial color="#281918"/></mesh>)}
  </group>;
}

export function TossArc(){
  const mesh=useRef<Mesh<SphereGeometry,MeshStandardMaterial>>(null);
  useFrame(()=>{
    const a=performanceState.current;
    const o=mesh.current!;
    o.visible=false;
    if(!a || !["well","skip-stone","cans"].includes(a.id))return;
    const elapsed=a.time-(a.id==="cans"?a.contact-.25:a.contact);
    if(elapsed<0)return;
    const stone=a.id==="skip-stone";
    const time=elapsed/(stone?.26:a.id==="well"?.42:.25);
    if(time>(stone?4:1))return;
    const u=Math.min(1,time);
    const x=stone?18.6:a.id==="well"?0:-18;
    const z=stone?3.8:a.id==="well"?0:14.2;
    const hop=Math.max(0,time-1);
    o.visible=true;
    o.position.set(playerPos.x*(1-u)+x*u+1.5*hop,
      (playerPos.y+1.35)*(1-u)+(a.id==="cans"?1.2*u:0)+.95*Math.abs(Math.sin(Math.PI*time))/(1+hop),
      playerPos.z*(1-u)+z*u+.4*hop);
    o.rotation.x=elapsed*18;
    o.scale.y=a.id==="well"?.21:.8;
    o.material.color.set(a.id==="well"?"#ffd055":"#644c42");
  });
  return <mesh ref={mesh} visible={false}><sphereGeometry args={[.095,12,8]}/><meshStandardMaterial/></mesh>;
}
