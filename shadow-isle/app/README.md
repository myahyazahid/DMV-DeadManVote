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
