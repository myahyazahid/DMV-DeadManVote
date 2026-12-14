export const story = [
  [0,"roll","GRANNY MAIZE   /   SHADOW ISLE","“My husband voted yesterday.”"],
  [6,"widow","ELI COLE   /   VOTER NO. 07","“He’s been dead for twelve years.”"],
  [12,"title","A SHADOW ISLE MYSTERY","Dead Men Vote"],
  [15,"campaign","THE NIGHT BEFORE   /   GOVERNOR FATWELL","Seven elections. Twenty-eight years."],
  [19,"swap","MIDNIGHT   /   TOWN HALL","Jack switches the ballot box."],
  [23,"burn","BEHIND TOWN HALL","The real ballots go up in flames."],
  [26,"stand","GRANNY MAIZE   /   A NEW ELECTION","“This time, I’m running against him.”"],
  [30,"brief","YOU ARE DETECTIVE WILLIAM","Expose Fatwell before the new vote."],
  [35,"ledger","THE SHERIFF’S PLAN","Who checks the count if one man holds the book?"],
  [40,"wire","BLOCKCHAIN TELEGRAPH   /   A PUBLIC RECORD","Give every station a copy."],
  [46,"before","PUBLIC BALLOTS   /   WHAT COULD GO WRONG?","Fatwell could see who voted against him."],
  [52,"ada","DR. ADA   /   ZAMA FHE","“What if we could count sealed votes?”"],
  [58,"stamp","THE ONLY CLUE THAT SURVIVED THE FIRE","A stamp from the old mine."],
  [62,"map","FOLLOW THE STAMP","Old Ruby Mine"],
  [65,"mine","OLD RUBY MINE   /   HIDDEN COORDINATES","Where did Jack bury the evidence?"],
  [73,"earth","ZAMA FHE   /   ENCRYPTED DISTANCE","The contract checks your guess."],
  [79,"support","EVIDENCE FOUND   /   JACK’S LEDGER","More evidence gives Maize a better chance."],
  [83,"fund","GRANNY’S CAMPAIGN   /   FOUR CONTRIBUTORS","Every night, someone steals from the fund."],
  [90,"board","ZAMA FHE   /   SECRET IDENTITY","One of them is the insider."],
  [94,"interview","THREE NIGHTS   /   ONE QUESTION EACH","Watch their reactions."],
  [102,"accused","ACCUSATION   /   CASE EVIDENCE","The town is listening."],
  [105,"order","FATWELL’S OFFICE","“Jack. Buy that detective’s vote.”"],
  [110,"offer","THE SALOON   /   JACK’S DEAL","“Fifty GOLD. Vote for Fatwell.”"],
  [117,"bribe","TAKE THE DEAL?","Accept 50 GOLD"],
  [122,"coins","ZAMA   /   ERC-7984","The bribe is public. Your balance stays private."],
  [128,"voters","ELECTION DAY   /   SHADOW ISLE","Twenty townspeople. One detective."],
  [133,"vote","WILLIAM’S CHOICE","Granny Maize"],
  [138,"booth","VOTING BOOTH   /   ZAMA FHE","Your device encrypts your choice."],
  [145,"demand","JACK   /   OUTSIDE TOWN HALL","“Well? Show me the receipt.”"],
  [149,"after","FATWELL’S SCREEN   /   WITH ZAMA","He can see you voted. He can’t see who for."],
  [154,"count","SIMULATED RESULT   /   21 VOTES","Reveal only the total."],
  [163,"verify","VERIFICATION TERMINAL   /   CASE REVIEW","Check the clues. Keep the vote sealed."],
  [167,"receipt","SEPOLIA   /   SEPARATE CASE","Follow the public record"],
  [170,"return","THE NEXT MORNING   /   GRANNY MAIZE","“We won, dear.”"],
  [177,"end","POWERED BY ZAMA","Dead Men Vote"],
] as const;
export type Shot = typeof story[number][1];
export const runtime = 180;
export const acts = [0,15,35,58,83,105,128,163];
export function frame(seconds:number) {
  let i=story.length-1;
  while(i>0 && seconds<story[i][0]) i--;
  const [start,id,kicker,line]=story[i];
  const length=(story[i+1]?.[0]??runtime)-start;
  const act=acts.filter(s=>seconds>=s).length;
  return {act,start,id,kicker,line,length,t:seconds-start};
}

// The game advances through its required phases off camera between the mine and the interviews.
const beats = [[0,0],[30,54],[71,64],[78,78],[83,97],[94.5,99],
  [97,102],[99.5,105],[102,109],[121,125],[138,144],[163,157],[164.2,160]];
export function replayTime(seconds:number) {
  let i=beats.length-1;
  while (i>0 && seconds<beats[i][0]) i--;
  return beats[i][1];
}
