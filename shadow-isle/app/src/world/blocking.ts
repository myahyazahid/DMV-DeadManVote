import type { Camera, Group, Vector3 } from "three";
import type { LocationDef } from "./locations";
import type { Act } from "./actions";
import { ease } from "./toon/geo";
import { since } from "./fx";
import { blocked } from "./ground";
import { angleDelta, damp } from "./movement";

export function swingAngle(t:number) {
  const u=since("willow-swing");
  return Math.sin(t*1.4)*.05+(u<9?Math.sin(u*2.4)*.65*(1-u/9):0);
}
const marks:Record<string, [number,number,number,number?]>={
  well:[0,-1.52,0],feed:[-16,6.95,Math.PI], "pier-end":[0,10.55,0], "wreck-name":[54,-5.78,0],
  "hay-dusty":[-18.1,17.86,Math.PI], "crystal-song":[49,-22.1,Math.PI],
  "bones-sign":[48,48.55,Math.PI], "water-tower":[18.86,19.91,Math.PI/2],
  "rest-bench":[9,8.44,Math.PI,.1], piano:[13.1,-7.08,Math.PI,.08],
  sandcastle:[-49.4,-2.94,Math.PI], bottle:[18.6,-.16,0],
  scarecrow:[-23,-1.1,Math.PI], bridge:[4,13.55,Math.PI/2,.14],
  bouquet:[-14.2,7.68,Math.PI], bees:[-3,20.24,Math.PI],
  "scope-coyote":[-56.42,-38.24,.6], telescope:[-17.34,-3.32,.2],
  assay:[21.5,-1.13,Math.PI],mill:[-22,-7.49,Math.PI],
  sheriff:[-8,-2.86,Math.PI],saloon:[8,-2.86,Math.PI],townhall:[0,-4.86,Math.PI],
  cans:[-18,10.6,0],"skip-stone":[17.2,3.4,1.32],
  anvil:[14,9.13,0],notices:[-7.37,2.26,-2.52],store:[-7.31,5,-Math.PI/2],
  bank:[17.8,-3.8,Math.PI],hotel:[26.6,-3.92,Math.PI], bait:[14.5,-10.45,Math.PI],
  loft:[-9,-11.58,Math.PI],gazette:[-18,-3.16,Math.PI],water:[0,-1.46,0],
  bell:[-22.55,-3.35,Math.PI], fish:[.6,9.4,Math.PI/2],
  "forest-stump":[-9,-47.6,0,.15],hammock:[-54.4,-8.6,.5,1.24],
  "lake-feet":[59.86,13.7,1.22,-.14],"springs-dip":[-50.52,34.38,-2.17,-.19],
  swing:[53.2,-45.2,0,.31],canary:[-6.2,-5.6,Math.PI],
  "fern-pond":[4,-61.5,Math.PI], "oasis-drink":[-53.2,32,-.87],
};
export function stageAction(a:Act,g:Group,start:Vector3,def:LocationDef,dt:number,clock:number) {
  const {id,time,duration}=a;
  const w=ease(0,.39,time)*(1-ease(duration-.34,duration,time));
  const mark=marks[id]??(id==="pan"?[a.x-.55,a.z,-Math.PI/2]:
    id==="seal"?[a.x+1.91,a.z-.46,-1.335]:
    id==="street"?[a.x,a.z+(a.pose==="wagon"?2.11:1.82),Math.PI]:undefined);
  const reach=a.pose==="warm" || a.pose==="listen" ? 1.55 : a.pose==="tree" || a.pose==="mourn" ? 1.28 : .93;
  const yaw=mark?.[2]??Math.atan2(a.x-start.x,a.z-start.z);
  g.rotation.y+=angleDelta(yaw-g.rotation.y)*damp(16,dt);
  let x=mark?.[0]??a.x-Math.sin(yaw)*reach;
  let z=mark?.[1]??a.z-Math.cos(yaw)*reach;
  let lift=mark?.[3]??0;
  if(!mark && (blocked(x,z,def,start.y)||Math.hypot(x-start.x,z-start.z)>1.35)) {
    x=start.x;z=start.z;
  }
  if(id==="swing"){
    const angle=swingAngle(clock);
    z-=4.1*Math.sin(angle);
    lift+=4.1*(1-Math.cos(angle));
  }
  if(id==="hammock"){
    x+=.97*Math.sin(.5);
    z+=.97*Math.cos(.5);
  }
  const grounded=id==="swing"?def.land.at(x,mark![1]):mark || !def.water?.(x,z) ? def.land.at(x,z) : start.y;
  const y=grounded+lift;
  g.position.set(start.x+(x-start.x)*w,start.y+(y-start.y)*w,start.z+(z-start.z)*w);
  return w;
}

