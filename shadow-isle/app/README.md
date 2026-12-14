# Dead Men Vote · Frontend

[Play](https://deadmanvote.whitescaleapps.com/) · [Developer guide](../README.md) · [Game contract](../contracts/contracts/ShadowIsleCase.sol)

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

The browser renders Shadow Isle with React Three Fiber and Three.js. Vite builds the client. Start with the [local setup](../README.md#run-locally), including the parent package for the faucet.

## Choose a mode

| Route | Purpose | Chain behavior |
| --- | --- | --- |
| `/` | Start or resume the investigation on Sepolia | Uses the configured case contract and browser wallet |
| `/?demo` | Practice the full game without funding | Simulated rules and tab-local progress |
| `/?pitch=v9` | Watch the three-minute Case 02 reconstruction | Reads archived data without signing transactions |
| `/?pitch=v10` | Read the timed narration for the film | No wallet, game audio or transactions |
| `/?pitch=v10&clean=1` | Watch the replay without narration captions | Uses the same archive as V9 |
| `/#case` | Developer page for starting a case and testing a dig | Can send Sepolia transactions |
| `/#pipa` | Developer page for testing encryption and decryption | Uses the separate PipaFHE contract |

The [mode selector](src/menu/mode.ts) falls back to simulation if no case address is configured. Confirm that the title screen says **Sepolia** when checking the deployment.

Older automatic film links from V2 through V6 now play V9. V7 and V8 retain their original edits and share scenes with the current replay.

## Follow a dig through the code

1. The [mission tracker](src/game/mission.ts) directs the player to the mine. The [interaction handler](src/game/interact.ts) connects the world to game actions.
2. The [store](src/game/store.ts) uses the [chain adapter](src/game/chainApi.ts) or [local simulation](src/game/demoApi.ts). A real dig submits the selected tile and reads the resulting hint and evidence handles.
3. The [session](src/fhe/session.ts) manages the test wallet and gas. The [relayer wrapper](src/fhe/relayer.ts) requests decryption for the authorized player. The browser retains observations for the [Case File checks](src/game/verify.ts).
4. Press **J** for [Judge’s Eye](src/game/JudgePanel.tsx). After the reveal, compare saved hints with the distances calculated from the opened coordinates.

## Troubleshooting

- **No gas** — check the [faucet configuration](../README.md#sepolia-and-hosting) or use Local Demo to try the controls.
- **Result pending** — wait for the receipt and decryption. If the mission card says **Record result**, the vote has already been cast. Use that action to record the totals.
- **Skipped checks** — use the same browser profile from the start of a case through the reveal. A separate browser lacks earlier private observations.
- **Slow rendering** — lower Graphics in Settings. Hold Space to skip a scene and use M to travel.

## English dialogue

English voices are enabled by default. The Settings switch keeps subtitles visible and restores the short reaction sounds when disabled. Character speech, the narrator and selected questions use local MP3 files. Each clip is loaded when its subtitle appears. Skipping the line stops playback. If loading fails, the game tries an English voice installed on the device.

Run `node scripts/voices.mjs` from `app` with Node 24 to check the voice bank, cutscene scores and sunset conversation. The bank in `scripts/english.json` lists each character's Kokoro voice, speed, pitch and exact subtitles. When changing dialogue, update the corresponding lines there too. For a dynamic line, include each possible final subtitle. Text beginning with an asterisk is a stage direction and uses the narrator without the leading asterisk.

To render missing clips locally, install FFmpeg and run `npm install --prefix node_modules/.studio kokoro-js@1.2.1`. Put the Kokoro ONNX model from [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) under `node_modules/.studio/model` with `config.json`, `tokenizer.json`, `tokenizer_config.json` and `onnx/model_quantized.onnx`. Run `node scripts/voices.mjs --render`, then rerun the check. Set `VOICE_ROLE` to a single speaker ID to limit rendering. Only the resulting files in `public/audio/en` are needed at runtime.
