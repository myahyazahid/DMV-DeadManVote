export const story = [
  [0,"dawn","SHADOW ISLE   /   ELECTION DAY","Another year. The same governor."],
  [6,"campaign","GOVERNOR FATWELL","Twenty-eight years in office."],
  [10,"custody","TOWN HALL   /   AFTER THE POLLS CLOSE","Fatwell controls the only ballot box."],
  [15,"swap","TOWN HALL   /   MIDNIGHT","Jack swaps the box."],
  [19,"burn","BEHIND TOWN HALL","The originals go up in smoke."],
  [23,"grave","VOTER ROLL    /    ELI COLE","Voted yesterday. Buried in 1892."],
  [27,"title","A SHADOW ISLE MYSTERY","Dead Men Vote"],
  [30,"ledger","THE SHERIFF’S PLAN","With the ballots gone, who can check the count?"],
  [39,"wire","BLOCKCHAIN TELEGRAPH   /   PUBLIC RECORD","Every station gets the same record."],
  [45,"before","BEFORE   /   PUBLIC BALLOT EXAMPLE","Fatwell can see who voted against him."],
  [52,"ada","DR. ADA   /   SHADOW ISLE LAB","“What if we could count sealed votes?”"],
  [59,"booth","VOTING BOOTH   /   ZAMA FHE","Seal the choice before it leaves the booth."],
  [66,"compute","CONFIDENTIAL COMPUTER   /   THREE SAMPLE VOTES","Add the votes while they’re encrypted."],
  [74,"exampleTotal","DR. ADA’S TEST   /   REVEAL THE TOTAL","Two for Maize. One for Fatwell."],
  [79,"mission","SHERIFF’S OFFICE   /   DETECTIVE WILLIAM","“Find the missing ballots.”"],
  [85,"map","A MINER’S STAMP","Old Ruby Mine"],
  [88,"mine","OLD RUBY MINE","Dig here?"],
  [96,"earth","ZAMA    /    ENCRYPTED DISTANCE","How close was my guess?"],
  [104,"board","A LEDGER IN THE DIRT","More evidence can win voters over."],
  [109,"interview","THREE INTERVIEWS","Who took the money?"],
  [115,"order","FATWELL’S OFFICE","“Find that detective.”"],
  [121,"offer","THE SALOON","“Fifty GOLD for your vote.”"],
  [126,"bribe","A DEAL?","Take the 50 GOLD"],
  [130,"coins","ZAMA    /    ERC-7984","The payment is visible. The balance is private."],
  [137,"voters","TOWN HALL","Twenty townspeople. One detective."],
  [142,"vote","THE SECRET BALLOT","Granny Maize"],
  [147,"send","WILLIAM’S BOOTH   /   CAST VOTE","The receipt leaves out William’s choice."],
  [151,"after","AFTER   /   ZAMA FHE","Fatwell can’t check if his bribe worked."],
  [156,"count","CONFIDENTIAL COMPUTER   /   21 VOTES","Only the final tally is revealed."],
  [162,"verify","VERIFICATION TERMINAL   /   TOWN HALL","Check the case against its public record."],
  [167,"receipt","SEPARATE SEPOLIA CASE","Public transaction records"],
  [172,"celebrate","SHADOW ISLE   /   THE NEXT MORNING","A new governor."],
  [176,"end","POWERED BY ZAMA","Dead Men Vote"],
] as const;
export type Shot = typeof story[number][1];
export const runtime = 180;
export function frame(seconds:number) {
  let i=story.length-1;
  while(i>0 && seconds<story[i][0]) i--;
  const [start,id,kicker,line]=story[i];
  const length=(story[i+1]?.[0]??runtime)-start;
  return {start,id,kicker,line,length,t:seconds-start};
}

// Map edits to the original deterministic case.
const beats = [[0,0],[79,54],[94,64],[104,78],[109,97],[109.3,99],
  [110.8,102],[112.3,105],[113.8,109],[129,125],[147,144],[162,157],[163.2,160]];
export function replayTime(seconds:number) {
  let i=beats.length-1;
  while (i>0 && seconds<beats[i][0]) i--;
  return beats[i][1];
}
