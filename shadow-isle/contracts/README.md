# Dead Men Vote · Smart contracts

[Player guide](../../README.md) · [Privacy model](../README.md#who-can-read-what) · [Case 02 audit](../app/scripts/verify-v7.mjs)

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

## Sepolia deployment

The client uses Ethereum Sepolia, chain ID `11155111`. The [address book](../app/src/contracts/addresses.json) supplies defaults. Client environment variables can override these addresses.

| Contract | Role | Explorer |
| --- | --- | --- |
| [ShadowIsleCase](contracts/ShadowIsleCase.sol) | State machine for each player's investigation and election | [0xD133c0dd952DA89e61C5aDc318B9129484E6e817](https://eth-sepolia.blockscout.com/address/0xD133c0dd952DA89e61C5aDc318B9129484E6e817) |
| [GoldToken](contracts/GoldToken.sol) | ERC-7984 confidential GOLD balances. The designated case contract can mint the optional reward. | [0xB8Eb10E334E55bb84bADeE3dD806da457a431659](https://eth-sepolia.blockscout.com/address/0xB8Eb10E334E55bb84bADeE3dD806da457a431659) |
| [PipaFHE](contracts/PipaFHE.sol) | Standalone encryption and decryption exercise, outside the main case | [0x222BbBd64f79F3Fd2449482Cc5B3d1bdcFB3fC27](https://eth-sepolia.blockscout.com/address/0x222BbBd64f79F3Fd2449482Cc5B3d1bdcFB3fC27) |

## One case in contract calls

| Call | What changes |
| --- | --- |
| `startCase` | Generates three pairs of box coordinates, three NPC moves and one insider index. Saves encrypted references for the case. |
| `dig` | Reads a public tile, compares it with each remaining box, updates encrypted evidence and grants the player access to the hint. |
| `duelMove` × 3 | Checks an encrypted move against Rusty’s sealed move. A match win adds one point, a loss subtracts one down to zero, and a draw leaves the score unchanged. |
| `nightDeposit`, `interrogate` | The lab processes deposits and theft. The player can question one suspect per night. |
| `announceFund`, `accuse` | Optionally publish whether the fund reached 120. A correct accusation adds two points. |
| `acceptBribe` | Optionally mint 50 GOLD. The call is public and does not bind the ballot. |
| `castVote` | Accept the encrypted choice and input proof. Count 20 NPC votes and make the two encrypted totals publicly decryptable. |
| `recordElection` | Check the decryption signatures against the tally handles with `FHE.checkSignatures` before recording totals. |
| `revealCase` | Make the ten original secrets plus final evidence and fund publicly decryptable. The individual ballot is excluded. |

## Randomness and scoring

- **Mine.** For each remaining box, distance is the larger of the horizontal and vertical offsets. The hint is `3 − min(nearest distance, 3)`. The values 0, 1, 2 and 3 mean cold, warm, hot and found. A previously collected box is ignored.
- **Sampling.** The contract draws encrypted random bytes on-chain. Reducing a byte modulo six for coordinates or modulo three for NPC moves introduces a small bias. Independent draws can put more than one box on a tile. The contract counts all matches there.
- **Interviews.** One of four suspects is the insider. Each clue flips the truth with probability 1/4. Repeating a question can produce a different answer.
- **Election.** Each NPC draws an encrypted integer from 0 through 63. A draw below `26 + 5 × min(evidence, 6)` counts for Maize. At zero evidence the probability is 26/64. At six or more points it is 56/64. The player contributes one additional ballot.

The archive checks that sealed references stayed consistent and the disclosed values have valid signatures. These checks do not prove a uniform distribution or expose individual voter choices.

## Test locally

Run from `shadow-isle/contracts` using Node.js 24 and npm.

```sh
npm ci
npm run compile
npm test
```

Hardhat uses a local mock FHEVM by default. See the [case tests](test/ShadowIsleCase.ts) and [FHE pipeline tests](test/PipaFHE.ts). To verify a historical run against Sepolia, use the [read-only audit instructions](../../README.md#verify-case-02).

## Deploy a separate instance

Skip this step to play the published deployment. A fresh deployment spends Sepolia ETH and changes the destinations of subsequent calls after syncing. Use a dedicated testnet deployer. Configure its key interactively with Hardhat. Set `SEPOLIA_RPC_URL` through Hardhat vars if the default endpoint is unsuitable.

```sh
npx hardhat vars set PRIVATE_KEY
npm run deploy:sepolia
cd ../app
npm run sync
```

Review the generated address and ABI changes before building. Historical Case 02 continues to refer to the original deployment.

Built from the [Zama FHEVM Hardhat template](https://github.com/zama-ai/fhevm-hardhat-template). See the [template license](LICENSE).
