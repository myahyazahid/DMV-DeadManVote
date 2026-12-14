# DMV: Dead Men Vote, Product Requirements Document (PRD)

| | |
|---|---|
| Versi | v1.0 · 5 Des 2026 |
| Pemilik | yahya |
| Target | Zama Developer Program Season 5 "Confidential Gaming", **submit sebelum 14 Des 2026 23:59 AOE** |
| Jaringan | Sepolia testnet + Zama Protocol (FHEVM) |
| Dokumen terkait | `CERITA-PEMILU.md` (cerita, tokoh, cutscene) · `TECH-STACK.md` (arsitektur) · `ATURAN-ZAMA.md` (aturan lomba) · `RESOURCES.md` (aset 3D gratis) · `AUDIO.md` (audio gratis) |

---

## 1. Ringkasan

**DMV: Dead Men Vote** adalah game detektif western 3D bergaya kartun bulat di browser. Gubernur Buckley Fatwell sudah 28 tahun menang pemilu yang diakali. Pemain jadi **William**, detektif kelana, yang bersama **Dr. Ada Quill** (penemu *Shadow Ink*, tinta yang bisa dihitung tapi tidak bisa dibaca) mengumpulkan bukti, menghadapi duel, membongkar orang dalam, lalu menggelar **pemilu jujur pertama** di pulau itu.

Setiap rahasia di game (lokasi bukti, pilihan duel, siapa orang dalam, isi suara) disimpan terenkripsi di smart contract fhEVM. Tidak ada server, frontend, atau developer yang bisa membacanya.

**Kalimat pitch:** *"Selama 28 tahun, satu orang tahu isi setiap kotak suara. Kami membuat kotak suara yang bahkan pembuatnya tidak bisa intip."*

---

## 2. Tujuan & ukuran sukses

### Tujuan utama
Menang juara 1 Zama S5 (2.500 cUSDT).

### Ukuran sukses = kriteria juri
| Kriteria juri | Target kita | Cara dibuktikan |
|---|---|---|
| Gameplay & UX | Juri merasa seru dalam 2 menit pertama, tanpa popup wallet, tanpa layar loading | Prolog aksi ±45 dtk, session key, cutscene menutup waktu tunggu FHE |
| Confidentiality design | Tiap rahasia membuat game rusak kalau publik | Tabel "kalau publik, apa yang rusak" di README + panel Mata Juri |
| Fairness | Semua acak dibuat on-chain dan bisa diverifikasi | `FHE.randEuint*` + public decryption di akhir kasus, tombol "Verifikasi" |
| Functionality | Satu kasus penuh (prolog → finale) jalan end-to-end di Sepolia | Demo live, alamat kontrak di README |
| Demo quality | Video 3 menit yang jelas, suara asli | Naskah di bagian 11 |
| Code quality | Kontrak bersih, ada test, terdokumentasi | Test Hardhat mock FHEVM untuk tiap fungsi, README lengkap |

### Bukan tujuan (non-goals)
- Bukan game open world besar. Cuma 3 lokasi yang bisa dijelajah.
- Bukan multiplayer real-time untuk MVP. Mode utama **solo**, karena juri kemungkinan main sendirian.
- Tidak ada token bernilai nyata, tidak di mainnet.
- Tidak ada voice acting di dalam game.

---

## 3. Pengguna

| Pengguna | Kebutuhan | Implikasi |
|---|---|---|
| **Juri Zama** (utama) | Paham apa yang dienkripsi dan kenapa, dalam 5–10 menit, main sendirian | Mode solo, Mata Juri, verifikasi on-chain, tanpa perlu Sepolia ETH sendiri |
| **Pemain umum** (komunitas Zama, X) | Seru, cerita lucu, gampang dimulai | Onboarding tanpa wallet ribet |
| **Developer lain** | Belajar pola FHE dari kode | Kode rapi, test, komentar |

---

## 4. Pengalaman inti

