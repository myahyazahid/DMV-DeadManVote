> ⚠️ ARSIP: konsep lama sebelum pivot ke cerita pemilu (5 Des 2026). Acuan yang berlaku: ../PRD.md dan ../CERITA-PEMILU.md

# Shadow Isle — Konsep Game (draft v0.3, western + santai bertani)

> Hackathon: Zama Developer Program Season 5, track "Confidential Gaming" (FHE)
> Karakter: **Kotak**, versi koboi (topi lebar, syal, ransel jadi tas pelana)
> Preview karakter: `shadow-isle-karakter.html`
> Daftar resource gratis: `RESOURCES.md` · Aturan lomba: `ATURAN-ZAMA.md` · Tech stack: `TECH-STACK.md`
> **Deadline submit: 14 Des 2026, 23:59 AOE** (sisa ±10 hari)
> Bagian bertanda ❓ butuh keputusan kamu

---

## 1. Pitch

**Shadow Isle adalah game western semi open world di browser. Kamu dan 3–7 teman jadi koboi kotak di pulau era demam emas: berburu buronan, menggali klaim emas, duel di jalan berdebu. Kalau capek tegang, pulang ke wisma sendiri: bertani, mancing, rawat hewan, dan dekorasi rumah. Tapi lokasi emas, isi tas pelana, benih langka, dan siapa pengkhianat di geng kalian semuanya terenkripsi on-chain.**

Rasa yang dikejar: dua mood dalam satu pulau. **Tegang** (koboi, kota berdebu, duel siang bolong) dan **santai** (kebun kecil, sungai buat mancing, rumah kayu yang bisa dihias, ala game bertani santai). Semua nama, karakter, dan aset original (terinspirasi genre western, bukan meniru game tertentu).

Kenapa harus FHE: di game on-chain biasa, siapa pun bisa baca lokasi emas, isi tas, dan peran pengkhianat langsung dari contract. Dengan fhEVM, data itu terenkripsi di dalam contract tapi tetap bisa dihitung. Tidak ada server terpercaya, dan kami sebagai developer pun tidak bisa curang.

---

## 2. Dunia: Pulau Bayangan (semi open world)

Satu pulau ukuran sedang, bisa dijelajah naik kuda dalam ±2 menit dari ujung ke ujung. ❓ Pilih 3 zona untuk MVP.

| Zona | Rasa | Fungsi di game |
|---|---|---|
| **Kota Debu** | Saloon, papan buronan, kantor sheriff, bank | Hub: ambil misi, tukar emas, lelang, duel |
| **Ngarai Merah** | Tebing, kaktus, jembatan kayu | Persembunyian buronan, jalur penyergapan |
| **Tambang Tua** | Rel tambang, lentera, gua gelap | Klaim emas terenkripsi, dinamit |
| **Rawa Kabut** | Kabut, pohon mati | Jalan pintas berisiko, pandangan terbatas |
| **Kamp Geng** | Tenda, api unggun, kuda | Base pemain, rapat malam & voting |
| **Dermaga** | Kapal, peti barang | Kabur dari pulau di akhir sesi |
| **Lembah Wisma** | Padang rumput, sungai, rumah kayu | Zona aman (tanpa duel/rampok): kebun, kandang, mancing, brankas pribadi |

---

## 3. Core loop (satu sesi ±15 menit, siklus siang–malam)

```
Pagi: berangkat dari Kamp Geng
   ↓
Siang: jelajah naik kuda (real-time, off-chain)
   ├─ Buru buronan  → ikuti JEJAK terenkripsi (panas/hangat/dingin)
   ├─ Gali klaim emas → hasil cuma kamu yang tahu
   └─ Ke Kota Debu  → tukar emas, ikut lelang, tantang duel
   ↓
Senja: Pengkhianat beraksi (curi dari tas, bocorkan lokasi ke buronan)
   ↓
Malam: Api unggun → diskusi → VOTING terenkripsi
   ↓
Akhir sesi: lari ke dermaga → reveal emas tiap orang + siapa Pengkhianat
```

---

## 3b. Lapisan santai: hidup di Lembah Wisma

Biar pemain nggak terus-terusan tegang, tiap pemain punya **wisma** (petak tanah + rumah kayu) di Lembah Wisma. Ini zona aman: tidak ada duel dan tidak bisa dirampok.

