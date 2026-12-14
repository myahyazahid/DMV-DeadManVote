import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {G,M,box,flat,glow,canvasTex,type P3} from "../../world/toon/geo";
import {buildCharacter,type CastId} from "../../world/toon/cast";
import {animate,type Mode} from "../../world/toon/rig";
import {lanternHead,signBoard} from "../../world/toon/props";
import {Static,buildDusty} from "../../world/locations";
import {clock} from "../timeline";
import type {Shot} from "./story";

type Cue=Extract<Shot,"visitor"|"report"|"photo"|"archive"|"manifest"|"book"|"fear"|"window">;
const {PI,sin,cos}=Math, step=T.MathUtils.smootherstep;
function plank(g:T.Group,p:P3,size:P3,color:string){
  return M(g,box(...size,.025),flat(color),p);
}
function actor(parent:T.Group,who:CastId){
  const rig=buildCharacter(who,.73);
  parent.add(rig.root);
  const motion={phase:0,offset:0};
  M(rig.root,new T.CircleGeometry(.56,20),new T.MeshBasicMaterial({color:"#29110c",transparent:true,opacity:.3,depthWrite:false}),[0,.016,0],[-PI/2,0,0],[1,.7,1]);
  return {rig,pose(x:number,z:number,yaw:number,mode:Mode,t:number,dt:number){
    rig.root.position.set(x,0,z);rig.root.rotation.y=yaw;
    motion.phase=t*8;
    animate(rig,mode,t,dt,motion);
  }};
}
function view(c:T.PerspectiveCamera,p:P3,q:P3){
  c.position.set(...p);c.lookAt(...q);
  const fov=2*Math.atan(.35*Math.max(1,1.6/c.aspect))*180/PI;
  if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
}