### Satu kasus (±12–15 menit)
```
Prolog (aksi kejar Cinder Jack, ±45 dtk)
   ↓
Bab 1: Gali bukti di Old Ruby Mine (petunjuk panas/dingin terenkripsi)
   ↓
Bab 2: Duel dengan Sheriff Rusty (pilihan terenkripsi)
   ↓
Bab 3: Orang Dalam di antara 4 rekan NPC (peran terenkripsi, interogasi, tuduh)
   ↓
Bab 4–5: panel komik cerita (Syndicate, tinta dicuri, Kunci Lima Penjaga)
   ↓
Finale: Tawaran sogokan → pemilu terenkripsi Granny Maize vs Fatwell → reveal
   ↓
Ending (Maize menang / Fatwell menang jujur) + tombol Verifikasi
```

### Prinsip desain
1. **Rahasia harus menentukan permainan.** Setiap mekanik FHE harus lolos tes: "kalau datanya publik, game ini rusak."
2. **Rahasianya harus kelihatan.** Panel Mata Juri menampilkan ciphertext live.
3. **Tunggu = cerita.** Tiap transaksi FHE ditutupi animasi atau cutscene.
4. **Jalan dulu, cantik kemudian.**

---

## 5. Kebutuhan fungsional

Prioritas: **P0** = wajib untuk submit · **P1** = sangat diinginkan · **P2** = kalau sempat.

### F1. Onboarding & sesi (P0)
- F1.1 Pemain klik "Mulai Kasus". Burner wallet (session key) dibuat otomatis di browser.
- F1.2 **Gas disponsori:** burner diisi Sepolia ETH dari faucet kecil milik kita (rate-limited per IP/alamat), supaya juri tidak perlu punya Sepolia ETH. Opsi: connect MetaMask untuk yang mau pakai dompet sendiri.
- F1.3 `startCase()` membuat kasus baru on-chain untuk pemain itu, dengan semua acak dibuat saat itu.
- F1.4 Progress kasus tersimpan on-chain, jadi refresh halaman tidak menghapus progress.
- **Diterima kalau:** juri dari browser bersih (tanpa wallet) bisa masuk ke gameplay dalam < 60 detik tanpa popup.

### F2. Prolog aksi (P0)
- F2.1 Cutscene C0 (pembuka) + kejar Cinder Jack di gang Dusty Hollow (tutorial WASD + lari).
- F2.2 Jack menjatuhkan surat suara hangus, petugas tua: "Cari Quill."
- **Diterima kalau:** prolog selesai ≤ 60 detik dan bisa di-skip.

### F3. Bab 1: Gali bukti terenkripsi (P0)
- F3.1 Old Ruby Mine berisi grid 6×6 petak galian.
- F3.2 Saat `startCase`, kontrak mengacak lokasi **3 bukti** (`euint8` posisi) dengan `FHE.randEuint8`.
- F3.3 `dig(x, y)` menghitung jarak ke bukti terdekat secara terenkripsi dan mengembalikan petunjuk `euint8`: 0 dingin, 1 hangat, 2 panas, 3 ketemu. Izin dekripsi cuma untuk pemain.
- F3.4 Bukti yang ditemukan menambah `euint8 evidence` (terenkripsi).
- F3.5 Batas 12 galian per kasus (bikin ada tantangan).
- F3.6 Animasi cangkul 3–5 detik menutup waktu transaksi + dekripsi.
- **Diterima kalau:** di explorer, tidak ada data yang menunjukkan lokasi bukti. Hasil petunjuk cuma bisa dibaca pemain. Lokasi dibuka publik di akhir kasus.
- **Kalau publik, rusak karena:** pemain langsung tahu lokasi bukti tanpa mencari.

### F4. Bab 2: Duel terenkripsi (P0)
- F4.1 Pilihan: Tembak / Menghindar / Isi Peluru (aturan batu-gunting-kertas versi koboi, 3 ronde, menang 2).
- F4.2 Pilihan Sheriff Rusty (NPC) diacak on-chain (`FHE.randEuint8` mod 3) **sebelum** pemain memilih, dan tetap terenkripsi.
- F4.3 Pemain mengirim pilihan terenkripsi (`externalEuint8` + proof). Kontrak menentukan hasil di atas ciphertext, hasil didekripsi ke pemain.
- F4.4 Hitung mundur "3… 2… 1… DOR!" (cutscene C4) diputar selama transaksi.
- F4.5 Menang: dapat bukti tambahan. Kalah: kehilangan 1 bukti (tetap bisa lanjut).
- **Kalau publik, rusak karena:** pemain bisa baca pilihan NPC dari chain lalu selalu menang. Di mode PvP, lawan bisa menunggu pilihanmu di mempool.

