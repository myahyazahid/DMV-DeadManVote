import type {Hex} from "viem";
import archive from "./sepolia.json";
import {useGame,type Known} from "../../game/store";
import {useWorld} from "../../world/store";
import {Phase,type CaseFile,type CaseState} from "../../game/types";
import {replayHints,runChecks} from "../../game/verify";

export const story=[
  [0,"split",1,"What’s the point of a detective game if anyone can read the answer on the blockchain?"],
  [7,"leak",1,"The hiding spots. The criminal. Even your vote. Where’s the mystery?"],
  [14,"title",2,"This is Dead Men Vote, an on-chain detective game built with Zama."],
  [21,"enter",2,"I play Detective William. My first case? An election where even dead people voted."],
  [28,"walk",3,"Let’s replay a real case from Ethereum Sepolia."],
  [33,"open",3,"The contract picks three hiding spots and an insider. All four secrets start encrypted."],
  [42,"mine",4,"I have twelve digs to find three boxes. I’ll start here."],
  [48,"dig",4,"Hot! That means I’m one square away, but I don’t know which way."],
  [54,"search",4,"Each guess is public. The contract checks it against the encrypted locations."],
  [61,"hit",4,"Let’s try the middle. There! My fifth dig finds a box."],
  [67,"last",4,"One more try before I head back."],
  [72,"inspect",5,"Here’s that first dig again. I see a hint. What can everyone else see?"],
  [79,"proof",5,"They see the square I tried, and a handle pointing to my encrypted hint."],
  [85,"suspects",6,"Back in town, someone’s stealing from the campaign fund."],
  [90,"interview",6,"I get one interview each night. Only the player can read the replies. And the suspects can lie."],
  [101,"accuse",6,"I accuse Pebble. We’ll check that choice when the case opens."],
  [107,"saloon",7,"Every piece of evidence makes voters more likely to support Granny Maize."],
  [113,"bribe",7,"So Fatwell offers me fifty gold for my vote. Let’s take it."],
  [119,"gold",7,"The deal is public. My token balance stays encrypted."],
  [124,"town",8,"But can Fatwell check if I kept my promise?"],
  [129,"vote",8,"Say I vote for Granny instead. Watch what happens."],
  [135,"ballot",8,"My choice is encrypted in the browser. Even in this replay, you can’t read the original vote."],
  [143,"tally",8,"Twenty townspeople and one detective. Maize wins, fifteen to six."],
  [149,"file",9,"Now we can open the case. Pebble was the insider. Here are the three hiding spots."],
  [157,"verify",9,"We can reconstruct every dig and check the signed decryption proof."],
  [164,"receipts",9,"All twenty-two transactions are here to inspect. My own ballot stays sealed."],
  [170,"party",10,"That’s Dead Men Vote. A mystery you actually have to solve."],
  [176,"end",10,"Play it on Shadow Isle."],
] as const;
export const duration=180;
export type Shot=typeof story[number][1];
export function frame(s:number){
  let i=story.length-1;
  while(i&&s<story[i][0])i--;
  const [start,id,act,caption]=story[i];
  return {id,act,caption,t:s-start};
}

