export const story = [
  [0,"visitor","SHADOW ISLE   /   THE MORNING AFTER THE ELECTION","You’re Detective William."],
  [7,"report","GRANNY MAIZE   /   A STRANGE COMPLAINT","“My husband voted yesterday.”"],
  [12,"photo","FROM GRANNY’S PURSE","“That’s Eli. My husband.”"],
  [15,"widow","ELI COLE   /   VOTER NO. 07","“He died twelve years ago.”"],
  [19,"title","THE CASE OF THE IMPOSSIBLE VOTE","Dead Men Vote"],
  [22,"archive","WILLIAM’S OFFICE   /   ELECTION ARCHIVES","How long has this been happening?"],
  [29,"manifest","BALLOT TRANSPORT   /   SEVEN MATCHING SIGNATURES","One man collects every box."],
  [36,"swap","RECONSTRUCTION   /   LAST NIGHT","On the way to the count, Jack swaps the box."],
  [40,"burn","BEHIND TOWN HALL","The real ballots go up in smoke."],
  [44,"stand","A NEW ELECTION   /   GRANNY MAIZE","“This time, I’m running against Fatwell.”"],
  [49,"ledger","THE SHERIFF’S OFFICE","What stops him from doing it again?"],
  [55,"wire","THE SHERIFF’S PROPOSAL   /   BLOCKCHAIN","Every station keeps the same record."],
  [63,"before","A PUBLIC BALLOT   /   EXAMPLE","One of those stations belongs to Fatwell."],
  [70,"fear","TOWN SQUARE","Who would dare vote against him?"],
  [74,"ada","DR. ADA   /   THE ISLAND’S INVENTOR","“What if we could count votes we can’t read?”"],
  [80,"test","ZAMA FHE   /   THREE SAMPLE BALLOTS","Add the votes while they’re still encrypted."],
  [85,"stamp","BACK TO THE CASE   /   A SCRAP FROM THE FIRE","We can protect the vote. We still need evidence."],
  [91,"map","FOLLOW THE STAMP","Old Ruby Mine"],
  [94,"mine","OLD RUBY MINE   /   JACK’S HIDEOUT","Where did Jack bury the evidence?"],
  [102,"earth","ZAMA FHE   /   ENCRYPTED DISTANCE","The contract checks your guess."],
  [108,"find","ONE SQUARE NORTH","Try the next square."],
  [111,"book","EVIDENCE FOUND   /   JACK’S LEDGER","Payments from Fatwell to Jack."],
  [115,"support","TOWN SQUARE   /   THE LEDGER GOES PUBLIC","More evidence can win voters over."],
  [119,"fund","ANOTHER ENTRY   /   GRANNY’S CAMPAIGN FUND","Someone is stealing from the fund."],
  [123,"board","ZAMA FHE   /   ENCRYPTED IDENTITY","Who is the insider?"],
  [126,"interview","THREE NIGHTS   /   ONE QUESTION EACH","Watch their reactions."],
  [132,"window","OUTSIDE FATWELL’S OFFICE","The town is turning against him."],
  [135,"order","FATWELL’S LAST CHANCE","“Jack. Buy that detective’s vote.”"],
  [139,"offer","THE SALOON   /   JACK’S OFFER","“Fifty GOLD. Vote for Fatwell.”"],
  [144,"bribe","THE DEAL","Take the money."],
  [148,"coins","ZAMA   /   ERC-7984","Public deal. Encrypted balance."],
  [150,"vote","ELECTION DAY   /   WILLIAM’S CHOICE","Granny Maize"],
  [154,"booth","VOTING BOOTH   /   ZAMA FHE","William’s choice is encrypted on his device."],
  [157,"demand","JACK   /   OUTSIDE TOWN HALL","“Show me the receipt.”"],
  [159.5,"after","FATWELL’S SCREEN   /   WITH ZAMA","He can see you voted. He can’t see who for."],
  [163,"count","CONFIDENTIAL COMPUTER   /   21 VOTES","Only the totals are revealed."],
  [169,"verify","CASE REVIEW   /   LOCAL SIMULATION","Check the clues. Keep the ballot sealed."],
  [171.8,"return","THE NEXT MORNING   /   GRANNY MAIZE","“We won, dear.”"],
  [177.6,"end","POWERED BY ZAMA","Dead Men Vote"],
] as const;
export type Shot = typeof story[number][1];
export const runtime = 180;
export const acts = [0,22,44,63,85,115,135,163];
export function frame(seconds:number) {
  let i=story.length-1;
  while(i>0 && seconds<story[i][0]) i--;
  const [start,id,kicker,line]=story[i];
  const length=(story[i+1]?.[0]??runtime)-start;
  const act=acts.filter(s=>seconds>=s).length;
  return {act,start,id,kicker,line,length,t:seconds-start};
}

// The game advances through its required phases off camera between the mine and the interviews.
const beats = [[0,0],[7,54],[100,64],[110.5,78],[119,97],[126.25,99],
  [128.25,102],[130.25,105],[131.6,109],[147.7,125],[154,144],[169,157],[169.4,160]];
export function replayTime(seconds:number) {
  let i=beats.length-1;
  while (i>0 && seconds<beats[i][0]) i--;
  return beats[i][1];
}
