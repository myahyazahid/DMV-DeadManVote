// Durations and contact times in seconds. Keep this table free of rendering dependencies.
const beats = {
  forge: [2.85, 2.24], read: [2,.64], knock: [1.3,.58], throw: [1.95,.68],
  kick: [1.45,.76], search: [2,.96], drink: [2.45,1.14], sniff: [2,1],
  scope: [2.2,.85], mourn: [2,.6], pull: [2.25,.72], bell: [2,.74],
  toss: [1.55,.95], piano: [2.25,.22], bench: [2,.4], warm: [2.5,.6],
  pan: [2.6,1], whistle: [1.85,.8], listen: [2,.68], inspect: [2.1,.75],
  feet: [3.3,1.15], push: [1.25,.68], pick: [1.85,.88], tree: [2,.78],
  poke: [1.6,.77], gaze: [2,.7], sit: [2,.64], swing: [5.8,.5],
  bottle: [2.65,1.25], sleep: [4,.8], shell: [2.65,1], touch: [1.8,.84],
  offer: [2,.95], cast: [1.34,.62], reel: [1.4,0], horn: [1.8,.75],
  eat: [3,.7], ink: [2.5,1.16], seal: [2.4,1], carrot: [1.75,.9],
  wagon: [1.95,1], lift: [1.95,1], wave: [1.6,.65], dance: [2.4,.5], catch: [1.8,.8],
} as const;
export type Pose = keyof typeof beats;
export const outdoor: Record<string,Pose> = {
  anvil:"forge", notices:"read", gazette:"read", bank:"knock", hotel:"knock", store:"knock",
  well:"throw", "water-tower":"kick", "hay-dusty":"search","oasis-drink":"drink", smell:"sniff",
  "scope-coyote":"scope", grave:"mourn", water:"pull", bell:"bell", cans:"toss", piano:"piano",
  "rest-bench":"bench", campfire:"warm", pan:"pan", canary:"whistle", assay:"knock",
  "mine-fire":"listen","bones-sign":"inspect","crystal-song":"poke","springs-dip":"feet",
  tnt:"push", bouquet:"pick","skip-stone":"throw", apple:"tree", bees:"poke",scarecrow:"inspect",
  bridge:"gaze","forest-stump":"sit","lake-feet":"feet",mushroom:"poke",feed:"throw",
  swing:"swing",mill:"knock","camp-v":"warm",bottle:"bottle",telescope:"scope",bait:"knock",
  loft:"knock","pier-end":"read",hammock:"sleep",sandcastle:"inspect","wreck-name":"inspect",
  shells:"shell","fern-pond":"touch",seal:"offer","pier-fire":"warm",fish:"cast",foghorn:"horn",
  sheriff:"knock",townhall:"knock",saloon:"knock",
};
export const interiors: Record<string,Pose> = {
  sheriff:"read",bank:"read",saloon:"drink",townhall:"seal",lab:"ink",hotel:"sleep",store:"carrot",maize:"eat"
};
export const streetPoses:Pose[] = ["catch","wagon","carrot","dance","pick","wave","whistle","lift","inspect"];
export function poseFor(id:string) {
  return outdoor[id.replace(/^(apple|grave)-\d+$/, "$1")];
}
export function action(id:string,pose:Pose,x:number,z:number,apply:()=>void,hold=false) {
  const [duration,contact] = beats[pose];
  return {id,pose,x,z,apply,hold,duration,contact,time:0,done:false,hits:0,closing:false};
}
export type Act = ReturnType<typeof action>;
export const performanceState:{current: Act|null} = {current:null};
export function advance(a:Act,dt:number,open:boolean,hit:()=>void) {
  a.time += dt;
  if(a.pose==="forge") {
    while(a.hits<3 && a.time >= .84 + a.hits*.7) {
      a.hits++;
      hit();
    }
  }
  if(!a.done && a.time>=a.contact) {
    a.done=true;
    a.apply();
  } else if(a.hold && a.done && !open && !a.closing) {
    a.closing=true;
    a.time=a.duration-.32;
  }
  if(a.hold && !a.closing) a.time=Math.min(a.time,a.duration-.36);
  return a.time>=a.duration;
}
export function startAct(a:Act) {
  if(performanceState.current) return false;
  performanceState.current=a;
  if(a.contact===0) advance(a,0,false,()=>{});
  return true;
}
