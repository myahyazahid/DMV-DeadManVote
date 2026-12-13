# app/ (Vite + React + TS)

- Halaman utama: game. klik dunia lalu gerakkan mouse untuk menoleh (Esc melepas kursor), WASD jalan dan geser, Shift lari, Spasi lompat, E atau klik interaksi, M peta, J Judge's Eye. Di cutscene: ketuk Spasi lanjut, tahan Spasi atau tombol Skip scene untuk melewati. `?demo` = simulasi tanpa FHE dan tanpa chain.
  - `src/world/` dunia 3D (isi tiap peta di `places/`, hewan di `toon/animals.ts`), `src/game/` aturan dan panel, `src/cutscene/` cutscene (isi ceritanya di `scripts.ts`), `src/audio/` suara.
- `#case` (THP04, halaman uji, tidak ditautkan dari game): **Mulai Kasus** → burner wallet dibuat di browser → faucet isi gas → `startCase` → grid galian 6×6, petunjuk didekripsi tanpa popup. Ada opsi "Pakai MetaMask sendiri".
- `#pipa` (THP01, halaman uji): uji pipa FHE (roll, user decryption, input terenkripsi, public decryption + verifikasi).

```bash
npm install
npm run sync      # salin ABI + alamat dari ../contracts (setelah compile/deploy)
npm run dev
```

Kode FHE yang dipakai ulang: `src/fhe/relayer.ts` (enkripsi, userDecrypt, publicDecrypt), `src/fhe/session.ts` (burner, MetaMask, faucet), `src/fhe/tx.ts`.

## English dialogue

English voices are enabled by default. The Settings switch keeps subtitles visible and restores the short reaction sounds when disabled. Character speech, the narrator and selected questions use local MP3 files. Each clip is loaded when its subtitle appears. Skipping the line stops playback. If loading fails, the game tries an English voice installed on the device.

Run `node scripts/voices.mjs` from `app` with Node 24 to check the voice bank, cutscene scores and sunset conversation. The bank in `scripts/english.json` lists each character's Kokoro voice, speed, pitch and exact subtitles. When changing dialogue, update the corresponding lines there too. For a dynamic line, include each possible final subtitle. Text beginning with an asterisk is a stage direction and uses the narrator without the leading asterisk.

To render missing clips locally, install FFmpeg and run `npm install --prefix node_modules/.studio kokoro-js@1.2.1`. Put the Kokoro ONNX model from [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) under `node_modules/.studio/model` with `config.json`, `tokenizer.json`, `tokenizer_config.json` and `onnx/model_quantized.onnx`. Run `node scripts/voices.mjs --render`, then rerun the check. Set `VOICE_ROLE` to a single speaker ID to limit rendering. Only the resulting files in `public/audio/en` are needed at runtime.
