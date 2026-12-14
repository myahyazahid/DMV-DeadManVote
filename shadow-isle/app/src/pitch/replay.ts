import { createDemoApi } from "../game/demoApi";
import { useGame } from "../game/store";
import { useWorld } from "../world/store";
import { reel, type Clip } from "./timeline";

export const duration = 180;
export const edits = [
  [0,"leak"],[22,"seal"],[40,"arrival"],[54,"walk"],[58,"mine"],[66,"earth"],
  [78,"standoff"],[86,"duel"],[91,"compare"],[98,"interview"],[111,"offer"],
  [122,"bribe"],[126,"coins"],[131,"voters"],[138,"vote"],[144,"tally"],
  [157,"file"],[165,"receipt"],[170,"sunset"],
] as const;
export type SceneId = typeof edits[number][1];
export type PlayId = Exclude<SceneId, Clip>;
export function cinematic(id: SceneId): id is Clip { return id in reel; }
export function frameAt(seconds:number) {
  let index=edits.length-1;
  while(index>0 && edits[index][0]>seconds) index--;
  const [start,id]=edits[index];
  return {id, local:seconds-start, length:(edits[index+1]?.[0]??duration)-start};
}

// Run a complete offline case before starting the recording clock. Replay immutable
// slices, never wallet calls. Only game choices are seeded, never cryptographic keys.
export async function prepareReplay(){
  const game=useGame.getState;
  let seed=46494;
  const api=createDemoApi(0,undefined,n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n));
  await game().setApi(api);
  const capture=(at:number)=>{
    const {cs,evidence,known,file,checks,error}=game();
    if(error) throw new Error(error);
    return {at,state:{cs,evidence,known,file,checks}};
  };
  const frames=[capture(0)];
  await game().startCase();
  frames.push(capture(54));
  await game().dig(2,5);
  frames.push(capture(64));
  await game().dig(2,4);
  frames.push(capture(78));
  for (const [i,move] of [1,0,1].entries()){
    await game().duel(move);
    frames.push(capture([90,96,97][i]));
  }
  for(let i=0;i<3;i++){
    await game().nightDeposit();
    await game().interrogate(i);
    frames.push(capture(99+i*3));
  }
  await game().announceFund();
  await game().accuse(2);
  frames.push(capture(109));
  await game().acceptBribe();
  frames.push(capture(125));
  await game().vote(true);
  frames.push(capture(144));
  await game().reveal();
  frames.push(capture(157));
  await game().verify();
  frames.push(capture(160));
  const {checks,cs}=game();
  if(!cs?.electionRecorded || cs.maizeVotes+cs.fatwellVotes!==21 || !checks?.length || checks.some(c=>c.state==="fail"))
    throw new Error("Case playback failed its consistency checks.");
  useWorld.setState({talk:null,toast:null,dugCells:{},cellHints:{}});
  useGame.setState({...frames[0].state,panel:null,lastTx:null});
  let previous=-1;
  return (t:number)=>{
    let i=frames.length-1;
    while(i>0 && frames[i].at>t)i--;
    if(i===previous)return;
    previous=i;
    const state=frames[i].state;
    useGame.setState(state);
    useWorld.setState({cellHints:state.known.cells});
  };
}
