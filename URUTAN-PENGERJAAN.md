# DMV: Dead Men Vote, Tahapan Pengerjaan

| | |
|---|---|
| Versi | v2.0 · 7 Des 2026 (diubah dari jadwal harian jadi tahapan THP01–THP13) |
| Acuan | `PRD.md` (fitur & prioritas P0/P1/P2), `TECH-STACK.md`, `CERITA-PEMILU.md` §7c, `ATURAN-ZAMA.md` |
| Cara pakai | Kerjakan tahap sesuai urutan. Satu tahap baru dimulai kalau tahap yang dibutuhkannya sudah memenuhi **Selesai kalau**. Tahap yang tidak saling butuh boleh diselingi |

---

## Prinsip urutan

1. **Yang paling mungkin gagal dikerjakan duluan.** Risiko terbesar adalah pipa FHE (relayer-sdk, dekripsi, public decryption di Sepolia), bukan grafik 3D.
2. **Jalan dulu, cantik kemudian.** Sampai THP07, UI boleh berupa tombol dan panel HTML di atas adegan 3D sederhana.
3. **Kontrak dibekukan sebelum frontend menyambung.** Frontend menyambung ke kontrak yang sudah deploy, bukan mengejar kontrak yang masih berubah.
4. **Tiap tahap selesai = commit ke GitHub.**

---

## Daftar tahap

Status per 13 Des 2026. ✅ selesai · 🟡 selesai di chain lokal, tinggal Sepolia · ⬜ belum

| Kode | Tahap | Butuh | Status |
|---|---|---|---|
| THP01 | Pipa FHE terbukti | — | 🟡 |
| THP02 | Kontrak lengkap + test | THP01 | ✅ |
| THP03 | Deploy & bekukan kontrak | THP02 | ⬜ menunggu wallet |
| THP04 | Session key + faucet gas | THP01 | 🟡 |
| THP05 | Kerangka dunia 3D | — | ✅ |
| THP06 | Sambung tiap bab ke kontrak | THP03, THP04, THP05 | 🟡 |
| THP07 | CHECKPOINT: satu kasus penuh di Sepolia | THP06 | 🟡 |
| THP08 | Mata Juri + Berkas Kasus | THP07 | ✅ |
| THP09 | Cutscene | THP07 | ✅ |
| THP10 | Audio, polish, stabil | THP07 | ✅ kecuali saldo faucet |
| THP11 | Deploy final + README | THP08, THP09, THP10 | ⬜ |
| THP12 | Video 3 menit | THP11 | ⬜ |
| THP13 | Thread X + submit | THP12 | ⬜ |

```
THP01 ──┬──► THP02 ──► THP03 ──┐
        └──► THP04 ────────────┤
THP05 (kapan saja) ────────────┤
                               ▼
                            THP06 ──► ✅ THP07 ──┬──► THP08 ──┐
                                                 ├──► THP09 ──┼──► THP11 ──► THP12 ──► THP13
                                                 └──► THP10 ──┘
```

---

## THP01 — Pipa FHE terbukti
**Butuh:** —
**Selesai kalau:** dari browser, 1 nilai acak dibuat di kontrak Sepolia, didekripsi sendiri oleh pemain, dan 1 nilai dibuka lewat public decryption.

1. Buat repo GitHub publik `dead-men-vote` (monorepo `contracts/` + `app/` + `api/`).
2. Clone `fhevm-hardhat-template` ke `contracts/`, jalankan test contoh di mode mock.
3. Cek ulang di docs Zama: versi `@fhevm/solidity`, versi `@zama-fhe/relayer-sdk` yang cocok, cara `FHE.randEuint8`, cara public decryption terbaru. Catat di README bagian "Versi".
4. Kontrak uji kecil: `rand → allow → userDecrypt` dan `makePubliclyDecryptable → publicDecrypt`. Deploy ke Sepolia.
5. `app/`: Vite + React + TS + relayer-sdk + viem, satu tombol yang menjalankan langkah 4 dari browser.
6. Mulai kumpulkan Sepolia ETH dari faucet publik untuk faucet juri nanti, dan lanjutkan rutin di tahap berikutnya.

> Kalau macet: ikuti persis contoh resmi Zama, jangan improvisasi.

## THP02 — Kontrak lengkap + test
**Butuh:** THP01 (versi dan API sudah pasti)
**Selesai kalau:** `ShadowIsleCase.sol` + `GoldToken.sol` lengkap, test mock lulus untuk satu kasus penuh, ukuran kontrak < 24 KB.

