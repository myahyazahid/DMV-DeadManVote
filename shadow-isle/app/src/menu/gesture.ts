import { Group, type Object3D } from "three";
import type { Rig } from "../world/toon/rig";
import { G, M, box, flat, cylinder, glow } from "../world/toon/geo";

export function propsFor(rig:Rig,lens:Object3D){
  const map=G(rig.body),journal=G(rig.body);
  const eye=lens.clone();
  rig.body.add(eye);
  eye.rotation.set(.12,0,.38);
  M(eye,cylinder(.17,.17,.018,24),glow("#c488ff"),[0,.34,0],[Math.PI/2,0,0]);
  for(const side of [-1,1]){
    M(map,box(.69,.04,.72),flat("#ffdc90"),[side*.34,0,0],[0,0,side*.13]);
    M(map,cylinder(.055,.055,.8,12),flat("#915431"),[side*.67,.055,0],[Math.PI/2,0,0]);
    M(journal,box(.48,.08,.65),flat("#7c3922"),[side*.235,0,0],[0,0,side*.18]);
    M(journal,box(.44,.07,.59),flat("#ffe6af"),[side*.23,.07,0],[0,0,side*.18]);
    for(let i=0;i<4;i++){
      M(journal,box(.29,.01,.022),flat("#9e6541"),[side*.23,.114,.14-i*.09],[0,0,side*.18]);
      M(map,box(.09,.016,.04),flat("#a83d22"),[side*(.08+i*.13),.04+i*.018,.12*Math.sin(i)],[0,0,side*.13]);
    }
  }
  map.visible=journal.visible=eye.visible=false;
  const turn=new Group();
  let active="",t=0;
  function update(kind:string,dt:number,angle:number) {
    if(kind!==active){active=kind;t=0}
    map.visible=kind==="map";
    journal.visible=kind==="book";
    eye.visible=kind==="eye";
    if(!kind){turn.rotation.y=0;return}
    t=Math.min(1,t+Math.min(dt,.08)/.34);
    const k=t*t*(3-2*t);
    turn.rotation.y=Math.atan2(Math.sin(angle),Math.cos(angle))*k;
    if(eye.visible){
      eye.position.set(.42,.55+.62*k,.56+.15*k);
      eye.scale.setScalar(.65+.49*k);
      rig.armL.rotation.x=-2.26*k;
      rig.armL.rotation.z=.24*k;
      rig.head.rotation.z=.14*k;
    }else{
      const prop=map.visible?map:journal;
      prop.position.set(0,.43+.48*k,.61);
      prop.rotation.x=.56*k;
      prop.scale.set(.18+.82*k,.98,.98);
      rig.armL.rotation.x=rig.armR.rotation.x=-1.56*k;
      rig.head.rotation.x=.27*k;
    }
  }
  return {turn,update};
}