```
Pagi: siram kebun, kasih makan ayam/sapi
   ↓
Siang: berangkat ke kota/tambang (mode tegang)  ─┐
   ↓                                             │ bebas pilih
Sore: mancing di sungai, panen, hias rumah  ←────┘
   ↓
Hasil panen/ikan dijual di Pasar Kota Debu → emas buat beli benih, alat, dekorasi
```

**Kenapa nyambung sama mode koboi:** emas dari tambang dipakai beli benih dan alat di wisma, dan hasil wisma (makanan) bikin Kotak lebih kuat saat duel atau gali (misal +1 kesempatan gali per hari). Pemain yang suka santai tetap punya kontribusi ke ekonomi pulau.

Cara mainnya bisa beda-beda: ada yang 80% koboi, ada yang 80% petani. Dua-duanya bisa menang.

---

## 4. Mekanik FHE (inti penilaian juri)

### 4.1 Klaim emas tersembunyi
- Tambang dibagi grid. Contract membuat lokasi urat emas pakai random terenkripsi (`FHE.randEuint8`), disimpan sebagai `euint8 x, y`.
- Pemain menggali di satu petak. Contract menghitung jarak terenkripsi (`FHE.sub`, `FHE.lt`, `FHE.select`) dan memberi petunjuk: dingin / hangat / panas / ketemu.
- Izin dekripsi petunjuk cuma untuk penggali (`FHE.allow`). Orang lain lihat kamu menggali, tapi tidak tahu hasilnya. Kamu bisa bluffing.

### 4.2 Jejak buronan
- Persembunyian buronan NPC juga koordinat terenkripsi. Pemain "membaca jejak" di suatu titik dan dapat petunjuk arah kasar yang cuma dia bisa baca.
- Hadiah buronan (`euint32`) disembunyikan sampai buronan tertangkap, jadi poster bilang "Hadiah: ???".

### 4.3 Tas pelana terenkripsi
- Tiap pemain punya saldo terenkripsi: emas, peluru, dinamit, peta.
- Papan skor selama game cuma bilang "???".
- **Merampok**: contract cek terenkripsi apakah target punya emas (`FHE.ge`), lalu memindahkan sejumlah emas **atau 0** dengan `FHE.select`. Transaksinya kelihatan, hasilnya tidak.

### 4.4 Duel tanpa curang (mekanik khas, bagus buat demo)
- Dua koboi saling tantang. Masing-masing mengirim pilihan terenkripsi: **Tembak / Menghindar / Isi Peluru** (mirip batu-gunting-kertas versi koboi), plus taruhan emas.
- Contract menentukan pemenang di atas ciphertext. Karena pilihan terenkripsi, lawan tidak bisa mengintip mempool lalu memilih belakangan (anti front-running).
- Pemenang mengambil taruhan dari tas pelana lawan, semuanya tetap terenkripsi.

### 4.5 Pengkhianat di geng
- Di awal sesi, contract mengacak satu Pengkhianat (`ebool isTraitor`). Tiap pemain cuma bisa dekripsi perannya sendiri.
- Semua pemain punya tombol aksi yang sama ("Periksa kuda", "Jaga kamp"). Efeknya ditentukan terenkripsi oleh `isTraitor`: untuk Pengkhianat, aksi itu diam-diam mencuri atau membocorkan lokasi. Dari transaksi on-chain pun tidak ketahuan siapa pelakunya.

### 4.6 Voting & lelang tertutup
- **Voting malam**: suara dikirim terenkripsi, dijumlah terenkripsi, cuma hasil akhir yang dibuka. Siapa milih siapa tetap rahasia.
- **Lelang peta di saloon** (stretch): penawaran terenkripsi, contract mencari tertinggi dengan `FHE.gt` + `FHE.select`. Yang kalah tidak pernah tahu angka pemenang.

### 4.7 Benih misteri (santai + Fairness)
- Benih dibeli di pasar dalam keadaan "misteri". Saat ditanam, contract mengacak sifatnya on-chain (`FHE.randEuint8`): biasa, bagus, atau **emas langka**.
- Sifatnya terenkripsi dan cuma pemilik yang bisa intip saat tumbuh. Pemain lain cuma lihat tanaman biasa.
- Saat panen, hasil masuk tas pelana terenkripsi. Di akhir sesi semua hasil acak dibuka publik, jadi pemain bisa cek tidak ada yang dicurangi. **Ini langsung menjawab kriteria Fairness juri.**