Urutan fungsi mengikuti urutan main, supaya bisa di-test berantai:
1. `startCase` (acak 3 lokasi bukti, `moleIdx`, pilihan duel NPC, seed warga) + struktur `Case` per pemain + guard "hanya pemilik kasus".
2. `dig(x,y)` → hint `euint8` (0–3), batas 12 galian, `evidence` terenkripsi.
3. `duelMove` (3 ronde, best of 2, pilihan NPC terkunci sebelum pemain memilih).
4. `nightDeposit` ×3, `interrogate` (75% benar), `announceFund`, `accuse`.
5. `GoldToken` (ERC-7984 OpenZeppelin, mint hanya oleh kontrak kasus) + `acceptBribe`.
6. `castVote` (+20 suara warga, bias dari evidence) + tally.
7. `revealCase` (semua rahasia publicly decryptable).
8. Event: `CaseStarted, Dug, DuelRound, NightDone, Accused, BribeAccepted, VoteCast, CaseRevealed`.
9. Test per fungsi + satu test "kasus penuh".

> Kalau kepanjangan: duel jadi 1 ronde, interogasi tanpa noise. Vote dan reveal jangan dipotong.

## THP03 — Deploy & bekukan kontrak
**Butuh:** THP02
**Selesai kalau:** kontrak final ada di Sepolia, alamat dicatat di README dan config frontend.

1. Deploy `GoldToken` + `ShadowIsleCase` ke Sepolia.
2. Panggil `startCase` sekali secara manual untuk memastikan jalan di jaringan asli.
3. Mulai sini kontrak dibekukan: hanya perbaikan bug.

## THP04 — Session key + faucet gas
**Butuh:** THP01
**Selesai kalau:** dari jendela incognito tanpa wallet, klik "Mulai Kasus" langsung dapat burner berisi gas dan bisa kirim transaksi tanpa popup.

1. `src/fhe/`: wrapper relayer-sdk (`encrypt`, `userDecrypt`, `publicDecrypt`) + burner wallet di localStorage.
2. `api/faucet.ts` di Vercel: kirim sedikit ETH ke burner baru, rate limit per IP + alamat.
3. Opsi "pakai MetaMask sendiri" sebagai cadangan.

## THP05 — Kerangka dunia 3D
**Butuh:** — (boleh dikerjakan kapan saja, misalnya sambil menunggu deploy)
**Selesai kalau:** William bisa jalan, lari, dan interaksi di 3 lokasi, dan bisa pindah lokasi.

1. R3F + drei, kamera orbit third-person.
2. William (gaya kartun bulat, opsi A di `shadow-isle-karakter-v2.html`), kontrol WASD/lari/`E`.
3. Dusty Hollow, Old Ruby Mine (grid 6×6), Willow Valley. Semua model dari kode.
4. Pindah lokasi lewat papan arah/peta.

## THP06 — Sambung tiap bab ke kontrak
**Butuh:** THP03, THP04, THP05
**Selesai kalau:** tiap bab bisa dimainkan sendiri-sendiri di Sepolia.

1. **Mulai Kasus** → `startCase`.
2. **Bab 1 gali** → `dig`, tampilkan dingin/hangat/panas/ketemu.
3. **Bab 2 duel** → tombol Tembak/Menghindar/Isi Peluru, input terenkripsi, hitung mundur placeholder.
4. **Bab 3 orang dalam** → 3 malam, interogasi, `announceFund`, tuduh.
5. **Finale** → tawaran sogokan, vote Maize/Fatwell, public decrypt tally, layar ending.
6. **Reveal** → `revealCase`, layar Berkas Kasus versi kasar (nilai terbuka + link explorer).
7. Progress dibaca ulang dari chain saat refresh.

## THP07 — ✅ CHECKPOINT: satu kasus penuh di Sepolia
**Butuh:** THP06
**Selesai kalau:** dari browser bersih, **Mulai Kasus → gali → duel → orang dalam → sogokan → vote → reveal** jalan tanpa error, dan demo preview sudah di Vercel.

1. Main satu kasus penuh di incognito.
2. Catat lama tiap transaksi dan total gas satu kasus (untuk menghitung berapa juri yang bisa dilayani faucet).
3. Deploy preview ke Vercel.

**Kalau tahap ini molor (batas di PRD: 10 Des):**
- Semua P1/P2 batal.
- Cutscene di THP09 cukup teks + gambar diam.
- Kalau rantai masih putus, potong dari tengah dengan urutan: interogasi → duel jadi 1 ronde → `announceFund`. **Gali, vote, dan reveal tidak boleh dipotong.**