### F5. Bab 3: Orang Dalam solo (P0)
- F5.1 Empat rekan NPC: Rusty, Ruby, Pebble, Tibbs. Saat `startCase`, satu diacak jadi Orang Dalam (`euint8 moleIdx`), terenkripsi. Frontend pun tidak tahu.
- F5.2 Tiga "malam". Tiap malam, keempat NPC menyetor ke **Dana Kampanye Jujur**. Kontrak menghitung `fund += FHE.select(isMole_i, -x, +x)`. Transaksinya identik untuk semua NPC.
- F5.3 Tiap malam pemain boleh **menginterogasi 1 NPC**: kontrak mengembalikan petunjuk terenkripsi yang cuma pemain bisa baca ("gelisah" / "tenang"). Petunjuk benar 75% (noise dari `FHE.randEuint8`), jadi pemain harus menalar.
- F5.4 Setelah malam ketiga, satu kabar publik: "dana cukup?" (`FHE.ge` lalu public decrypt).
- F5.5 `accuse(npcIdx)`: kontrak mengecek `FHE.eq(moleIdx, npcIdx)`, hasil didekripsi. Benar: +2 bukti. Salah: Orang Dalam kabur dengan dana.
- **Diterima kalau:** satu kasus bisa diselesaikan tanpa pemain lain, dan explorer tidak membocorkan siapa Orang Dalam sebelum dituduh.
- **Kalau publik, rusak karena:** siapa pun bisa lihat peran NPC di contract dan langsung menuduh.

### F6. Finale: Sogokan + pemilu terenkripsi (P0)
- F6.1 Cutscene C10: anak buah Fatwell menawari 50 GOLD. Pemain bisa **terima** atau **tolak**. Terima = 50 GOLD masuk saldo terenkripsi (token ERC-7984).
- F6.2 Pemain memilih **Granny Maize atau Fatwell** dengan suara terenkripsi (`externalEbool` + proof). Pemain yang menerima sogokan tetap bebas memilih. Tidak ada bukti pilihan yang bisa ditunjukkan ke penyogok (receipt-free).
- F6.3 **Warga NPC (20 suara)** ikut memilih. Tiap suara warga diacak terenkripsi on-chain: peluang memilih Maize = 40% + 8% per bukti (maks 90%). Dihitung dengan `FHE.lt(rand, threshold(evidence))` tanpa membuka jumlah bukti.
- F6.4 Tally terenkripsi (`euint8` per calon). Hasil dibuka lewat **public decryption** (cutscene C11: Lima Penjaga memutar kunci selama dekripsi berjalan).
- F6.5 Ending: Maize menang (C12) atau Fatwell menang jujur (ending satir).
- **Kalau publik, rusak karena:** penyogok bisa memastikan pemain memilih Fatwell, jual-beli suara jadi efektif. Pemilih bisa diintimidasi.

### F7. Reveal & verifikasi (P0)
- F7.1 Di akhir kasus, semua acak dibuka publik: lokasi bukti, pilihan duel NPC, siapa Orang Dalam, tally.
- F7.2 Layar "Berkas Kasus" menampilkan semuanya + link transaksi ke Sepolia explorer + bukti dekripsi.
- **Diterima kalau:** pemain bisa mengecek bahwa nilai yang dibuka sama dengan yang dipakai selama game.

### F8. Panel Mata Juri (P0)
- F8.1 Panel bisa dibuka/tutup (tombol `J`). Menampilkan, secara live: handle ciphertext tiap rahasia (lokasi bukti, moleIdx, pilihan duel, tally), status (terenkripsi / sudah dibuka), dan link transaksi terakhir.
- F8.2 Di sebelah tiap handle: apa yang bisa dibaca pemain (misal "Petunjuk: PANAS") vs apa yang dilihat dunia ("0x8f3a…").
- **Diterima kalau:** orang yang belum paham FHE mengerti "apa yang rahasia" dalam 30 detik.

