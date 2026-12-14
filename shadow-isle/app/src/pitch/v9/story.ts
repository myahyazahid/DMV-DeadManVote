import * as previous from "../v8/story";

export const story=[
  [0,"pier",1,"Welcome to Shadow Isle."],
  [3,"valley",1,"A beautiful little island."],
  [6,"street",1,"Friendly faces. Quiet streets."],
  [9,"hall",1,"And a very strange election."],
  [12,"roll",2,"Ezra Pike voted in 1882."],
  [15,"grave",2,"Just one problem. He died eleven years earlier."],
  [19,"william",2,"I’m Detective William. My job is to find out who voted in his name."],
  [25,"lead",3,"That’s the fun of a detective game. You follow clues,"],
  [28,"question",3,"question suspects and piece it together yourself."],
  [32,"public",3,"We wanted to run this game on a public blockchain. But what if we stored the answers in plain sight?"],
  [39,"leak",3,"Why investigate if you can just look them up?"],
  [43,"seal",3,"Zama keeps those answers encrypted."],
  [46,"title",3,"That’s how we built Dead Men Vote."],
  [50,"clerk",4,"My first lead? The clerk says someone switched the ballot boxes."],
  [54,"swap",4,"The originals are buried in Old Ruby Mine."],
  [58,"map",4,"Find them, and I can prove the fraud."],
  [62,"mine",5,"Three boxes. Twelve digs. Let’s start here."],
  [66,"dig",5,"Hot! I’m one square away."],
  [70,"search",5,"Which way? Let’s check the other corners."],
  [74,"hit",5,"How about the middle? There! A ballot box."],
  [78,"last",5,"How did it know I was close?"],
  [81,"inspect",5,"With Zama, the contract checks my guess while the hiding spots stay encrypted."],
  [86,"proof",5,"That dig is on Ethereum Sepolia. Everyone sees my guess. Only I get the hint."],
  [92,"ada",6,"Back in town, Dr. Ada has bad news."],
  [95,"fund",6,"Someone’s stealing from Granny Maize’s campaign fund."],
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

// Sync the revised edit to the original replay without changing any transaction.
const marks=[[0,0],[50,35],[54,41],[58,46],[62,51],[66,56],[70,61],[74,66],[78,71],
  [81,75],[86,82],[92,90],[95,94],[98,98],[180,180]];
export function edit(s:number,reverse=false){
  const k=reverse?1:0,j=1-k;
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i];
    if(s<=b[k])return a[j]+(b[j]-a[j])*(s-a[k])/(b[k]-a[k]);
  }
  return 180;
}
export const times=previous.times.map(t=>edit(t,true));
export function prepare(){
  const seek=previous.prepare();
  return (s:number)=>seek(edit(s));
}