## THP08 — Mata Juri + Berkas Kasus
**Butuh:** THP07
**Selesai kalau:** orang yang belum paham FHE bisa menunjuk "apa yang rahasia" dalam 30 detik.

1. Panel Mata Juri (tombol `J`): handle ciphertext tiap rahasia, status terenkripsi/terbuka, "yang kamu lihat" vs "yang dunia lihat", link tx terakhir.
2. Berkas Kasus final + tombol "Verifikasi".

## THP09 — Cutscene
**Butuh:** THP07
**Selesai kalau:** 8 cutscene MVP jalan dan bisa di-skip.

1. `CutscenePlayer` JSON-driven (kamera antar titik, kotak dialog mengetik, letterbox, skip dengan Spasi).
2. Dulukan cutscene yang menutup waktu tunggu FHE: **C4** (hitung mundur duel) dan **C11** (Lima Penjaga memutar kunci saat public decryption).
3. Lalu C0, C1, C2, C9, C10, C12.
4. (P1) Panel komik Bab 4–5 (C7, C8), hanya kalau THP07 tidak molor.

## THP10 — Audio, polish, stabil
**Butuh:** THP07
**Selesai kalau:** main dari awal sampai akhir 2 kali berturut-turut tanpa error, di Chrome dan Firefox.

1. Audio CC0/CC-BY sesuai `AUDIO.md` (howler.js).
2. Animasi gali 3–5 dtk, tombol coba lagi kalau tx gagal.
3. ~~Ganti kotak polos dengan aset~~ Selesai 12 Des: semua lokasi dan tokoh sudah kartun bulat.
4. Prolog kejar Cinder Jack (bisa di-skip). Kalau mepet, cukup C0 → C1 → C2.
5. Cek fps dan ukuran aset < 20 MB. Isi ulang saldo faucet.

## THP11 — Deploy final + README
**Butuh:** THP08, THP09, THP10
**Selesai kalau:** demo final live dan README lengkap.

1. Deploy final ke Vercel, tes di browser bersih dan laptop lain.
2. README: cara main, tabel "apa yang dienkripsi & kalau publik apa yang rusak", arsitektur, alamat kontrak, cara jalan lokal, versi SDK, kredit aset CC-BY.

## THP12 — Video 3 menit
**Butuh:** THP11 (jangan rekam sebelum game final)
**Selesai kalau:** video ≤ 3 menit sudah diupload.

1. Rekam gameplay (OBS) sesuai naskah PRD §11.
2. Rekam narasi **suara asli**, tanpa musik/visual AI.
3. Edit dan upload.

## THP13 — Thread X + submit
**Butuh:** THP12
**Selesai kalau:** form terkirim sebelum **14 Des 23:59 AOE (= Selasa 15 Des 18:59 WIB)**.

1. Tulis dan posting thread X (hook, klip, apa yang dienkripsi, link demo + repo + video).
2. Cek checklist di bawah.
3. Isi form submit (link di `ATURAN-ZAMA.md`). Jangan tunggu menit terakhir.

---

## Must-have vs potong kalau telat

| Prioritas | Isi | Kalau telat |
|---|---|---|
| **P0 (tidak boleh potong)** | Kontrak + test; `startCase`, `dig`, vote + 20 warga, `revealCase`; session key + faucet; 3 lokasi minimal; Berkas Kasus + verifikasi; Mata Juri; deploy Vercel; README; video; thread X | — |
| **P0 (boleh disederhanakan)** | Duel (1 ronde), orang dalam (tanpa noise / tanpa `announceFund`), sogokan GOLD (ERC-7984 nilai plus, tapi boleh disederhanakan kalau macet), 8 cutscene MVP (teks + gambar diam), prolog kejar (cutscene saja) | Sederhanakan, jangan hapus |
| **P1** | Panel komik Bab 4–5, cutscene stretch C3/C5/C6, aset 3D cantik, prolog aksi penuh | Batal otomatis kalau THP07 molor |
| **P2** | Multiplayer Mode Bebas, hewan pendamping, kebun benih misteri, Bab 4–5 gameplay | Hanya kalau semua P0+P1 selesai |

---

## Checklist submit
- [ ] Kontrak jalan di Sepolia, alamat di README
- [ ] Repo GitHub publik: kontrak + frontend + test
- [ ] Demo live di Vercel, bisa dimainkan juri dari browser bersih tanpa Sepolia ETH
- [ ] Saldo faucet cukup untuk beberapa juri
- [ ] README lengkap + kredit aset
- [ ] Video ≤ 3 menit, suara asli
- [ ] Thread X terposting
- [ ] Form submit terkirim