export const tx=archive.transactions;
export const explorer="https://eth-sepolia.blockscout.com/tx/";
export const short=(v:string)=>v.slice(0,10)+"…"+v.slice(-6);
export const times=[33,48,52,56,60,65,70,84,84.3,84.6,89.8,91,93.3,94.5,96.8,98,101,104,118.6,135,143,149];
export const indexAt=(s:number)=>times.filter(t=>t<=s).length-1;
const values:Record<string,string>=archive.proof.clearValues;
const plain=archive.revealed.map(h=>Number(values[h]));
const labels=["X1","X2","X3","Y1","Y2","Y3","Move 1","Move 2","Move 3","Insider","Evidence","Fund"];
export const file:CaseFile={
  evidenceSpots:[0,1,2].map(i=>({x:plain[i],y:plain[i+3]})),npcMoves:plain.slice(6,9),
  mole:plain[9],evidence:plain[10],fund:plain[11],
  handles:archive.revealed.map((h,i)=>({handle:h as Hex,label:labels[i],value:values[h]}))
};
export const digs=tx.filter(t=>t.name==="dig").map(t=>[t.x!,t.y!] as [number,number]);
export const hints=replayHints(file.evidenceSpots,digs);
export const tally=tx[20],vote=tx[19],accused=tx[17].npc!;
export const cells=(n:number)=>Object.fromEntries(digs.slice(0,n).map((d,i)=>[d.join(","),hints[i]]));
const handles=archive.revealed as Hex[];
const blank=("0x"+"0".repeat(64)) as Hex;
const known:Known={cells:cells(digs.length),clues:[],duel:[],sealed:archive.opening as Hex[],
  accused:{npc:accused,correct:accused===file.mole},voteHandle:vote.inputHandle as Hex};
const cs:CaseState={phase:Phase.Revealed,caseNumber:tx[0].caseNumber!,digsUsed:digs.length,duelRound:3,
  nightsDone:3,interrogations:3,fundAnnounced:true,bribeTaken:true,electionRecorded:true,
  maizeWon:tally.maizeWon!,maizeVotes:tally.maizeVotes!,fatwellVotes:tally.fatwellVotes!,
  handles:{evX:handles.slice(0,3),evY:handles.slice(3,6),npcMoves:handles.slice(6,9),moleIdx:handles[9],
    evidence:handles[10],fund:handles[11],fundOk:tx[16].fundOkHandle as Hex,lastHint:tx[6].hintHandle as Hex,
    lastDuelResult:tx[9].resultHandle as Hex,duelWon:blank,lastClue:tx[15].clueHandle as Hex,accuseCorrect:tx[17].correctHandle as Hex,
    maizeVotes:vote.maizeHandle as Hex,fatwellVotes:vote.fatwellHandle as Hex}};
const recorded=BigInt(archive.kmsResult)===1n;
// The public archive contains no private moves, interview responses or ballot plaintext.
// Do not mark the duel or a comparison with private hints as verified.
export const checks=runChecks(cs,known,file,{kmsValid:recorded})
  .filter(c=>c.state!=="skip"&&c.label!=="Dig clues were honest"&&c.label!=="The accusation was judged fairly");
export function prepare(){
  if(tx.length!==times.length||tx.some((row,i)=>i>0&&row.block<=tx[i-1].block)||
    plain.some(v=>!Number.isInteger(v))||!recorded||checks.some(c=>c.state==="fail")||
    !archive.revealed.every((h,i)=>Number(BigInt("0x"+archive.proof.abiEncodedClearValues.slice(2+i*64,66+i*64)))===plain[i]))
    throw Error("Sepolia replay failed validation");
  let previous="";
  return (seconds:number,id:Shot)=>{
    const i=indexAt(seconds),n=Math.min(6,Math.max(i,0));
    const key=id+"/"+i;
    if(key===previous)return;
    previous=key;
    useWorld.setState({cellHints:cells(n),dugCells:{},digging:null});
    const review=id==="file"||id==="verify";
    useGame.setState({api:null,cs:i<0?null:{...cs,phase:i>=21?Phase.Revealed:i>=19?Phase.Voted:i>=17?Phase.Finale:i>=9?Phase.Nights:Phase.Digging,
      digsUsed:n,bribeTaken:i>=18,electionRecorded:i>=20,maizeVotes:i>=20?cs.maizeVotes:0,fatwellVotes:i>=20?cs.fatwellVotes:0},
      panel:review?"file":id==="bribe"?"bribe":id==="vote"?"vote":null,
      known:review?known:{cells:cells(n),clues:[],duel:[]},file:review?file:null,
      checks:id==="verify"?checks:null,busy:null,error:null,lastTx:null});
  };
}