### F9. Cutscene (P0 untuk 8 cutscene MVP, P1 sisanya)
- Gaya diorama in-engine + panel komik, JSON-driven `CutscenePlayer`. Detail daftar & durasi di `CERITA-PEMILU.md` bagian 7c.
- MVP: C0, C1, C2, C4, C9, C10, C11, C12.
- Semua bisa di-skip. Teks bahasa Inggris.

### F10. Dunia 3D (P0)
- 3 lokasi: **Dusty Hollow** (alun-alun, Balai Kota, saloon), **Old Ruby Mine** (grid galian), **Willow Valley** (lab Ada di bawah lumbung, ruang interogasi).
- William koboi bisa jalan, lari, interaksi (`E`). Kamera orbit third-person.
- Pindah lokasi lewat peta/papan arah (tanpa dunia mulus), supaya hemat waktu.

### F11. Mode Bebas multiplayer (P2)
- 3–6 pemain, salah satu pemain manusia jadi Orang Dalam, tuduhan lewat voting terenkripsi, duel PvP. Butuh server presence (PartyKit).
- Cuma dikerjakan kalau semua P0 dan P1 selesai.

### F12. Tambahan P2
- Hewan pendamping: kuda (tunggangan), anjing pengendus bukti (bonus petunjuk), burung gagak pembawa pesan (pengantar cutscene). Kosmetik saja.
- Kebun kecil di Willow Valley (benih misteri terenkripsi).
- Bab 4 dan 5 sebagai gameplay (saat ini cukup panel komik).

---

## 6. Kebutuhan non-fungsional

| Area | Kebutuhan |
|---|---|
| Latency | Tiap aksi FHE ditutupi animasi/cutscene. Target transaksi + dekripsi < 20 dtk; kalau lebih, animasi menunggu (loop), bukan layar loading |
| Wallet | Tanpa popup wallet setelah klik "Mulai Kasus" |
| Gas | Disponsori untuk juri (faucet burner, rate-limited) |
| Browser | Chrome/Edge/Firefox desktop terbaru. Mobile tidak didukung |
| Performa | 60 fps di laptop biasa, total aset < 20 MB, model 3D dari kode |
| Ketahanan | Kalau transaksi gagal: tombol coba lagi, progress tidak hilang |
| Keamanan | Tiap handle baru: `FHE.allowThis` + `FHE.allow` seperlunya. Tidak ada branching di ciphertext (pakai `FHE.select`). Fungsi game cuma bisa dipanggil pemilik kasus |
| Ukuran kontrak | < 24 KB; pecah jadi library kalau mepet |
| Lisensi aset | Cuma gratis + CC0 / boleh komersial, kredit di README (detail di bagian 10b) |
| Bahasa | UI & dialog bahasa Inggris |

---

## 7. Spesifikasi kontrak (draft)

```solidity
// ShadowIsleCase.sol — satu kasus per pemain
startCase()                                         // acak: 3 lokasi bukti, moleIdx, pilihan duel NPC, seed warga
dig(uint8 x, uint8 y)                               // → euint8 hint, allow ke pemain
duelMove(externalEuint8 move, bytes proof)          // → euint8 result ronde, allow ke pemain
nightDeposit()                                      // 4 NPC setor, FHE.select(isMole_i, -x, +x)
interrogate(uint8 npc)                              // → ebool clue (75% benar), allow ke pemain
announceFund()                                      // FHE.ge(fund, target) → public decrypt
accuse(uint8 npc)                                   // → ebool correct
acceptBribe()                                       // GOLD (ERC-7984) 50 ke pemain, terenkripsi
castVote(externalEbool choice, bytes proof)         // + 20 suara warga acak (bias dari evidence)
revealCase()                                        // tandai semua rahasia publicly decryptable
// GoldToken.sol — ERC-7984 (OpenZeppelin Confidential Contracts), mint hanya oleh ShadowIsleCase
```

Event untuk frontend & Mata Juri: `CaseStarted`, `Dug`, `DuelRound`, `NightDone`, `Accused`, `BribeAccepted`, `VoteCast`, `CaseRevealed` (berisi handle, tidak berisi nilai).

API public decryption dan relayer SDK dicek ulang di Hari 1 terhadap versi `fhevm-hardhat-template` terbaru, karena API Zama sering berubah.

---

## 8. Arsitektur singkat

