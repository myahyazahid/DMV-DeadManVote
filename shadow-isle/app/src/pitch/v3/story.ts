export const story = [
  [0,"dawn","SHADOW ISLE   /   ELECTION DAY","Another year. The same governor."],
  [6,"campaign","GOVERNOR FATWELL","Twenty-eight years in office."],
  [10,"swap","TOWN HALL   /   MIDNIGHT","One box goes missing."],
  [14,"burn","BEHIND TOWN HALL","The originals go up in smoke."],
  [18,"grave","VOTER ROLL    /    ELI COLE","Voted yesterday. Buried in 1892."],
  [22,"title","A SHADOW ISLE MYSTERY","Dead Men Vote"],
  [25,"ledger","THE TOWN’S PROPOSAL","Give everyone a copy of the count."],
  [31,"chain","PUBLIC LEDGER    /    ILLUSTRATION","Anyone can check the record."],
  [38,"spy","A PUBLIC BALLOT","Fatwell can check who obeyed him."],
  [45,"question","THE DILEMMA","Can we check the count without seeing each vote?"],
  [48,"example","ZAMA   /   THREE EXAMPLE BALLOTS","One for Maize. Zero for Fatwell."],
  [55,"lock","01    /    ENCRYPT","Each voter seals their own choice."],
  [59,"sum","02    /    HOMOMORPHIC ADDITION","The contract adds the sealed values."],
  [65,"open","03    /    OPEN ONLY THE TOTAL","Maize  2     ·     Fatwell  1"],
  [70,"mission","SHERIFF’S OFFICE","Three missing boxes. One burnt ballot."],
  [76,"map","A MINER’S STAMP","Old Ruby Mine"],
  [79,"mine","OLD RUBY MINE","Dig here?"],
  [87,"earth","ZAMA    /    ENCRYPTED DISTANCE","How close was my guess?"],
  [95,"board","A LEDGER IN THE DIRT","Someone inside is stealing campaign money."],
  [100,"standoff","THE SHERIFF’S CHALLENGE","Rusty’s moves are already sealed."],
  [105,"duel","ROUND ONE","Dodge"],
  [109,"interview","THREE INTERVIEWS","Who took the money?"],
  [115,"order","FATWELL’S OFFICE","“Find that detective.”"],
  [121,"offer","THE SALOON","“Fifty GOLD for your vote.”"],
  [126,"bribe","A DEAL?","Take the 50 GOLD"],
  [130,"coins","ZAMA    /    ERC-7984","The payment is visible. The balance is private."],
  [137,"voters","TOWN HALL","Twenty townspeople. One detective."],
  [142,"vote","THE SECRET BALLOT","Granny Maize"],
  [147,"sealed","FATWELL’S COPY","All he can see is ciphertext."],
  [152,"tally","ZAMA    /    21 SEALED BALLOTS","The same addition, now with 21 votes."],
  [158,"result","SIMULATED ELECTION RESULT","Maize wins"],
  [162,"file","CASE FILE","Review the clues"],
  [166,"receipt","SEPARATE SEPOLIA CASE","Public transaction records"],
  [170,"celebrate","SHADOW ISLE   /   THE NEXT MORNING","A new governor."],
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
const beats = [[0,0],[70,54],[85,64],[95,78],[108,90],[109,97],[109.3,99],
  [110.8,102],[112.3,105],[113.8,109],[129,125],[147,144],[162,157],[163.2,160]];
export function replayTime(seconds:number) {
  let i=beats.length-1;
  while (i>0 && seconds<beats[i][0]) i--;
  return beats[i][1];
}
