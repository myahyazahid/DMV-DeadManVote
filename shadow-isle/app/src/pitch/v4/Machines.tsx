import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {buildCharacter} from "../../world/toon/cast";
import {animate} from "../../world/toon/rig";
import {G,M,V,box,flat,glow,glass,tube,torus,planks,type P3} from "../../world/toon/geo";
import {ballot} from "../../world/toon/things";
import {lanternHead} from "../../world/toon/props";
import {clock} from "../timeline";
import {useGame} from "../../game/store";
import type {Shot} from "./story";

type Cue=Extract<Shot,"ada"|"booth"|"send"|"compute"|"exampleTotal"|"count"|"wire"|"before"|"after"|"verify">;
const {sin,cos,PI}=Math, step=T.MathUtils.smootherstep;
const brass=flat("#e2a04d"),wood=planks("#86452d"),iron=flat("#153b40"),black=flat("#171725");
const yellow=glow("#ffdb40"),mint=glow("#79ffda");
function block(g:T.Group,p:P3,size:P3,mat:T.Material=brass){
  return M(g,box(...size,.038),mat,p);
}
function wheel(g:T.Group,p:P3,r:number){
  const w=G(g,p);
  M(w,torus(r,.042),brass);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    block(w,[r*sin(a),r*cos(a),0],[.077,.17,.084]).rotation.z=-a;
    if(i<3)block(w,[0,0,0],[r*2,.045,.06]).rotation.z=a*2;
  }
  M(w,new T.SphereGeometry(.075),yellow);
  return w;
}
// Paint the instrument itself, only when its reading changes.
function display(g:T.Group,p:P3,w:number,h:number,paper=false){
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=Math.round(768*h/w);
  const ctx=canvas.getContext("2d")!,tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  block(g,p,[w+.12,h+.12,.08]);
  M(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),[p[0],p[1],p[2]+.045]);
  let last="";
  return (title:string,value:string,color="#ffdf67")=>{
    if(last===title+value+color)return;
    last=title+value+color;
    const H=canvas.height;
    ctx.fillStyle=paper?"#ffe9b7":"#072125";ctx.fillRect(0,0,768,H);
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=paper?"#583122":"#aff5de";
    ctx.font="bold "+Math.min(53,H*.21)+"px monospace";
    ctx.fillText(title,384,H*.26,704);
    ctx.fillStyle=paper?"#8c3116":color;
    ctx.font="bold "+Math.min(106,H*.36)+"px monospace";
    ctx.fillText(value,384,H*.68,710);
    tex.needsUpdate=true;
  };
}
function crystal(parent:T.Group){
  const g=G(parent),cube=new T.BoxGeometry(.38,.38,.38);
  M(g,cube,glass("#ffd33c",.42));
  g.add(new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:"#fffbab"})));
  M(g,new T.OctahedronGeometry(.15),yellow);
  return g;
}
function workshop(){
  const root=new T.Group();
  for(let i=-12;i<=12;i++){
    block(root,[i*.55,2,-2.5],[.54,6,.2],i%2?flat("#24404c"):flat("#243746"));
    block(root,[i*.55,-.07,0],[.54,.14,12],wood);
  }
  for(const x of [-4,-2,0,2,4]){
    block(root,[x,2,-2.3],[.16,6,.2],wood);
    lanternHead(root,[x,2.86,-2.02],.78);
    for(let i=0;i<3;i++)
      M(root,tube([V(x-1,4-i*.2,-2),V(x-.4,3.65-i*.2,-2),V(x+.35,3.65-i*.2,-2),V(x+1,4-i*.2,-2)],.036),brass);
  }
  for(const s of [-1,1]){
    const pane=G(root,[s*3,1.9,-2.26]);
    block(pane,[0,0,0],[1.64,2.42,.08],glow("#4976a3"));
    for(const j of [-1,0,1]){
      block(pane,[.82*j,0,.06],[.08,2.48,.12],black);
      block(pane,[0,1.18*j,.06],[1.72,.08,.12],black);
    }
  }
  const light=new T.PointLight("#ffb129",4,5);
  light.position.set(0,1.4,1);root.add(light);
  const cast=(["ada","fatwell","william"] as const).map(name=>{
    const rig=buildCharacter(name,.8);root.add(rig.root);
    M(rig.root,new T.CircleGeometry(.6,24),flat("#48291f"),[0,.01,0],[-PI/2,0,0],[1,.7,1]);
    return rig;
  });
  const [ada,fat,william]=cast;
  function cabinet(w:number,h:number){
    const g=G(root);
    block(g,[0,h/2,0],[w,h,.85],iron);
    for(const y of [.1,h])block(g,[0,y,0],[w+.18,.14,1],wood);
    for(const s of [-1,1]){
      block(g,[s*(w/2-.06),h/2,.43],[.09,h,.09]);
      for(let i=0;i<4;i++)M(g,new T.SphereGeometry(.038,8,6),black,[s*(w/2-.06),.22+i*(h-.4)/3,.47]);
    }
    return g;
  }
  const engine=cabinet(3.35,1.19);
  const dial=display(engine,[0,.72,.48],2.82,.69);
  const cells=[-1,0,1].map(i=>{
    const x=i*.99;
    M(engine,new T.CylinderGeometry(.37,.37,1.13,32),glass("#6af5f4",.2),[x,1.91,0]);
    for(const y of [1.33,2.49]){
      M(engine,new T.CylinderGeometry(.43,.43,.15,32),brass,[x,y,0]);
      M(engine,torus(.384,.028),mint,[x,y+(y>2?-.1:.1),0],[PI/2,0,0]);
    }
    if(i)M(engine,tube([V(x,2.53,0),V(x,2.8,0),V(x*.56,2.9,0),V(0,2.9,0)],.062),brass);
    return crystal(engine);
  });
  const lever=G(engine,[-1.62,.87,.69]);
  block(lever,[0,.29,0],[.086,.58,.086]);
  M(lever,new T.SphereGeometry(.132),flat("#c43422"),[0,.6,0]);
  const gear=wheel(engine,[1.77,1.68,0],.36);
  const pinion=wheel(engine,[1.82,2.27,0],.2);
  const booth=cabinet(1.95,2.62);
  const meter=display(booth,[0,2.18,.48],1.58,.6);
  block(booth,[0,1.38,.49],[1.64,.82,.1],black);
  block(booth,[0,1.4,.8],[1.62,.82,.05],glass("#5bf3eb",.14));
  const cog=wheel(booth,[.49,1.36,.62],.22);
  const vote=ballot();booth.add(vote);
  const seal=crystal(booth);
  block(booth,[0,.79,.51],[1.35,.12,.12],black);
  const slip=G(booth,[0,.78,.61]);
  display(slip,[0,-.24,0],1.1,.48,true)("CAST VOTE","RECORDED");
  const terminal=cabinet(2.64,2.58);
  const read=display(terminal,[0,1.73,.49],2.26,1.1);
  const strip=display(terminal,[0,.7,.49],2.26,.59);
  const antenna=wheel(terminal,[0,2.73,-.04],.26);
  const wire=G(root);
  const stations=["TOWN HALL","RUBY MINE","SALOON"].map((name,i)=>{
    const g=G(wire,[(i-1)*3,0,0]);
    block(g,[0,.7,0],[.34,1.4,.38],wood);
    block(g,[0,1.64,0],[2,.97,.44],iron);
    block(g,[0,2.34,0],[.16,.56,.19]);
    const bulb=M(g,new T.SphereGeometry(.17),yellow,[0,2.66,0]);
    return {name,bulb,label:display(g,[0,1.64,.24],1.8,.76)};
  });
  const line=new T.CatmullRomCurve3([-3,-1.5,0,1.5,3].map((x,i)=>V(x,i%2?2.22:2.66,0)));
  M(wire,new T.TubeGeometry(line,64,.04,8),brass);
  const pulse=M(wire,new T.SphereGeometry(.14),yellow);

  return {root,update(id:Cue,t:number,dt:number,c:T.PerspectiveCamera){
    const intro=id==="ada",test=id==="compute",final=id==="count",verify=id==="verify";
    const sending=id==="send",hidden=id==="after";
    engine.visible=intro||test||id==="exampleTotal"||final;
    booth.visible=sending||id==="booth";
    terminal.visible=id==="before"||hidden||verify;
    wire.visible=id==="wire";
    ada.root.visible=intro||id==="exampleTotal"||verify;
    william.root.visible=booth.visible;
    fat.root.visible=terminal.visible&&!verify;
    const pan=step(t,0,5);
    const view=(x:number,y:number,z:number,tx:number,ty:number)=>{
      c.position.set(x,y,z*Math.max(1,1.62/c.aspect));c.lookAt(tx,ty,0);
      if(c.fov!==39){c.fov=39;c.updateProjectionMatrix()}
    };
    for(const rig of cast){
      if(!rig.root.visible)continue;
      const walking=intro&&t<1.65;
      rig.root.position.set(intro?-3.36+step(t,0,1.7):engine.visible?-2.4:booth.visible?-1.68:-2.15,0,.45);
      rig.root.rotation.y=walking?1.46:rig===fat?.67:.43;
      animate(rig,walking?"walk":rig===fat?(hidden?"nervous":"idle"):rig===ada?"talk":"idle",t,dt,{phase:t*8,offset:0});
      rig.head.rotation.y=.28+.19*sin(t*2);
    }
    light.intensity=3+sin(t*4)*.32;
    if(wire.visible){
      const f=step(t,.5,5);
      pulse.position.copy(line.getPoint(f));pulse.position.z=.12;
      stations.forEach(({name,label,bulb},i)=>{
        const arrived=f>=i*.5;
        bulb.material=arrived?yellow:black;
        label(name,arrived?"WILLIAM • MAIZE":"- - -");
      });
      view(-3+pan*3,3.2-pan,6.2+pan*2.4,-2+2*pan,1.77);
    }else if(engine.visible){
      const on=intro?step(t,2.23,3.42):1;
      lever.rotation.z=.88+on*1.17;
      if(intro){
        ada.armL.rotation.z=1.54*(step(t,1,2.21)-.58*on-.42*step(t,3.8,4.7));
        ada.armL.rotation.x=-.64*step(t,1,2);
        light.intensity=1+on*7;
      }
      gear.rotation.z=-t*on;pinion.rotation.z=t*on*1.8;
      const sum=final?step(t,.4,2.59):test?step(t,2.3,4.7):intro?0:1;
      cells.forEach((cell,i)=>{
        cell.visible=on>0 && (sum<1||i===1);
        cell.position.set((i-1)*.99*(1-sum),1.91+.07*sin(t*3+i),.45*sin(sum*PI));
        cell.rotation.set(t*.8+i,t*1.4,.68);
        cell.scale.setScalar(on*(i===1?1+.36*sum:1-sum)*step(t+i*.24,0,.6));
      });
      const {cs}=useGame.getState();
      if(intro)dial("DR. ADA   /   MODEL 01",on===1?"ZAMA FHE":"STANDBY");
      else if(test)dial("ZAMA FHE   /   ADD",sum===1?"Enc(2)":"Enc(1) + Enc(0) + Enc(1)");
      else if(final&&t<2.7)dial("21 SEALED VOTES","Adding ...");
      else dial("MAIZE       FATWELL",final?cs?.maizeVotes+"   /   "+cs?.fatwellVotes:"2   /   1");
      if(intro)view(-4+pan*3,2.08+.5*pan,5.3+pan*1.12,-2.21+pan*1.53,1.25);
      else if(id==="exampleTotal")view(-.5-pan,2,6.3,-.64,1.24);
      else view(.57-.96*pan,1.72,6.24-.35*pan,0,1.22);
    }else if(booth.visible){
      const u=t*(sending?1.75:1),feed=step(u,.55,2.96),lock=step(u,2.57,3.64);
      william.armL.rotation.z=1.63*sin(feed*PI);
      vote.position.set(-1.4+1.29*feed,1.07+.33*feed+.44*sin(feed*PI),1.13-feed*.46);
      vote.rotation.z=-.25+.25*feed;vote.scale.setScalar(.88*(1-lock));
      seal.position.set(-.13,1.4,.68);seal.scale.setScalar(lock);seal.rotation.set(t,t*2,.35);
      cog.rotation.z=-u*1.75;
      slip.scale.y=step(u,4.31,5.84);
      slip.visible=slip.scale.y>0;
      meter(lock===1?"CAST VOTE":"LOCAL INPUT",lock===1?"ENCRYPTED":"MAIZE");
      view(-1.93+pan*2,1.9,6.3-pan*.43,-.65+.44*pan,1.23);
    }else{
      antenna.rotation.z=-t;
      const {checks}=useGame.getState();
      if(verify){
        const ready=checks&&t>1.67;
        read("CASE FILE   /   DEMO",ready?checks.filter(x=>x.state==="pass").length+" PASSED":"CHECKING");
        strip("DECRYPTION PROOF","KMS SKIPPED");
      }else{
        read("VOTER   /   WILLIAM",t<.7?"...":hidden?"ENCRYPTED":"MAIZE",hidden?"#7cffd9":"#ff9161");
        strip("PUBLIC LEDGER",hidden?"Enc( ? )":"CHOICE VISIBLE");
        fat.head.rotation.x=hidden?.18*sin(t*7):.1;
      }
      view(-1.67+1.51*pan,1.94,6.19-.48*pan,-.84+.24*pan,1.26);
    }
  }};
}
let set:ReturnType<typeof workshop>|undefined;
export function Machines({id}:{id:Cue}){
  const stage=set??=workshop();
  useFrame(({camera},dt)=>stage.update(id,clock.time,Math.min(dt,.08),camera as T.PerspectiveCamera));
  return <>
    <color attach="background" args={["#192332"]}/>
    <hemisphereLight args={["#dcfaff","#ef9962",1.45]}/>
    <directionalLight position={[-4,6,4]} color="#ffe4bc" intensity={2}/>
    <directionalLight position={[3,3,-2]} color="#94ddff" intensity={2.6}/>
    <primitive object={stage.root} dispose={null}/>
  </>;
}