### 4.8 Pasar tertutup
- Harga jual di pasar ditentukan dari total pasokan yang **terenkripsi**: makin banyak yang jual labu, makin murah, tapi tidak ada yang tahu berapa banyak orang lain menanam labu.
- Pemain menebak tren pasar tanpa bisa mengintip kebun orang. (Stretch.)

### 4.9 Brankas wisma
- Emas yang disimpan di brankas rumah aman dari rampok, tapi isinya tetap terenkripsi. Pemain memilih: simpan di brankas (aman, tidak bisa dipakai taruhan) atau bawa di tas (berisiko, tapi bisa dipakai duel).

---

## 5. Arsitektur

Transaksi FHE dan dekripsi butuh beberapa detik, jadi pisahkan yang real-time dan yang rahasia.

| Lapisan | Isi | Teknologi |
|---|---|---|
| Real-time (off-chain) | Gerak, naik kuda, animasi, chat | Server WebSocket ringan (Colyseus atau PartyKit) |
| Rahasia (on-chain) | Emas, jejak, tas pelana, duel, peran, voting | Smart contract fhEVM di Sepolia |
| Klien | Render 3D, enkripsi input, dekripsi milik sendiri | three.js + Zama Relayer SDK |

**Latency disamarkan jadi gameplay:** menggali = animasi mencangkul 3–5 detik, duel = hitungan mundur "3… 2… 1… DOR!", membaca jejak = animasi jongkok. Selama itu transaksi FHE jalan.

**Tanpa popup wallet tiap aksi:** burner wallet otomatis di browser, diisi testnet ETH di awal.

---

## 6. Tech stack

Detail lengkap, diagram, dan jadwal 10 hari ada di `TECH-STACK.md`. Ringkasnya: fhevm-hardhat-template + `@fhevm/solidity` + token ERC-7984 (OpenZeppelin) di Sepolia, frontend Vite + React Three Fiber + `@zama-fhe/relayer-sdk`, session key supaya tanpa popup, PartyKit untuk sinkron posisi.

---

## 7. Scope hackathon

### MVP (wajib jadi)
1. Pulau dengan 3 zona: Kota Debu, Tambang Tua, Lembah Wisma (sekalian jadi tempat spawn). Kotak koboi bisa jalan.
2. Klaim emas terenkripsi + petunjuk panas/dingin (random on-chain, dibuka di akhir ronde untuk kriteria Fairness).
3. Tas pelana terenkripsi + reveal di akhir.
4. Duel terenkripsi 1v1.
5. **Wisma mini:** 1 petak kebun 3x3 + benih misteri terenkripsi (kontraknya murah karena pakai pola random yang sama dengan lokasi emas).
6. 2–4 pemain online bareng.

### Stretch
7. Pengkhianat + voting malam.
8. Mancing di sungai (ikan langka diacak terenkripsi), hewan ternak, dekorasi rumah, brankas wisma, pasar tertutup.
9. Kuda (bisa ditunggangi).
10. Jejak buronan NPC + hadiah tersembunyi.
11. Lelang peta di saloon.
12. Zona tambahan + siklus siang–malam.

---

## 8. Demo untuk juri (±3 menit)

1. Dua jendela browser, dua koboi di Kota Debu.
2. A menggali di tambang → dapat "PANAS". Buka block explorer: yang tersimpan cuma ciphertext.
3. A dan B duel. Tunjukkan pilihan masing-masing tidak bisa diintip sebelum hasil keluar.
4. Seseorang merampok → transaksi terlihat, hasil tidak.
5. Akhir sesi: reveal emas + siapa Pengkhianat.

Penutup: *"Di Wild West, kamu tidak pernah tahu siapa yang bisa dipercaya. Di Shadow Isle, blockchain pun tidak tahu."*

---

## 9. Pertanyaan terbuka ❓

1. **Nama tetap "Shadow Isle"** atau mau nama yang lebih koboi? (ide: *Dust & Cipher*, *Gold Shadow*, *Pulau Bandit*)
2. **Kuda masuk MVP?** Usulanku stretch, karena animasi naik kuda makan waktu.
3. **Duel atau Pengkhianat** yang jadi fitur bintang di demo?
4. **Kamu sendiri atau tim?** (deadline sudah pasti 14 Des, jadi ini menentukan seberapa banyak stretch yang realistis)
5. **Porsi santai vs tegang:** wisma cukup kebun kecil dulu (usulanku), atau mau mancing juga masuk MVP?
6. **Gaya visual:** voxel (konsisten dengan Kotak) atau low-poly?
