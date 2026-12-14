# DMV: Dead Men Vote, Rancangan Tech Stack (v1.0, selaras PRD 5 Des 2026)

Dirancang supaya memenuhi semua syarat wajib Zama Season 5 (lihat `ATURAN-ZAMA.md`) dan realistis selesai sebelum 14 Des 2026. Kebutuhan fitur ada di `PRD.md`, cerita di `CERITA-PEMILU.md`.

**Perubahan v1.0:** mode utama sekarang **solo** (satu kasus per pemain), jadi server presence turun ke P2. Tambah faucet gas untuk juri. Kontrak disesuaikan dengan cerita pemilu.

## Gambaran besar

```
┌─────────────────────────── Browser pemain ───────────────────────────┐
│  three.js (React Three Fiber)  ← dunia 3D kartun, William koboi        │
│  React HUD + Mata Juri + cutscene ← petunjuk, duel, voting, ciphertext │
│  @zama-fhe/relayer-sdk         ← enkripsi input & dekripsi milik sendiri │
│  viem + session key (burner)   ← kirim tx tanpa popup wallet         │
└──────────┬──────────────────────────────────────┬────────────────────┘
           │ minta gas sekali di awal              │ aksi rahasia (tx FHE)
           ▼                                      ▼
┌──────────────────────┐            ┌──────────────────────────────────┐
│ Faucet gas (Vercel)   │            │ Sepolia + Zama Protocol (FHEVM)  │
│ isi burner juri       │            │  ShadowIsleCase.sol              │
│ (P2: PartyKit         │            │  GoldToken.sol (ERC-7984)        │
│  presence)            │            │  Relayer + KMS Zama (dekripsi)   │
└──────────────────────┘            └──────────────────────────────────┘
```

Prinsip: **semua yang rahasia dan menentukan menang-kalah ada on-chain dan terenkripsi.** Server kita cuma faucet gas, tidak pernah memegang rahasia. Kalau faucet mati, pemain tetap bisa main pakai MetaMask sendiri.

## 1. Smart contract

| Bagian | Pilihan | Alasan |
|---|---|---|
| Starter | `zama-ai/fhevm-hardhat-template` | Direkomendasikan Zama, dipakai pesaing, langsung siap Sepolia |
| Library FHE | `@fhevm/solidity` (ikut versi template, saat ini 0.11.x) | Tipe `euint8/16/32`, `ebool`, `FHE.*` |
| Token emas | ERC-7984 dari `OpenZeppelin/openzeppelin-confidential-contracts` | Standar token rahasia resmi Zama; juri suka integrasi ekosistem. Emas di tas pelana = saldo cGOLD terenkripsi |
| Test | Hardhat + `@fhevm/hardhat-plugin` (mode mock) | Test cepat lokal tanpa Sepolia; kriteria "code quality" |
| Deploy | `hardhat-deploy` ke Sepolia | Ada di template |

### Kontrak
- **`ShadowIsleCase.sol`**: satu kasus per pemain. Bukti, duel, orang dalam, sogokan, pemilu, reveal.
- **`GoldToken.sol`**: ERC-7984. Hanya `ShadowIsleCase` yang boleh mint (untuk sogokan dan hadiah).

### Fungsi inti (draft, detail di PRD bagian 7)
```solidity
startCase()                                    // FHE.randEuint8 → 3 lokasi bukti, moleIdx, pilihan duel NPC, seed warga
dig(uint8 x, uint8 y)                          // → euint8 hint (0 dingin..3 ketemu), FHE.allow ke pemain
duelMove(externalEuint8 move, bytes proof)     // hasil ronde dihitung terenkripsi
nightDeposit()                                 // 4 NPC setor: FHE.select(isMole_i, -x, +x)
interrogate(uint8 npc)                         // → ebool clue (75% benar, noise acak)
announceFund()                                 // FHE.ge(fund, target) → public decrypt
accuse(uint8 npc)                              // FHE.eq(moleIdx, npc)
acceptBribe()                                  // mint GOLD terenkripsi ke pemain
castVote(externalEbool choice, bytes proof)    // + 20 suara warga acak, peluang Maize naik sesuai evidence
revealCase()                                   // semua rahasia jadi publicly decryptable
```

