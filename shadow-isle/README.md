# Dead Men Vote · Developer guide

[Play the game](https://deadmanvote.whitescaleapps.com/) · [Walkthrough and evidence](../README.md) · [Frontend](app/README.md) · [Contracts](contracts/README.md) · [Credits](docs/CREDITS.md)

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

Shadow Isle is the setting. The directory name, contract name and browser storage keys retain that name.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root. The first install supplies the faucet module. The second installs the Vite client.

```sh
cd shadow-isle
npm ci
cd app
npm ci
npm run dev
```

Open the URL printed by Vite. Append `?demo` for an offline case simulation after the app has loaded. No wallet, keys or contract deployment are needed for this mode. For Sepolia, use the base URL and configure gas funding as described below. [Addresses and ABIs](app/src/contracts/) ship with the client.

## How a move reaches Sepolia

```mermaid
flowchart TD
    A[Mission and player input] --> B{Game mode}
    B -->|Local Demo| C[In-browser simulation]
    B -->|Sepolia| D[Browser session and chain API]
    D -->|Private input| E[Zama Relayer SDK]
    E -->|Encrypted input and proof| D
    D -->|Signed transaction| F[ShadowIsleCase]
    F -->|Authorized mint| G[GoldToken]
    F -->|Ciphertext handles| D
    D -->|Authorized decryption request| H[Zama relayer and key network]
    H -->|Player result or public values with proof| D
    D -->|Tally and proof| F
```

The [mission tracker](app/src/game/mission.ts) reads state from the [game store](app/src/game/store.ts). The store delegates moves to the [Sepolia adapter](app/src/game/chainApi.ts) or the [simulation](app/src/game/demoApi.ts). The simulation cannot establish that an encrypted computation or a transaction took place.

For a dig, the client submits public coordinates. The contract computes the nearest remaining distance over encrypted locations and authorizes the player to decrypt a hint. For a ballot, the [relayer adapter](app/src/fhe/relayer.ts) first encrypts the choice in the browser. The contract receives an encrypted input and proof, counts the ballot and permits public decryption of both candidate totals.

## Who can read what

| Mechanic | Visible during play | Restricted during play | Released at case close |
| --- | --- | --- | --- |
| Mine | Dig coordinates and count | Contract holds box locations. Player can read hints and evidence. | Six coordinates and final evidence score |
| Duel | Round count | Player submits an encrypted move and reads the result. Rusty's moves are sealed. | Rusty's three moves |
| Investigation | Interview and accusation targets, optional fund threshold result | Contract holds the insider and fund. Player receives noisy clues and the accusation result. | Insider index and final fund |
| Saloon | Acceptance and the fixed 50 GOLD reward are inferable from the call and rules | The holder can decrypt their token balance. | No balance disclosure |
| Election | Participation, then both totals after public decryption | The ballot is encrypted before submission. | No individual ballot disclosure |

The game is single-player. The other 20 ballots come from simulated citizens. Addresses, transaction order and timing are public. Encryption does not hide actions such as accepting a bribe or prevent inference from public information.

## Verification and limits

**In the game**, open the Case File and select **Verify this case**. The [six checks](app/src/game/verify.ts) compare the original encrypted references, validate the decryption signatures through the KMS verifier, replay dig hints, compare duel outcomes, check the accusation and confirm a recorded total of 21 votes. Browser history is needed for some comparisons. A skipped check means evidence was unavailable. It is not a pass.

**From the terminal**, run these commands in `shadow-isle/app` after installation. They read [Case 02](app/src/pitch/v7/sepolia.json) and query Sepolia without sending a transaction.

```sh
node --experimental-strip-types scripts/verify-v7.mjs
```

Expected output for the archived deployment:

```text
Sepolia case 2 22 transactions, 12 revealed values. Tally, handles and KMS proof verified.
```

If the provider cannot serve historical state, set `SEPOLIA_AUDIT_RPC` to a Sepolia archive RPC and retry. The audit compares the opening and closing handles, matches the recorded events, checks the ballot input handle and tally event, and verifies the signed public values. The private votes and individual random draws cannot be reconstructed from the tally. See [randomness and scoring](contracts/README.md#randomness-and-scoring) for the sampling limits.

## Test and build

From `shadow-isle/app` with Node.js 24:

```sh
node --experimental-transform-types --test scripts/*.test.mjs
node scripts/check-demo.mjs
npm run build
```

The frontend tests cover missions, digging, case logic and cutscenes. The demo script exercises both election outcomes. The production build writes to `app/dist`. For the separate mock FHEVM suite, run `npm ci` then `npm test` in `shadow-isle/contracts`. Passing mock tests alone does not establish Sepolia execution.

## Sepolia and hosting

- The default game creates a browser-local test wallet. The session key and saved clues live in this browser. Clearing site data can remove access to the wallet and the history needed for verification. Do not send real funds.
- The [faucet](api/faucet.ts) supplies test gas. For local development configure `FAUCET_PRIVATE_KEY` for a dedicated, funded Sepolia faucet account in the ignored `shadow-isle/.env`. Restart Vite and use localhost. The [dev middleware](app/vite.config.ts) accepts only local requests. Never expose a private key through a `VITE_` variable.
- The default top-up is 0.02 Sepolia ETH. Accounts with at least 0.005 ETH cannot claim. Daily defaults are three claims per IP and two per address. For persistent counters across serverless instances, configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` server-side. Check `GET /api/faucet` if funding fails.
- Use `shadow-isle` as the Vercel project root. [vercel.json](vercel.json) installs both dependency sets and builds the client. Configure server variables in the hosting environment. A static copy of `app/dist` alone does not serve the faucet.
- Optional browser settings are listed in [config.ts](app/src/config.ts). If using a separately hosted faucet, set `VITE_FAUCET_URL`. For a fresh deployment, follow the [contract guide](contracts/README.md#deploy-a-separate-instance).
