// Read-only audit. No account keys or transaction submission.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createPublicClient,http,parseAbi,decodeFunctionData,decodeEventLog,decodeAbiParameters } from "viem";
import { sepolia } from "viem/chains";
import { abi } from "../src/contracts/ShadowIsleCase.abi.ts";
const record=JSON.parse(readFileSync(new URL("../src/pitch/v7/sepolia.json",import.meta.url),"utf8"));
const {contract:address,transactions:tx,player,proof}=record;
const client=createPublicClient({chain:sepolia,transport:http(process.env.SEPOLIA_AUDIT_RPC||"https://sepolia.drpc.org")});
assert.equal(await client.getChainId(),record.chainId);
const read=async block=>client.readContract({abi,address,functionName:"getCase",args:[player],blockNumber:BigInt(block)});
const first=await read(tx[0].block),last=await read(tx.at(-1).block);
const sealed=c=>[...c.evX,...c.evY,...c.npcMoves,c.moleIdx];
assert.equal(first.phase,1);
assert.equal(last.phase,5);
assert.equal(first.caseNumber,last.caseNumber);
assert.deepEqual(sealed(first),record.opening);
assert.deepEqual(sealed(last),record.opening);
assert.deepEqual([...sealed(last),last.evidence,last.fund],record.revealed);
const logs=await client.getLogs({address,fromBlock:BigInt(tx[0].block),toBlock:BigInt(tx.at(-1).block)});
const events=logs.map(l=>({...decodeEventLog({abi,topics:l.topics,data:l.data}),hash:l.transactionHash,block:Number(l.blockNumber)}));
const actions=events.filter(e=>e.args.player===player);
assert.equal(actions.length,tx.length);
for(const [i,row] of tx.entries()){
  const {hash,block,name,event,inputHandle,...detail}=row;
  const item=actions[i];
  assert.equal(hash,item.hash);
  assert.equal(block,item.block);
  assert.equal(event,item.eventName);
  assert.deepEqual({player,...detail},item.args);
  assert.equal(name,({CaseStarted:"startCase",Dug:"dig",DuelRound:"duelMove",NightDone:"nightDeposit",Interrogated:"interrogate",FundAnnounced:"announceFund",Accused:"accuse",BribeAccepted:"acceptBribe",VoteCast:"castVote",ElectionRecorded:"recordElection",CaseRevealed:"revealCase"})[event]);
  if(name==="castVote"){
    const ballot=await client.getTransaction({hash});
    assert.equal(decodeFunctionData({data:ballot.input,abi}).args[0],inputHandle);
  }
}
const tally=tx.find(t=>t.name==="recordElection");
const verified=events.find(e=>e.eventName==="PublicDecryptionVerified"&&e.hash===tally.hash);
assert.deepEqual(verified.args.handlesList,[last.maizeVotes,last.fatwellVotes]);
assert.deepEqual(decodeAbiParameters([{type:"uint8"},{type:"uint8"}],verified.args.abiEncodedCleartexts),[tally.maizeVotes,tally.fatwellVotes]);
const values=decodeAbiParameters(record.revealed.map(()=>({type:"uint256"})),proof.abiEncodedClearValues);
assert.deepEqual(values.map(String),record.revealed.map(h=>proof.clearValues[h]));
const kms=parseAbi(["function verifyDecryptionEIP712KMSSignatures(bytes32[] handlesList, bytes decryptedResult, bytes decryptionProof) returns (bool)"]);
const {result}=await client.simulateContract({abi:kms,address:record.kmsVerifier,functionName:"verifyDecryptionEIP712KMSSignatures",account:player,args:[record.revealed,proof.abiEncodedClearValues,proof.decryptionProof]});
assert(result&&BigInt(record.kmsResult)===1n);
console.log("Sepolia case",first.caseNumber,tx.length,"transactions,",values.length,"revealed values. Tally, handles and KMS proof verified.");
