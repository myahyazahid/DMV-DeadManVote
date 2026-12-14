import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {Static,buildDusty} from "../world/locations";
import {G,M,box,flat,canvasTex,type P3} from "../world/toon/geo";
import {buildCharacter,type CastId} from "../world/toon/cast";
import {animate,type Mode} from "../world/toon/rig";
import {lanternHead,signBoard} from "../world/toon/props";
import {clock} from "./timeline";
const {PI,sin}=Math, step=T.MathUtils.smootherstep;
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
function plaza(){
  const root=new T.Group(),william=actor(root,"william"),jack=actor(root,"jack");
  const receipt=documentProp(root,"CAST VOTE","WILLIAM","RECORDED");
  return {root,update(t:number,c:T.PerspectiveCamera,dt:number){
    const a=step(t,0,4),pass=step(t,.4,3.3);
    william.pose(1.05,5.26,-.8,"talk",t,dt);
    jack.pose(-1.07,5,.76,"talk",t,dt);
    receipt.scale.setScalar(.79);
    receipt.position.set(.44-.85*pass,1+.13*sin(pass*PI),5.94);
    receipt.rotation.set(-.24,0,.2-.42*pass);
    william.rig.armR.rotation.x=-1.57*(1-pass);
    jack.rig.armL.rotation.x=-1.46*pass;
    view(c,[.67-.74*a,1.78,10.8-1.17*a],[0,1.22,5.56]);
  }};
}
function table(){
  const root=new T.Group();
  for(let i=-7;i<=7;i++)block(root,[i*.59,-.08,0],[.58,.15,9],i%2?"#7a3926":"#87452a");
  lanternHead(root,[1.76,.43,-1.1],.85);
  const lamp=new T.PointLight("#ffb34c",7,6);root.add(lamp);lamp.position.set(1.64,.95,-1);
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
  return {root,update(t:number,c:T.PerspectiveCamera){
    const a=step(t,0,4);
    labels.slice(0,4).forEach(g=>g.scale.setScalar(1-step(t,2.65,3.66)));
    piles.forEach((g,i)=>{
      const arrive=step(t,.24+i*.52,1.1+i*.52),pool=step(t,2.72,3.92),gone=step(t,4.2,5.84);
      g.position.set((i-1.5)*(1.29-.82*pool),.02,-.07-3.7*(1-arrive)+(i===1?4.25*gone:0));
      g.rotation.y=arrive*2;
    });
    view(c,[.12,5.15-a*.54,2.7],[0,0,-.03]);
  }};
}
let town:ReturnType<typeof plaza>|undefined,desk:ReturnType<typeof table>|undefined;
export function Mystery({id}:{id:"demand"|"fund"}){
  const street=id==="demand",dusk=!street;
  const stage=street?(town??=plaza()):(desk??=table());
  useFrame(({camera},dt)=>stage.update(clock.time,camera as T.PerspectiveCamera,Math.min(.08,dt)));
  const sky=dusk?"#544365":"#ffcd94";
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