// Offsets from the actor, in world coordinates. Keep roofs and tall props out of the shot.
// Last two values shift the point of interest towards the object.
const shots:Record<string,[number,number,number,number?,number?]>={
  anvil:[-3.35,2.16,.49,-.18,.91], water:[-3.6,2.1,-1.4,0,.57],
  piano:[-2.6,2.18,1.6,0,-.33], "rest-bench":[-2.5,1.7,-2.8],
  bell:[-.42,2.03,4.3,0,-.48], "water-tower":[-1.52,1.96,3.35,.61,0],
  notices:[3.13,2.1,-.6,-.53,-.55], gazette:[3.25,2.1,1.73],
  street:[4.2,2.53,-.54,0,-1.12],seal:[-1.24,1.52,-3.76,-.96,.2],well:[-3.42,2.25,-1.68,0,.73],
  mill:[3.4,2.3,-.2,0,-.66],bouquet:[2.99,1.59,-.71,0,-.32],feed:[-3.1,2.03,1.51,0,-.62], fish:[2.4,2.42,-3.54,.82,0],
  "pier-end":[-2.85,2.05,-2.24,0,.34], bottle:[-3.16,1.58,-1.1],
  "wreck-name":[-2.85,2.2,-2.2,0,.33], hammock:[-3.4,1.57,1.1,-.37,-.78],
  "forest-stump":[-3,1.55,1.42], mushroom:[-2.12,2.2,2.36,0,-.4],
  "lake-feet":[2.65,1.52,-2.66], "springs-dip":[-3.21,1.58,.4],
  swing:[-1.55,1.6,4.32], scarecrow:[2.85,3.1,1.18,0,-.38],
  bridge:[3.14,2.48,2], "crystal-song":[2.1,1.8,1.6,0,-.36],
  "oasis-drink":[-2.8,1.51,-1.6], pan:[-.8,1.6,-3.1,-.5,0],
  "fern-pond":[2.8,1.62,1.2,0,-.46], cans:[-3,2.05,-2.61,0,1.5],
  "hay-dusty":[2.9,2,1,0,-.38], sandcastle:[2.72,1.86,1.75,0,-.65],
  "skip-stone":[-1.45,1.83,3.41,1.02,0], canary:[2.5,1.98,1.6,0,-.45],
};

export function frameAction(camera:Camera,g:Group,a:Act,reduced:boolean) {
  const k=ease(0,.39,a.time)*(1-ease(a.duration-.34,a.duration,a.time));
  if(k<=0 || (reduced && g.visible)) return;
  const p=g.position;
  const yaw=g.rotation.y;
  const side=a.pose==="knock"?.86:a.pose==="tree"?1.19:1.64;
  const [dx,h,dz,tx,tz]=shots[a.id]??[-3.75*Math.sin(yaw+side),1.96,-3.75*Math.cos(yaw+side)];
  const weight=reduced?1:k;
  const previous=camera.getWorldDirection(g.position.clone()).multiplyScalar(3.5).add(camera.position);
  const focus=p.clone();
  focus.x+=tx??Math.sin(yaw)*.35;
  focus.z+=tz??Math.cos(yaw)*.35;
  focus.y+=a.pose==="sleep"?.12:a.pose==="bell"?1.59:a.pose==="feet"?.83:1.13;
  camera.position.x+=(p.x+dx-camera.position.x)*weight;
  camera.position.y+=(p.y+h-camera.position.y)*weight;
  camera.position.z+=(p.z+dz-camera.position.z)*weight;
  camera.lookAt(previous.lerp(focus,weight));
  if(weight>.56)g.visible=true;
}