// The same printed sheets move from the visitors' hands onto the desk.
function paper(root:T.Group,heading:string,lines:string[],accent:string,portrait=false){
  const map=canvasTex(768,940,c=>{
    const wash=c.createLinearGradient(0,0,700,930);
    wash.addColorStop(0,"#ffecc2");wash.addColorStop(.6,"#ffe0a8");wash.addColorStop(1,"#dcab72");
    c.fillStyle=wash;c.fillRect(0,0,768,940);
    c.strokeStyle="#7d502c";c.lineWidth=4;c.strokeRect(22,22,724,896);
    function text(label:string,y:number,font:string,color="#41201a"){
      c.fillStyle=color;c.textAlign="center";c.font=font;c.fillText(label,384,y,642);
    }
    text(heading,107,"bold 63px Georgia");
    for(const y of [136,149,763,781])c.fillRect(54,y,660,5);
    if(portrait){
      c.fillStyle="#835135";c.fillRect(60,180,648,560);
      c.fillStyle="#bb8553";c.beginPath();c.arc(370,449,245,0,2*PI);c.fill();
      for(const [i,x] of [247,503].entries()){
        const oval=(a:number,b:number,w:number,h:number,col:string)=>{
          c.fillStyle=col;c.beginPath();c.ellipse(a,b,w,h,0,0,2*PI);c.fill();
        };
        oval(x,652,155,88,i?"#46332a":"#d69c4d");
        oval(x,465,142,148,i?"#603b22":"#edd0a1");oval(x,493,125,125,"#e2ad74");
        for(const s of [-1,1]){
          if(!i){oval(x+s*52,460,49,49,"#523327");oval(x+s*52,460,41,41,"#f0c68a")}
          oval(x+s*52,460,11,19,"#422219");
          if(i)oval(x+s*28,536,41,19,"#54311d");
        }
        oval(x,347,153,31,i?"#37261e":"#e8bc79");oval(x,303,104,58,i?"#37261e":"#e8bc79");
        oval(x,500,21,14,"#b56c43");
      }
    }else{
      lines.forEach((line,i)=>text(line,255+i*125,i===1?"bold 87px Georgia":"bold 53px monospace"));
      c.fillStyle="#84573a";
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)c.fillRect(58+k*225,626+j*24,202-17*((j+k)%3),7);
    }
    text(accent,878,"bold italic 76px Georgia","#972e16");
  });
  const g=G(root);
  M(g,new T.PlaneGeometry(1.55,1.9),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  return g;
}
function office(){
  const root=new T.Group(),will=actor(root,"william"),granny=actor(root,"maize");
  for(let j=-12;j<=12;j++){
    plank(root,[j*.51,-.06,0],[.5,.11,12],"#593122");
    plank(root,[j*.51,2.16,-3.52],[.5,5.4,.12],j%2?"#6b3927":"#73432b");
  }
  const door=G(root,[1.12,0,-3.32]);
  plank(root,[2.3,1.6,-3.41],[2.4,3.2,.05],"#1f2331");
  plank(door,[1.17,1.62,0],[2.33,3.22,.15],"#543220");
  for(let i=0;i<2;i++)plank(door,[1.17,.86+i*1.5,.09],[1.93,1.23,.04],"#805038");
  M(door,new T.SphereGeometry(.105),flat("#e89939"),[2.03,1.36,.22]);
  const pane=G(root,[-2.54,1.97,-3.27]);
  M(pane,box(2.35,2.75,.08),glow("#6797b7"));
  for(const v of [-1,0,1]){
    plank(pane,[1.14*v,0,.12],[.11,2.8,.14],"#381e16");
    plank(pane,[0,1.34*v,.12],[2.45,.11,.14],"#381e16");
  }
  const rain=Array.from({length:48},(_,i)=>M(pane,box(.009,.14,.009),glow("#badff3"),[sin(i*8)*1.09,0,.08],[0,0,-.21]));
  const dial=G(root,[-.12,2.74,-3.22]);
  M(dial,new T.CylinderGeometry(.51,.51,.12,40),flat("#f8d6a5"),[0,0,0],[PI/2,0,0]);
  for(let i=0;i<12;i++)plank(dial,[.43*sin(i*PI/6),.43*cos(i*PI/6),.07],[.034,.079,.02],"#5b2619").rotation.z=-i*PI/6;
  const hand=G(dial,[0,0,.1]);plank(hand,[0,.17,0],[.024,.34,.03],"#af391d");
  plank(dial,[-.12,.03,.097],[.28,.04,.02],"#2b1c19");
  plank(root,[0,.41,0],[4.25,.82,1.85],"#623821");
  for(let j=-5;j<=5;j++)plank(root,[0,.87,j*.229],[4.88,.13,.224],j%2?"#ac653a":"#9c562d");
  signBoard(root,"DETECTIVE WILLIAM",2.89,[0,.56,.99],{bg:"#173d41",ink:"#ffdb73"});
  lanternHead(root,[-1.95,1.36,.24],.77);
  const lamp=new T.PointLight("#ffae41",6,5);root.add(lamp);lamp.position.set(-1.58,1.69,.54);
  const roll=paper(root,"VOTER ROLL",["DISTRICT 07","ELI COLE","YESTERDAY"],"VOTED");
  const photo=paper(root,"OUR WEDDING",[],"Maize & Eli",true);
  const stack=Array.from({length:7},(_,i)=>paper(root,"Shadow Isle Daily",["FOUR-YEAR TERM  "+(i+1),"FATWELL",i===0?"ELECTED":"WINS AGAIN"],"Victory No. "+(i+1)));
  const manifest=paper(root,"DELIVERY LOG",["BALLOT BOXES","JACK","FATWELL’S AIDE"],"Signed   Jack");
  const book=paper(root,"Private Ledger",["GOV. FATWELL","PAID JACK","REPLACEMENT BOXES"],"Campaign fund  ↓");
  function sheet(g:T.Group,x:number,y:number,z:number,r:number,k:number){
    g.position.set(x,y,z);g.rotation.set(-PI/2,0,r);g.scale.setScalar(k);
  }
  return {root,update(id:Cue,t:number,c:T.PerspectiveCamera,dt:number){
    const visit=id==="visitor",report=id==="report",photoShot=id==="photo",archive=id==="archive";
    const u=t+(report?7:photoShot?12:0),people=visit||report||photoShot;
    const walk=step(u,2.15,6.75),give=step(u,6.65,8.94);
    will.rig.root.visible=people;granny.rig.root.visible=people&&u>1.45;
    door.rotation.y=people?-1.68*(step(u,1.42,2.58)-step(u,4.47,6)):0;
    hand.rotation.z=-Math.floor(u)*PI/30;
    rain.forEach((a,i)=>a.position.y=1.26-(i*.477+u*(2+i%3))%2.5);
    lamp.intensity=6+.39*sin(u*6);
    will.pose(-.91,-1.47,.54*step(u,1.27,2.52),u<3?"idle":"talk",u,dt);
    will.rig.head.rotation.x=.3*(1-step(u,1.36,2.46)+give);
    granny.pose(2.48-1.54*walk,-3.34+1.91*walk,-.66*walk,walk<1?"walk":"talk",u,dt);
    granny.rig.armR.rotation.x=-1.41*walk*(1-step(u,8.2,9.34));
    roll.visible=visit&&u>2.45||report||photoShot;
    sheet(roll,1.96-1.96*walk-.14*give,1.29-.30*give,-2.64+2.12*walk+.62*give,.035,.49+.22*give);
    roll.rotation.x=-.69-.88*give;
    photo.visible=photoShot;
    const show=step(u,12,13.13);
    sheet(photo,1.64-1.45*show,1.04+.06*sin(show*PI),-1.25+1.34*show,-.17+.21*show,.72);
    manifest.visible=id==="manifest";book.visible=id==="book";
    stack.forEach((sheetObj,i)=>{
      const drop=archive?step(t,.31+i*.68,1.13+i*.68):1;
      sheetObj.visible=(archive||manifest.visible)&&drop>0;
      sheet(sheetObj,(i-3)*.26+(1-drop)*3,.95+i*.014+.34*(1-drop),-.04,.32-i*.07+(1-drop)*.48,.93);
    });
    const land=step(t,0,1.16);
    sheet(manifest,-2.3*(1-land),1.1+.19*(1-land),.04,.24*(1-land),1);
    sheet(book,0,.97,0,-.08+.08*land,1);
    if(visit){
      const pan=step(t,0,6.86);
      view(c,[-1.34+2.52*pan,1.35+.74*pan,4.63+.42*pan],[.37*pan,.85+.56*pan,-1.06*pan]);
    }else if(report){
      const push=step(t,.46,4.5);
      view(c,[1.18-1.32*push,2.09+2.37*push,5.05-4.45*push],[.37-.51*push,1.41-.45*push,-1.06+1.29*push]);
    }else if(photoShot){
      const push=step(t,.31,3);
      view(c,[-.14+.33*push,4.46-1.87*push,.60-.33*push],[-.14+.33*push,.96,.23-.14*push]);
    }else if(archive){
      view(c,[.74*step(t,1,6),5.59-.07*t,.79],[.74*step(t,1,6),1,.13]);
    }else if(manifest.visible){
      const zoom=step(t,3.25,7);
      view(c,[.74-.74*land,5.1-3.01*zoom,.79+.29*zoom],[.74-.74*land,1,.13+.74*zoom]);
    }else view(c,[.18-.18*land,5.47-.39*land,.71],[0,1,.16]);
  }};
}

