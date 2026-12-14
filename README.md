# Dead Men Vote

**Ezra Pike voted in 1882. He died in 1871. Who cast his ballot?**

You play Detective William on Shadow Isle. Recover the original ballot boxes, identify the campaign insider and cast a secret vote. Anyone can follow your transactions on Ethereum Sepolia. To solve the case, you still have to follow the clues.

**[Play on Sepolia](https://deadmanvote.whitescaleapps.com/)** · [Try the local simulation](https://deadmanvote.whitescaleapps.com/?demo) · [Inspect Case 02](#verify-case-02) · [Run locally](shadow-isle/README.md)

![Six scenes from Dead Men Vote showing Shadow Isle, Ezra’s grave, a dig, the suspects, the election and case verification](shadow-isle/docs/gameplay.jpg)

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

## Play a case

Use a desktop browser with WebGL, a mouse and a keyboard. Select **Sepolia** and **Start on Sepolia**. The game creates a test wallet in this browser and requests Sepolia gas from the faucet when needed. Keep the same browser profile until you verify the case. Use only test funds.

| Stop | What to do | What to look for |
| --- | --- | --- |
| Old Ruby Mine | Search the brown tiles for three boxes in up to twelve digs. | Your coordinates are public. Your distance hint is private during play. |
| Dusty Hollow | Meet Rusty at the Sheriff’s Office and play three rounds. | His moves were sealed when the case opened. Winning the match adds one evidence point. |
| Willow Valley | Pass a night at Dr. Ada’s lab, interview one suspect and repeat for three nights. Return to the lab to accuse someone. | A clue can be wrong. Compare notes before risking an accusation. A correct call earns two points. |
| Town Hall | Optionally visit the Saloon, then vote, record the result and open the Case File. | Evidence changes the odds for 20 simulated voters. Your vote is the 21st. Select **Verify this case** to review the evidence. |

**Controls** — WASD to move, mouse to look, E to interact, M to travel, N for notes, J for Judge’s Eye. Open the mission card for your next objective. Hold Space to skip a scene.

**Local Demo** runs the same story in a simulation without FHE or transactions. Choose it to explore the game while the faucet is unavailable. Choose Sepolia to evaluate confidentiality and verification.

## Why encrypt the clues?

A public list of box coordinates would turn a twelve-dig puzzle into a lookup. Instead, the contract measures the distance from your guess to the nearest undiscovered box while the coordinates remain encrypted. Only your wallet gets permission to decrypt the hint.

At the end, the rules change. The contract releases the coordinates so you can replay every dig. Your individual ballot stays sealed even after the case closes.

| During play | After the reveal |
| --- | --- |
| ![Private distance hint after a dig at Old Ruby Mine](shadow-isle/docs/mine.png) | ![Case File showing verification checks](shadow-isle/docs/case.png) |

[Read the privacy model and verification limits](shadow-isle/README.md#who-can-read-what) · [Inspect the game contract](shadow-isle/contracts/contracts/ShadowIsleCase.sol) · [Explore the frontend](shadow-isle/app/)

## Verify Case 02

The [archived Sepolia run](shadow-isle/app/src/pitch/v7/sepolia.json) contains **22 transactions** from blocks 12,328,387 to 12,328,424. Granny Maize won **15–6**. Other games can produce different results.

1. Inspect the [opening transaction](https://eth-sepolia.blockscout.com/tx/0xe96f6e1b6d26bf23b7d86e6254f5cbbfd74fec1275528852fbc49fe179627ecb), [recorded tally](https://eth-sepolia.blockscout.com/tx/0xf9af0a232c3b1f6ad4f6762ef9ce414bea462c487357e0c4881fd6a8aa47778d) and [case reveal](https://eth-sepolia.blockscout.com/tx/0x3ae6d46354f0c56b4a993af9ce4051e956161e35aa7a6d65d924a7e062f2279c).
2. From a fresh clone with Node.js 24 and npm, run the [read-only audit](shadow-isle/app/scripts/verify-v7.mjs). It needs a Sepolia RPC with historical state access. No wallet or gas is required.

```sh
cd shadow-isle/app
npm ci
node --experimental-strip-types scripts/verify-v7.mjs
```

The audit compares transaction events and encrypted references against the archive, checks the recorded totals and verifies the signed decryption of 12 case values. It does not recover the player's vote.

The [three-minute in-engine replay](https://deadmanvote.whitescaleapps.com/?pitch=v9) reconstructs this case. It skips the duel for time and illustrates private reactions and a possible vote. It submits no new transactions.

## Developer resources

- [Setup, architecture, tests and deployment](shadow-isle/README.md)
- [Smart contracts and Sepolia addresses](shadow-isle/contracts/README.md)
- [Frontend, game modes and audio](shadow-isle/app/README.md)
- [Asset credits](shadow-isle/docs/CREDITS.md) · [Original planning notes in Indonesian](PROJECT-INDEX.md)
