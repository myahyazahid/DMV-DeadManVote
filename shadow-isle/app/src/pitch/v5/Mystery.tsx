import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {Static,buildDusty} from "../../world/locations";
import {G,M,V,box,flat,glow,tube,canvasTex,type P3} from "../../world/toon/geo";
import {buildCharacter,type CastId} from "../../world/toon/cast";
import {animate,type Mode} from "../../world/toon/rig";
import {gravestone} from "../../world/toon/things";
import {butte,lanternHead,signBoard} from "../../world/toon/props";
import {clock} from "../timeline";
import type {Shot} from "./story";

type Cue=Extract<Shot,"roll"|"widow"|"title"|"return"|"end"|"stand"|"brief"|"support"|"accused"|"demand"|"stamp"|"fund">;
const {PI,sin,cos}=Math, step=T.MathUtils.smootherstep;
function block(g:T.Group,p:P3,size:P3,color:string){
  return M(g,box(...size,.025),flat(color),p);
}
function actor(parent:T.Group,who:CastId){
  const rig=buildCharacter(who,.72);
  parent.add(rig.root);
  const motion={phase:0,offset:0};
  M(rig.root,new T.CircleGeometry(.63,20),new T.MeshBasicMaterial({color:"#32130e",transparent:true,opacity:.32,depthWrite:false}),[0,.022,0],[-PI/2,0,0],[1,.65,1]);
  return {rig,pose(x:number,z:number,yaw:number,mode:Mode,t:number,dt:number){
    rig.root.position.set(x,0,z);
    rig.root.rotation.y=yaw;
    motion.phase=t*8;
    animate(rig,mode,t,dt,motion);
  }};
}
function documentProp(parent:T.Group,heading:string,name:string,stamp:string){
  const g=G(parent);
  const map=canvasTex(512,640,c=>{
    c.fillStyle="#ffe6b0";c.fillRect(0,0,512,640);
    c.lineWidth=6;c.strokeStyle="#824426";c.strokeRect(15,15,482,610);
    c.fillStyle="#492516";c.textAlign="center";c.font="bold 39px Georgia";
    c.fillText(heading,256,90,438);
    for(let j=0;j<10;j++)if(j!==3)c.fillRect(60,132+j*45,392,3);
    c.font="bold 62px Georgia";c.fillText(name,256,300,403);
    c.translate(256,433);c.rotate(-.14);c.strokeStyle=c.fillStyle="#a9301a";
    c.fillRect(-204,-68,408,132);c.fillStyle="#ffdda0";c.font="bold 66px Georgia";
    c.fillText(stamp,0,21,365);
  });
  M(g,new T.PlaneGeometry(.72,.9),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  return g;
}
function view(c:T.PerspectiveCamera,p:P3,q:P3){
  c.position.set(...p);c.lookAt(...q);
  const fov=2*Math.atan(.35*Math.max(1,1.6/c.aspect))*180/PI;
  if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
}
function cemetery(){
  const root=new T.Group(),granny=actor(root,"maize");
  block(root,[0,-.12,0],[80,.2,80],"#976446");
  for(let i=-5;i<=5;i++){
    butte(root,i*7,-21,5,6+sin(i*6.7)*3,"#a65e49","#f1ad72",true);
    gravestone(root,i*2.13,-4-Math.abs(i%3),Math.abs(i));
    block(root,[i*1.82,.51,-2.51],[.13,1.12,.13],"#5a3426");
  }
  for(const y of [.36,.82])block(root,[0,y,-2.55],[19,.09,.1],"#6e3922");
  const stone=G(root,[.72,0,0]);
  block(stone,[0,.12,0],[1.81,.25,.82],"#776865");
  block(stone,[0,.79,0],[1.54,1.22,.47],"#b7a298");
  M(stone,new T.CylinderGeometry(.768,.768,.47,36),flat("#b7a298"),[0,1.35,0],[PI/2,0,0]);
  signBoard(stone,"ELI COLE",1.23,[0,1.24,.26],{bg:"#d7bfa8",ink:"#433135",edge:"#82695c"});
  signBoard(stone,"1892",.78,[0,.81,.26],{bg:"#d7bfa8",ink:"#433135",edge:"#82695c"});
  const roll=documentProp(root,"SHADOW ISLE","VOTER ROLL","No. 07");
  const bouquet=G(root);
  for(let i=0;i<5;i++){
    const x=sin(i*5)*.17,y=.36+cos(i*4)*.129;
    M(bouquet,tube([V(0,-.22,0),V(x*.3,.11,0),V(x,y,i*.03)],.016),flat("#31754a"));
    for(let j=0;j<7;j++)M(bouquet,new T.SphereGeometry(.055,8,6),flat(i%2?"#fff4cc":"#ffbc32"),[x+.081*sin(j*.9),y+.081*cos(j*.9),i*.03]);
    M(bouquet,new T.SphereGeometry(.058),flat("#a84719"),[x,y,i*.03+.035]);
  }
  lanternHead(root,[1.82,.36,.38],.73);
  const lamp=new T.PointLight("#ffb54a",4,4);lamp.position.set(1.8,.7,.69);root.add(lamp);
  const pollen=Array.from({length:56},()=>M(root,new T.SphereGeometry(.014,5,4),glow("#ffe09b")));
  return {root,update(id:Cue,t:number,c:T.PerspectiveCamera,dt:number){
    const morning=id==="return"||id==="end",reading=id==="roll";
    const u=t+(id==="title"?6:id==="end"?7:0);
    const drop=morning?step(u,1.3,3.67):0;
    const turn=reading?0:morning?1:step(u,0,2.2);
    granny.pose(-1.05,.5,.17+turn*1.21,reading||morning?"talk":"idle",u,dt);
    granny.rig.head.rotation.x=.24+.14*sin(u*1.3)+.16*drop;
    granny.rig.armR.rotation.x=-1.62*(1-(morning?step(u,2.2,4.8):turn));
    granny.rig.armL.rotation.x=-1.6*(reading?1:1-turn);
    roll.visible=reading||(!morning&&u<2.25);
    roll.scale.setScalar(.68);
    roll.position.set(-1.02,.85+.05*step(t,0,2)-.48*turn,1.42);
    roll.rotation.set(-.33,.16,-.11-.55*turn);
    bouquet.visible=morning;
    bouquet.position.set(-.36+.87*drop,.96-.76*drop,.95-.28*drop);
    bouquet.rotation.z=-.28-.97*drop;
    bouquet.rotation.x=-.4*drop;
    pollen.forEach((o,i)=>o.position.set(sin(i*8)*5+.43*sin(u+i),.3+(i*.93+u*.15)%3.9,-1+cos(i*3)*2));
    if(reading){
      const a=step(t,0,5.8);
      view(c,[-1.85+a,1.74+.14*a,3.64+.78*a],[-1.06+.38*a,1.26,.7]);
    }else{
      const a=step(u,0,6.6),pull=step(u,5.5,10);
      view(c,[1.7-2.1*a,1.52+.39*a+pull*2.72,4.9+.58*a+4*pull],[.46-.55*a,1.09,.2]);
    }
  }};
}
function plaza(){
  const root=new T.Group(),maize=actor(root,"maize"),william=actor(root,"william"),jack=actor(root,"jack");
  const people=(["penny","button","annie","pip","mandor","brine"] as const).map(w=>actor(root,w));
  const banners=[-1,1].map(s=>{
    const g=G(root,[s*2.85,0,3.5]);
    block(g,[0,1.15,0],[.105,2.38,.12],"#663717");
    signBoard(g,"MAIZE",2.17,[0,2.36,0],{bg:"#116353",ink:"#fff4bd"});
    return g;
  });
  const receipt=documentProp(root,"CAST VOTE","WILLIAM","RECORDED");
  const ledger=documentProp(root,"RUBY MINE","JACK","LEDGER");
  return {root,update(id:Cue,t:number,c:T.PerspectiveCamera,dt:number){
    const hand=id==="demand",found=id==="support",crowd=found||id==="accused",brief=id==="brief";
    const a=step(t,0,4),pass=step(t,.4,3.3);
    jack.rig.root.visible=receipt.visible=hand;
    maize.rig.root.visible=!hand;
    william.rig.root.visible=id!=="stand";
    ledger.visible=found;
    maize.pose(brief?-1.19:-.97,5,.49,crowd?"wave":"talk",t,dt);
    william.pose(brief?2.34-1.12*pass:1.05,5.26,-.8,brief&&pass<1?"walk":"talk",t,dt);
    jack.pose(-1.07,5,.76,"talk",t,dt);
    receipt.scale.setScalar(.79);
    receipt.position.set(.44-.85*pass,1+.13*sin(pass*PI),5.94);
    receipt.rotation.set(-.24,0,.2-.42*pass);
    william.rig.armR.rotation.x=hand?-1.57*(1-pass):found?-1.6:0;
    jack.rig.armL.rotation.x=-1.46*pass;
    ledger.position.set(.13,.91+.17*pass,5.88);ledger.rotation.z=-.16;
    banners.forEach((g,i)=>{
      g.visible=!hand;
      g.position.y=-2.95*(1-(crowd?step(t,i*.56,1.55+i*.56):brief||i?1:step(t,.3,2)));
    });
    people.forEach((p,i)=>{
      p.rig.root.visible=crowd;
      const s=i%2?1:-1;
      p.pose(s*(2.15+Math.floor(i/2)*1.39),4.59+cos(i)*.53,-s*.45,"wave",t+i,dt);
      p.rig.root.position.y=.14*Math.max(0,sin(t*4+i));
    });
    if(hand)view(c,[.67-.74*a,1.78,10.8-1.17*a],[0,1.22,5.56]);
    else if(crowd)view(c,[1.68-1.89*a,1.54+1.84*a,9.85+4.6*a],[.17,1.44,5]);
    else if(brief)view(c,[-1.66+3.9*a,2.11,11.24-1.74*a],[.78,1.25,5]);
    else view(c,[-2.4+1.6*a,1.23+.55*a,11.31-1.84*a],[-.81,1.41,5]);
  }};
}
function table(){
  const root=new T.Group();
  for(let i=-7;i<=7;i++)block(root,[i*.59,-.08,0],[.58,.15,9],i%2?"#7a3926":"#87452a");
  lanternHead(root,[1.76,.43,-1.1],.85);
  const lamp=new T.PointLight("#ffb34c",7,6);root.add(lamp);lamp.position.set(1.64,.95,-1);
  const sheet=documentProp(root,"ELECTION OFFICE","OLD RUBY","MINE");
  sheet.scale.setScalar(2.36);
  const seal=G(root);
  M(seal,new T.CylinderGeometry(.21,.21,.085,18),flat("#b17a36"));
  M(seal,new T.CylinderGeometry(.11,.07,.38,18),flat("#683923"),[0,.19,0]);
  M(seal,new T.SphereGeometry(.13),flat("#a64222"),[0,.4,0]);
  const fund=G(root);
  const piles=Array.from({length:4},(_,i)=>{
    const g=G(fund);
    for(let j=0;j<6;j++)M(g,new T.CylinderGeometry(.205,.205,.079,22),flat(j%2?"#ffbf30":"#db881e"),[0,.06+j*.088,0]);
    signBoard(fund,"DONOR 0"+(i+1),1.04,[(i-1.5)*1.29,.08,.63],{bg:"#ffe1a1"});
    return g;
  });
  signBoard(fund,"HONEST CAMPAIGN FUND",3.36,[0,.11,-1.02]);
  const labels=fund.children.filter(g=>!piles.some(p=>p===g));
  labels.forEach(g=>g.rotation.x=-PI/2);
  return {root,update(id:Cue,t:number,c:T.PerspectiveCamera){
    const clue=id==="stamp",a=step(t,0,4);
    sheet.visible=seal.visible=clue;fund.visible=!clue;
    sheet.position.set(0,.036,0);sheet.rotation.set(-PI/2,0,-.21+.19*a);
    seal.position.set(.06+step(t,.6,2)*1.34,.12+.16*sin(PI*a),.32-.45*a);
    seal.rotation.z=-.43*a;
    if(clue)view(c,[-.75+.75*a,4.01-.44*a,2.51-1.7*a],[0,0,.21]);
    else{
      labels.slice(0,4).forEach(g=>g.scale.setScalar(1-step(t,2.65,3.66)));
      piles.forEach((g,i)=>{
        const arrive=step(t,.24+i*.52,1.1+i*.52),pool=step(t,2.72,3.92),gone=step(t,4.2,5.84);
        g.position.set((i-1.5)*(1.29-.82*pool),.02,-.07-3.7*(1-arrive)+(i===1?4.25*gone:0));
        g.rotation.y=arrive*2;
      });
      view(c,[.12,5.15-a*.54,2.7],[0,0,-.03]);
    }
  }};
}
let yard:ReturnType<typeof cemetery>|undefined,town:ReturnType<typeof plaza>|undefined,desk:ReturnType<typeof table>|undefined;
export function Mystery({id}:{id:Cue}){
  const interior=id==="stamp"||id==="fund",street=["stand","brief","support","accused","demand"].includes(id);
  const stage=interior?(desk??=table()):street?(town??=plaza()):(yard??=cemetery());
  useFrame(({camera},dt)=>stage.update(id,clock.time,camera as T.PerspectiveCamera,Math.min(.08,dt)));
  const dusk=["roll","widow","title","fund","stamp"].includes(id);
  const sky=dusk?"#544365":street?"#ffcd94":"#ffc486";
  return <>
    <color attach="background" args={[sky]}/>
    <fog attach="fog" args={[sky,8,street?47:27]}/>
    <hemisphereLight args={[dusk?"#b4c2ff":"#fff6d5","#ed8053",dusk?1.18:1.8]}/>
    <directionalLight position={[5,7,4]} color={dusk?"#b9cdff":"#ffdd98"} intensity={dusk?1.23:2.16}/>
    <directionalLight position={[-3,3,-5]} color="#ffb054" intensity={2.8}/>
    {street&&<Static id="dusty" build={buildDusty} copy/>}
    <primitive object={stage.root} dispose={null}/>
  </>;
}