function street(){
  const root=new T.Group(),fat=actor(root,"fatwell");
  const crowd=(["ruby","tibbs","annie","mandor"] as const).map(id=>actor(root,id));
  const window=G(root,[0,0,7.42]);
  for(const x of [-2.9,0,2.9])plank(window,[x,1.87,0],[.11,4.22,.15],"#351d18");
  for(const y of [.65,3.35])plank(window,[0,y,0],[6.18,.14,.25],"#351d18");
  const banners=crowd.map(()=>{
    const g=G(root);plank(g,[0,.8,0],[.056,1.58,.06],"#613d27");
    signBoard(g,"MAIZE",1.42,[0,1.69,0],{bg:"#106450",ink:"#fffad1"});
    return g;
  });
  return {root,update(id:Cue,t:number,c:T.PerspectiveCamera,dt:number){
    const fear=id==="fear",u=step(t,0,3);
    window.visible=fat.rig.root.visible=!fear;
    fat.pose(1.18,8.78,3.63,"nervous",t,dt);
    crowd.forEach((p,i)=>{
      const x=fear?(i-1.5)*2.06:3.27+i*2.55-2.54*t,z=4.4+.51*sin(i*3);
      p.pose(x,z,fear?.48*sin(t*3+i):-PI/2,fear?"nervous":"walk",t+i,dt);
      const sign=banners[i];
      sign.position.set(x-.42,(fear?.75-2.98*step(t,.43+i*.23,2.29+i*.21):.83)+.09*sin(t*7+i),z+.72);
      sign.rotation.z=.1*sin(t*3+i);
    });
    if(fear)view(c,[-2.03+u*2,1.49,12.37-u*1.31],[0,1.42,4.6]);
    else view(c,[-.58+.61*u,1.98+.37*u,7.16+4.62*u],[-.45,1.47,4.62]);
  }};
}
let room:ReturnType<typeof office>|undefined,town:ReturnType<typeof street>|undefined;
export function Investigation({id}:{id:Cue}){
  const outside=id==="fear"||id==="window";
  const stage=outside?(town??=street()):(room??=office());
  useFrame(({camera},dt)=>stage.update(id,clock.time,camera as T.PerspectiveCamera,Math.min(.08,dt)));
  return <>
    <color attach="background" args={[outside?"#ffce90":"#31253a"]}/>
    <hemisphereLight args={["#d1e1ff","#ed9c66",outside?1.65:1.17]}/>
    <directionalLight position={[5,7,4]} color="#ffe6b9" intensity={outside?2:1.32}/>
    <directionalLight position={[-3,3,-5]} color="#94cbff" intensity={2.6}/>
    {outside&&<Static id="dusty" build={buildDusty} copy/>}
    <primitive object={stage.root} dispose={null}/>
  </>;
}