### Catatan penting
- **Fairness**: semua acak pakai `FHE.randEuint8/16` on-chain. Di akhir kasus lokasi bukti, pilihan duel NPC, orang dalam, dan tally dibuka publik (public decryption), jadi pemain bisa cek tidak ada yang diubah.
- **API berubah cepat**: cek ulang cara public decryption dan versi relayer-sdk di Hari 1 terhadap template resmi.
- **ACL**: tiap handle baru wajib `FHE.allowThis()` + `FHE.allow(handle, pemain)` seperlunya. Ini sumber bug paling umum.
- **Ukuran kontrak**: batas 24 KB. Kalau mepet, pecah jadi library (seperti Kryphochroma).
- **Tidak boleh branching di ciphertext**: pakai `FHE.select`, bukan `if`.

## 2. Frontend

| Bagian | Pilihan | Alasan |
|---|---|---|
| Build | Vite + React + TypeScript | Cepat, dipakai Cipher Mines |
| 3D | React Three Fiber + drei (three.js) | Lanjutan preview karakter (sudah three.js); drei punya kontrol kamera, loader GLB |
| Fisika/gerak | Kontrol sederhana sendiri (tanpa engine fisika) | Hemat waktu; collision kotak cukup untuk 3 lokasi kecil |
| Aset 3D | Dibuat dari kode three.js, gaya kartun bulat (`app/src/world/toon/`) | Orisinal, tanpa urusan lisensi, dan tidak ada file model yang diunduh pemain |
| State UI | Zustand | Ringan |
| FHE klien | `@zama-fhe/relayer-sdk` (versi yang cocok dengan template) | Enkripsi input, `userDecrypt` untuk petunjuk & tas |
| Wallet | viem + **session key** | Pemain connect wallet sekali, lalu burner key di browser menandatangani aksi game. Tanpa popup tiap gali |

### Alur session key (UX tanpa popup)
1. Pemain connect MetaMask sekali, kirim sedikit Sepolia ETH ke burner key yang dibuat di browser.
2. Kontrak mencatat `burner → pemain asli`.
3. Semua aksi game dikirim burner. Dekripsi pakai keypair yang juga disimpan di sesi.
4. Opsi lebih lanjut kalau ada waktu: relayer gas (seperti Kryphochroma).

## 3. Faucet gas & multiplayer
- **Faucet gas (P0):** serverless function di Vercel mengirim sedikit Sepolia ETH ke burner baru. Rate limit per IP dan per alamat, saldo dipantau. Juri tidak perlu punya Sepolia ETH.
- **Multiplayer (P2, Mode Bebas):** PartyKit untuk posisi pemain lain. Cuma posisi/animasi/chat, tidak pernah memegang rahasia. Kontrak tetap sumber kebenaran.
- Frontend membaca event dari Sepolia (`CaseStarted`, `Dug`, `DuelRound`, `NightDone`, `Accused`, `BribeAccepted`, `VoteCast`, `CaseRevealed`) untuk HUD dan panel Mata Juri.

## 4. Hosting & deliverable
| Syarat Zama | Cara memenuhi |
|---|---|
| Kontrak di Sepolia | `npx hardhat deploy --network sepolia`, alamat dicatat di README |
| Demo di website | Frontend + faucet di Vercel |
| Kode contract + frontend | Satu repo GitHub (monorepo `contracts/` + `app/`) |
| Dokumentasi | README: cara main, apa yang dienkripsi & kenapa, arsitektur, alamat kontrak, cara jalanin lokal |
| Video 3 menit | Rekam sendiri (wajib suara asli), ikut naskah di PRD bagian 11 |
| Thread X | Draft dibuat menjelang submit |

## 5. Struktur repo
```
shadow-isle/
├─ contracts/        Hardhat (dari fhevm-hardhat-template)
│  ├─ contracts/ShadowIsleCase.sol, GoldToken.sol
│  ├─ test/          test mock FHEVM per fungsi
│  └─ deploy/
├─ app/              Vite + React + R3F
│  ├─ src/world/     3 lokasi, William, kamera (toon/ = model kartun)
│  ├─ src/cutscene/  CutscenePlayer + file JSON cutscene
│  ├─ src/fhe/       wrapper relayer-sdk, session key
│  └─ src/ui/        HUD, duel, interogasi, voting, Mata Juri, Berkas Kasus
├─ api/faucet.ts     faucet gas (Vercel function)
└─ README.md
```

## 6. Jadwal
Jadwal 10 hari yang berlaku ada di `PRD.md` bagian 9.
