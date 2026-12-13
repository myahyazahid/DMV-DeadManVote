import { Group, MeshStandardMaterial } from "three";
import { G, M, box, cylinder, sphere, torus, ease } from "./toon/geo";
import type { Rig } from "./toon/rig";
import type { Act } from "./actions";

const {sin, cos, PI} = Math;
const gold="#ffbf46", paper="#fff1c2", oak="#7c4327", iron="#45505f", blue="#51bace";
const kits = new Map<string,Group>();
// Share geometry and materials, never the transforms of two actors.
function build(id:string) {
  const g=new Group();
  const mat=(color:string)=>new MeshStandardMaterial({color,roughness:.62});
  const block=(c:string,w:number,h:number,d:number,x=0,y=0,z=0)=>M(g,box(w,h,d,.018),mat(c),[x,y,z]);
  const rod=(c:string,r:number,h:number,x=0,y=0,z=0)=>M(g,cylinder(r,r,h,12),mat(c),[x,y,z]);
  const ball=(c:string,r:number,x=0,y=0,z=0)=>M(g,sphere(r,12,8),mat(c),[x,y,z]);
  if(id==="hammer"){
    rod(oak,.043,.68,0,.19);block(iron,.24,.22,.42,0,.49);block("#a9bdca",.25,.2,.055,0,.49,.2);
  } else if(id==="page"){
    for(const side of [-1,1]){
      block(oak,.4,.51,.038,.2*side,0,-.027);
      block(paper,.38,.48,.036,.2*side);
      for(let j=0;j<5;j++)block(j?"#875a3c":"#b34226",j===4?.19:.29,.019,.045,.2*side,.16-j*.074);
    }
  } else if(id==="rod"){
    rod(oak,.026,2,0,.86);rod(gold,.034,.095,0,1.81);
    ball("#d24033",.09,0,.14,.08);
    rod("#dedab6",.008,1.55,0,1.35,.59).rotation.x=-.82;
  } else if(id==="scope"){
    rod(oak,.092,.69,0,0,.25).rotation.x=PI/2;
    for(const z of [-.07,.23,.56])rod(gold,.115,.06,0,0,z).rotation.x=PI/2;
    ball(blue,.092,0,0,.59);
  } else if(id==="cup"){
    rod("#c87933",.13,.28);rod("#fff3d1",.134,.04,0,.14);
    M(g,torus(.09,.023),mat(gold),[-.14,0,0]);
  } else if(id==="pan"){
    rod(iron,.38,.09);rod(blue,.34,.02,0,.05);
    for(let j=0;j<6;j++)ball(gold,.033,.21*cos(j),.074,.22*sin(j));
  } else if(id==="flower"){
    rod("#46874a",.022,.5,0,.13);
    for(let j=0;j<6;j++)ball("#809afe",.066,.098*cos(j*PI/3),.39+.098*sin(j*PI/3));
    ball(gold,.07,0,.39,.035);
  } else if(id==="ink"||id==="bottle"){
    const c=id==="ink"?"#7c44c8":"#348a78";
    rod(c,.12,.31);rod(c,.055,.2,0,.22);rod(oak,.049,.06,0,.34);block(paper,.13,.12,.03,0,0,.119);
  } else if(id==="glass"){
    M(g,torus(.155,.027),mat(gold),[0,.3,0]);rod(oak,.032,.32);
  } else if(id==="grass"){
    for(let j=-2;j<=2;j++)rod("#78ab37",.023,.38,j*.033,.09).rotation.z=-j*.2;
  } else if(id==="carrot"){
    M(g,cylinder(.103,.014,.43,10),mat("#ff7622"));
    for(let i=-1;i<=1;i++)rod("#579544",.028,.21,.04*i,.27).rotation.z=-i*.35;
  } else if(id==="shell"){
    for(let j=-3;j<=3;j++)ball(j%2?"#f28e75":"#ffe3b5",.062,j*.04,.04).scale.set(.8,2.2-.13*Math.abs(j),1);
  } else if(id==="fish"){
    ball(blue,.135).scale.x=2;ball("#152035",.027,.17,.045,.108);
    M(g,cylinder(.15,.01,.2,5),mat("#318899"),[-.28,0,0],[0,0,PI/2]);
  } else if(id==="bread"){
    ball("#d68b40",.148).scale.x=1.5;
    for(let j=-1;j<=1;j++)block("#ffe1a6",.028,.025,.129,j*.082,.13);
  } else if(id==="crate"){
    block(oak,.7,.5,.5);block("#d59953",.82,.065,.52).rotation.z=.55;
  } else if(id==="seal"||id==="coin"){
    rod(gold,.132,.059).rotation.x=PI/2;ball("#bc4322",.076,0,0,.024);
  } else if(id==="corn"){
    for(let j=0;j<6;j++)ball(gold,.039,.08*cos(j),.056*sin(j));
  } else ball(id==="needle"?"#eed78a":"#786d64",.095);
  return g;
}

