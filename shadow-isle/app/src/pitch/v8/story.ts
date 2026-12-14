import * as record from "../v7/replay";
import {useGame} from "../../game/store";

export const story=[
  [0,"island",1,"Welcome to Shadow Isle."],
  [4,"street",1,"A quiet little island with a very strange election."],
  [8,"roll",1,"See that name? Ezra Pike voted in 1882."],
  [12,"grave",1,"He died eleven years earlier."],
  [16,"exposed",2,"Now imagine putting this mystery on a public blockchain."],
  [21,"seal",2,"What’s the point of a detective game if anyone can look up the answer?"],
  [28,"title",2,"That’s why we built Dead Men Vote. Zama keeps the answers encrypted."],
  [35,"clerk",3,"I’m Detective William. The election clerk tells me someone switched the ballot boxes."],
  [41,"swap",3,"They buried the originals in Old Ruby Mine."],
  [46,"map",3,"If I find them, I can prove the election was rigged."],
  [51,"mine",4,"Three boxes. Twelve chances to dig. Let’s start here."],
  [56,"dig",4,"Hot! That means I’m just one square away."],
  [61,"search",4,"But which way? Let’s check the other corners."],
  [66,"hit",4,"I’ll try the middle. There! A real ballot box."],
  [71,"last",4,"How did the game know I was close?"],
  [75,"inspect",5,"With Zama, the contract checks my guess while the hiding spots stay encrypted."],
  [82,"proof",5,"That dig is on Ethereum Sepolia. Everyone sees my guess. Only I get the hint."],
  [90,"ada",6,"Back in town, Dr. Ada has bad news."],
  [94,"fund",6,"Someone’s stealing from Granny Maize’s campaign fund."],
  [98,"lineup",6,"Four suspects. Three nights. I can question one person each night."],
  [103,"interview",6,"Only I see their reactions. A nervous suspect might be lying."],
  [109,"suspect",6,"Say Pebble looks nervous. It’s a clue, but it’s no guarantee."],
  [114,"accuse",6,"I’ll take the risk. I accuse Pebble."],
  [117,"correct",6,"I was right! Two more evidence points."],
  [120,"support",7,"The more evidence I find, the more voters lean toward Granny."],
  [125,"offer",7,"Governor Fatwell gets worried. He sends Jack to buy my vote."],
  [130,"bribe",7,"Fifty gold? Let’s take it."],
  [134,"gold",7,"My balance stays private."],
  [136,"town",8,"But can Fatwell check if I kept my promise?"],
  [141,"vote",8,"Say I vote for Granny instead."],
  [146,"ballot",8,"Zama encrypts my vote in the browser. Fatwell can see I voted, but not who I picked."],
  [153,"tally",8,"Granny wins, fifteen to six!"],
  [157,"file",9,"Now the case opens. We can check the hiding spots and confirm Pebble was the insider."],
  [164,"verify",9,"We can even verify the signed proof and replay all six digs."],
  [169,"receipts",9,"Twenty-two transactions. My vote stays secret."],
  [172,"sunset",10,"With Zama, everyone can verify the game."],
  [176,"end",10,"But you still have to solve the mystery."],
] as const;
export const duration=180;
export type Shot=typeof story[number][1];
export function frame(s:number){
  let i=story.length-1;
  while(i&&s<story[i][0])i--;
  const [start,id,act,caption]=story[i];
  return {id,act,caption,t:s-start};
}

// Map the film clock to the archived gameplay clock, preserving event order.
// The three duel events remain in the archive, off camera between chapters.
const marks=[[0,0],[35,28],[41,33],[51,42],[56,48],[66,61],[71,67],[75,72],[82,79],
  [90,85],[103,90],[114,101],[116,104],[120,107],[130,113],[134,119],[136,124],
  [141,129],[146,135],[153,143],[157,149],[164,157],[169,164],[172,170],[180,180]];
export function scale(s:number,reverse=false){
  const k=reverse?1:0,j=1-k;
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i];
    if(s<=b[k])return a[j]+(b[j]-a[j])*(s-a[k])/(b[k]-a[k]);
  }
  return 180;
}
export const times=record.times.map(t=>scale(t,true));
export const interviews=record.tx.filter(r=>r.name==="interrogate");
export function prepare(){
  const seek=record.prepare();
  return (s:number)=>{
    const at=scale(s),id=record.frame(at).id;
    seek(at,id);
    // Only animate example reactions. Never add them to the recorded verification.
    const {known}=useGame.getState();
    if(s>=103&&s<117&&!known.clues.length){
      useGame.setState({known:{...known,clues:interviews.map((r,i)=>({npc:r.npc!,night:i+1,nervous:i===2}))}});
    }
  };
}