| Lapisan | Isi | Teknologi |
|---|---|---|
| Klien | Dunia 3D, HUD, cutscene, Mata Juri, enkripsi input, dekripsi milik sendiri | Vite + React + React Three Fiber, `@zama-fhe/relayer-sdk`, viem, Zustand |
| On-chain | Semua rahasia & aturan menang-kalah | fhEVM di Sepolia: `ShadowIsleCase.sol`, `GoldToken.sol` |
| Faucet gas | Isi burner dengan sedikit Sepolia ETH | Serverless function kecil (Vercel) dengan rate limit |
| (P2) Presence | Posisi pemain lain | PartyKit |

Detail di `TECH-STACK.md`.

---

## 9. Jadwal (5–14 Des 2026)

| Hari | Tanggal | Target | Selesai kalau |
|---|---|---|---|
| 1 | Sab 5 | Setup template, deploy kontrak kosong ke Sepolia, frontend connect relayer-sdk, session key + faucet | Bisa encrypt/decrypt 1 nilai dari browser |
| 2 | Min 6 | Kontrak: `startCase`, `dig`, `duelMove` + test | Test mock lulus |
| 3 | Sen 7 | Kontrak: orang dalam, sogokan, vote, reveal + GoldToken + test | Satu kasus lengkap jalan di test |
| 4 | Sel 8 | Dunia 3D: 3 lokasi, William koboi jalan, interaksi | Bisa jalan-jalan di 3 lokasi |
| 5 | Rab 9 | Sambung Bab 1 + Bab 2 ke kontrak di Sepolia | Gali & duel jalan on-chain |
| 6 | Kam 10 | Sambung Bab 3 + Finale + reveal | **Satu kasus penuh end-to-end di Sepolia** (milestone wajib) |
| 7 | Jum 11 | Panel Mata Juri, `CutscenePlayer`, cutscene MVP | Demo bisa dipahami tanpa penjelasan |
| 8 | Sab 12 | Panel komik Bab 4–5, audio, polish UX, bug fix | Main dari awal sampai akhir tanpa error |
| 9 | Min 13 | Deploy final, README, test di browser bersih, rekam video | Video 3 menit jadi |
| 10 | Sen 14 | Thread X, cek semua syarat, **submit sebelum 23:59 AOE** (≈ Selasa 15 Des siang WIB) | Form terkirim |

**Aturan potong scope:** kalau milestone Hari 6 belum tercapai, semua P1/P2 dibatalkan dan Hari 7–8 dipakai untuk menyelesaikan P0.

---

## 10. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| API relayer / public decryption beda dari dokumen | Tinggi | Cek di Hari 1, ikuti template resmi & contoh Zama |
| Latency Sepolia + dekripsi terlalu lama | Sedang | Cutscene/animasi menunggu, batasi jumlah transaksi per bab |
| Faucet gas habis / disalahgunakan | Sedang | Rate limit, saldo cadangan, opsi MetaMask |
| Dunia 3D makan waktu | Tinggi | 3 lokasi saja, model dibuat dari kode dan dipakai ulang antar lokasi, pindah lokasi lewat peta |
| Kontrak > 24 KB | Sedang | Pecah ke library |
| Kerja sendirian (ukuran tim belum dipastikan) | Tinggi | Aturan potong scope Hari 6 |
| Tema politik disalahartikan | Rendah | Semua fiktif, tanpa rujukan ke tokoh/negara nyata |

---

## 10b. Biaya Rp0 & kepatuhan aturan Zama

### Semua kebutuhan gratis
| Kebutuhan | Pilihan gratis | Catatan |
|---|---|---|
| Aset 3D | Semua dibuat dari kode three.js, gaya kartun bulat (sejak 12 Des) | Original. Daftar aset cadangan ada di `RESOURCES.md` |
| Audio | Kenney CC0, opengameart CC0/CC-BY, Gregor Quendel CC-BY, Freesound CC0 | Lihat `AUDIO.md` |
| Karakter William | Dibuat dari kode (three.js, kartun bulat) | Original |
| Library | fhevm-hardhat-template, `@fhevm/solidity`, OpenZeppelin Confidential Contracts, relayer-sdk, three.js/R3F, React, Vite, viem, howler.js | Semua open source |
| Jaringan | Sepolia testnet + Zama Protocol testnet | Gas pakai Sepolia ETH dari faucet gratis |
| Hosting frontend + faucet | Vercel Hobby (gratis) | Cadangan: GitHub Pages (frontend) + Cloudflare Workers free (faucet) |
| Repo | GitHub publik | Gratis |
| Video | Rekam layar (OBS Studio, gratis) + suara asli yahya | |