export function actor(r:Rig) {
  const hand=G(r.armR,[0,-.5,0]);
  const models=new Map<string,Group>();
  let shown:Group|undefined;
  return (a:Act|null,dt:number) => {
    if(shown)shown.visible=false;
    r.root.rotation.x=0;
    if(!a)return;
    const {time:t,pose,id,duration:d}=a;
    const w=ease(0,.35,t)*(1-ease(d-.34,d,t));
    const beat=sin(7*t), bob=sin(3*t), reach=ease(.28,.72,t);
    let right=-1.2,left=-.68,head=.15,lean=0,roll=0,bend=0,tool="",tilt=0,spread=0;
    let blink=0,mouth=.08;
    switch(pose){
      case "forge": {
        const u=(Math.max(0,t-.32))%.7;
        const up=t>2.28?0:ease(0,.34,u)*(1-ease(.34,.52,u));
        right=-2.11-up*.68;left=-.53;lean=.04*(1-up);head=.21-.38*up;
        tilt=3.16;tool="hammer";mouth=.25*up;break;
      }
      case "read": case "bottle":
        right=left=-1.52+.07*bob;head=.29;roll=.05*bob;
        tool="page";
        if(pose==="bottle"&&t<1.12){
          lean=.61*(1-ease(.38,1,t));right=-.72-.94*reach;tool=t>.37?"bottle":"";
        }
        break;
      case "knock": right=-1.74+.43*cos((t-.58)*15);left=-.22;head=-.13;break;
      case "kick": bend=-1.39*sin(PI*ease(.42,1.11,t));left=-1;roll=.18;right=.52;break;
      case "throw": case "toss":
        right=-2.72+2.15*ease(.48,.84,t);left=-.6;roll=.14*beat;head=-.15;
        if(t<.7)tool=id==="well"?"coin":id==="feed"?"corn":"stone";break;
      case "search": case "catch": right=-1+.48*beat;left=-1-.48*beat;lean=pose==="catch"?.42:.64;head=.22;break;
      case "drink": case "eat":
        right=-1.08-1.12*reach+.13*beat;left=-1.12;head=-.2*reach;mouth=.36;tool=pose==="eat"?"bread":"cup";tilt=-.8*reach;break;
      case "sniff": case "pick": case "carrot":
        lean=.63*(1-ease(.65,1.15,t));right=-.98-1.24*ease(.68,1.26,t);blink=pose==="sniff"?reach:0;
        if(t>.64)tool=pose==="carrot"?"carrot":id==="street"?"coin":"flower";break;
      case "scope": case "gaze": right=-2.59;left=pose==="scope"?-2.17:-.35;head=-.09;tool=pose==="scope"?"scope":"";break;
      case "mourn": case "listen": case "warm": case "inspect":
        lean=pose==="mourn"?.39:.22;head=pose==="listen"?-.12:.28;
        right=left=pose==="warm"?-1.36+.14*beat:-.69;
        if(pose==="inspect"){tool="glass";right=-1.32+.24*bob;}
        if(pose==="listen"){right=-2.53;roll=.14;}break;
      case "pull": case "bell":right=-1.54+.89*beat;left=-1.54-.89*beat;head=-.2;lean=.12*beat;break;
      case "pan":right=left=-1.43;lean=.36;roll=.15*beat;tool="pan";tilt=-.23+.16*beat;break;
      case "whistle":right=left=-2.37;head=-.22;mouth=.42;spread=.32;break;
      case "feet":case "sit":case "swing":
        bend=-1.43;right=left=pose==="swing"?-1.86:-.86;lean=pose==="swing"?.18*sin(t*2.4):.08;break;
      case "push":case "poke":case "touch":
        lean=(pose==="touch"?.79:.45)*sin(PI*ease(.26,1.3,t));right=-1.45+.42*beat;
        if(pose==="push")left=right;break;
      case "tree":right=left=-1.66;lean=.22+.14*beat;roll=.12*beat;head=-.4;break;
      case "sleep":blink=1;right=left=-.5;head=.12;roll=.035*bob;lean=-1.47;break;
      case "shell":right=-2.93;roll=.17;tool="shell";blink=.9;break;
      case "offer":tool=t<1?(id==="seal"?"fish":id==="grass"?"grass":"carrot"):"";lean=.48;right=-1.29;break;
      case "cast":case "reel":tool="rod";tilt=.26;right=pose==="cast"?-2.92+1.85*ease(.34,.67,t):-.98-.78*ease(0,.55,t);left=right+.13;break;
      case "horn":right=left=-1.77+.3*bob;head=-.18;mouth=.54;break;
      case "ink":case "seal":tool=pose;right=-1.85;tilt=pose==="ink"?1.23*sin(2*t):.4*bob;head=.18;break;
      case "wagon":case "lift":tool=pose==="lift"?"crate":"";right=left=-.78-1.05*reach;lean=(pose==="wagon"?.25:.55)*(1-reach);break;
      case "dance":roll=.21*beat;right=-1.42+beat;left=-1.42-beat;bend=.5*beat;break;
      case "wave":right=-2.7;spread=-.5+.28*beat;break;
      case "piano":case "bench":return;
    }
    const k=1-Math.exp(-80*dt);
    const mix=(v:number,to:number)=>v+(to-v)*k*w;
    r.armR.rotation.x=mix(r.armR.rotation.x,right);
    r.armL.rotation.x=mix(r.armL.rotation.x,left);
    r.armR.rotation.z=mix(r.armR.rotation.z,spread);
    r.armL.rotation.z=mix(r.armL.rotation.z,-spread);
    r.root.rotation.x=lean*w;
    r.root.rotation.z+=roll*w;
    r.head.rotation.x=mix(r.head.rotation.x,head);
    r.head.rotation.y=mix(r.head.rotation.y,pose==="read"?.23*bob:0);
    if(bend){
      r.legR.rotation.x=bend*w;
      r.legL.rotation.x=(pose==="kick"?0:pose==="feet"?bend+.42*beat:pose==="dance"?-bend:bend)*w;
    }
    if(w>.4)r.face({blink,brow:pose==="forge"?-.55:.22,worry:pose==="mourn"?.74:0,mouth,look:[.16*bob,-head]});
    if(!tool)return;
    if(!kits.has(tool))kits.set(tool,build(tool));
    if(!models.has(tool)){const model=kits.get(tool)!.clone();hand.add(model);models.set(tool,model);}
    shown=models.get(tool)!;
    shown.visible=true;
    const grip=tool==="hammer"?ease(.12,.35,t)*(1-ease(2.5,2.73,t)):w;
    shown.scale.setScalar(grip);
    shown.rotation.x=-r.armR.rotation.x+tilt;
    const offset=["page","pan","crate","scope"].includes(tool)?.3:tool==="shell"?-.32:["cup","bread"].includes(tool)?.12:0;
    const depth=["cup","bread","flower","glass","carrot","scope","crate","page","pan"].includes(tool)?.21:0;
    shown.position.set(offset,Math.sin(r.armR.rotation.x)*depth,Math.cos(r.armR.rotation.x)*depth);
    if(tool==="hammer")shown.rotation.x=tilt;
    if(tool==="rod")shown.rotation.x=pose==="reel"?-r.armR.rotation.x+.77:PI-.88;
  };
}