**Catatan faucet gas:** Sepolia ETH untuk mengisi faucet kita diambil dari faucet publik gratis (misal Google Cloud Web3 faucet). Jumlah per hari terbatas, jadi kumpulkan mulai Hari 1, batasi faucet kita per alamat/IP, dan sediakan opsi MetaMask. Ukur gas satu kasus penuh di Hari 6 untuk tahu berapa juri yang bisa dilayani.

### Kepatuhan aturan Zama S5
| Aturan | Cara kita memenuhinya |
|---|---|
| Game jalan di atas Zama Protocol, deploy di **Sepolia** (bukan mainnet) | Kontrak fhEVM di Sepolia, alamat di README |
| Kode kontrak + frontend | Satu repo publik GitHub |
| Demo live di website | Vercel |
| Dokumentasi jelas | README: cara main, apa yang dienkripsi & kenapa, arsitektur, alamat kontrak, cara jalanin lokal, kredit aset |
| Video pitch 3 menit, **orang asli bicara**, video/suara AI tidak dinilai | yahya merekam suaranya sendiri. Tidak ada narasi, musik, atau visual buatan AI di video |
| Thread/artikel X | Draft di Hari 10 |
| Deadline 14 Des 2026 23:59 AOE | Target submit Hari 10, jangan mepet |

### Aturan internal supaya aman
- Cuma aset CC0 atau gratis yang jelas boleh komersial (hadiah berupa uang). Tidak ada aset non-komersial (NC), berbayar, atau lisensi tidak jelas.
- Tidak memakai audio/musik/gambar buatan AI di game maupun video.
- Semua kredit CC-BY ditulis di README dan layar kredit.
- Tidak meniru game, merek, atau tokoh nyata. Semua tokoh, tempat, dan politik di cerita fiktif.
- Logo/nama Zama hanya dipakai sebagai "Built with Zama", tidak mengesankan game resmi Zama.
- Tidak ada token bernilai nyata, tidak ada mainnet.

---

## 11. Rencana demo & submit

### Video 3 menit (suara asli yahya)
| Waktu | Isi |
|---|---|
| 0:00–0:20 | Hook: C0 + narasi "Selama 28 tahun, satu orang tahu isi setiap kotak suara…" |
| 0:20–0:50 | Gali bukti: petunjuk "PANAS" di layar, panel Mata Juri cuma menunjukkan ciphertext |
| 0:50–1:20 | Duel: pilihan NPC terkunci sebelum pemain memilih |
| 1:20–1:55 | Orang Dalam: 4 NPC melakukan transaksi identik, explorer tidak membocorkan pelaku |
| 1:55–2:35 | Finale: terima sogokan, tetap pilih Maize. "Fatwell tidak akan pernah tahu." Lima Penjaga membuka hasil |
| 2:35–3:00 | Berkas Kasus: semua acak terverifikasi. Arsitektur singkat + penutup |

### Checklist syarat Zama
- [ ] Game jalan di Sepolia, dibangun di atas Zama Protocol
- [ ] Repo publik: kontrak + frontend
- [ ] Demo live di website (Vercel)
- [ ] README: cara main, apa yang dienkripsi & kenapa, arsitektur, alamat kontrak, cara jalanin lokal, kredit aset
- [ ] Video 3 menit, suara asli
- [ ] Thread X
- [ ] Form submit terkirim sebelum 14 Des 23:59 AOE

---

## 12. Pertanyaan terbuka
1. Ukuran tim: sendiri atau ada tim? (menentukan berapa P1 yang realistis)
2. Narasi pembuka C0 pakai suara yahya?
3. ~~Nama game tetap "Shadow Isle"?~~ Diputuskan 13 Des 2026: nama game **DMV: Dead Men Vote**, Shadow Isle jadi nama pulaunya saja.
4. Jabatan Fatwell: Gubernur (usulan) atau Walikota?
