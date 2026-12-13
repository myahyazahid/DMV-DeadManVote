> ⚠️ ARSIP: konsep lama sebelum pivot ke cerita pemilu (5 Des 2026). Acuan yang berlaku: ../PRD.md dan ../CERITA-PEMILU.md

# Shadow Isle — Core Game (v0.1, 4 Des 2026)

> Merangkum core yang sekarang ada di `ALUR-CERITA.md` (v0.2, dua ritme) + `KONSEP-GAME.md` (v0.3), menunjukkan bagian yang bentrok, lalu mengusulkan core yang lebih rapat.
> Bagian bertanda ❓ butuh keputusan kamu.

---

## 1. Core yang sekarang (apa adanya di dokumen)

**Satu kalimat:** satu sesi ±15 menit = satu "Musim Emas". 3–7 koboi kotak berebut emas pulau Old Gembok, dan siapa yang naik kapal terakhir dengan emas terbanyak jadi Pemilik Pulau. Di antara mereka ada satu Pengkhianat bayaran Serikat Bayangan.

### Alur cerita per sesi
| Babak | Yang terjadi | FHE |
|---|---|---|
| Prolog: Kapal Pagi | Tiba di dermaga, tas pelana disegel, amplop peran dibagi | Saldo + peran terenkripsi |
| 1. Siang, Demam Emas | Wasiat dibacakan, pemain menggali / buru buronan / dagang | Hint panas-dingin, hadiah "???" |
| 2. Siang Bolong | Duel di jalan utama dengan taruhan emas | Pilihan duel terenkripsi |
| 3. Senja | Bandit Taring Merah menyerbu, Pengkhianat mencuri diam-diam | `FHE.select(isTraitor, ...)` |
| 4. Malam, Api Unggun | Diskusi + voting usir satu orang | Voting terenkripsi |
| Finale: Kapal Terakhir | Semua segel dibuka di dermaga | Public decryption |

### Tujuan pemain
- **Jangka pendek (menit ke menit):** temukan urat emas lewat hint, menang duel, panen benih misteri, rampok orang.
- **Jangka sesi:** emas terbanyak di tas saat kapal berangkat.
- **Pengkhianat:** mencuri tanpa ketahuan, lolos dari voting.
- **Jangka panjang (lintas sesi):** belum ada. Wisma, kebun, dekorasi tersirat permanen, tapi tidak pernah ditulis.

### Lapisan santai (Lembah Wisma)
ALUR-CERITA v0.2 sudah memecah pulau jadi **dua ritme**: *Hidup Santai* (persisten, kebun, mancing, Festival Panen, brankas) dan *Musim Emas* (event ±15 menit saat kabut naik). Hasil panen dijual jadi emas atau bekal, emas Musim Emas dipakai upgrade rumah. Wasiat: *"Emas datang dan pergi bersama kabut. Tanah tetap tinggal."*

---

## 2. Celah dan konflik

| # | Masalah | Kenapa bermasalah |
|---|---|---|
| 1 | **Pengkhianat tidak punya tujuan yang beda.** Semua orang sudah bisa merampok siapa saja (misi "Perampok Jalanan") dan semua orang berebut jadi terkaya. | Kalau semua orang memang saling curi, "pengkhianat" cuma perampok biasa dengan bonus. Voting jadi tidak penting, karena tidak ada yang dilindungi bersama. |
| 2 | **Mode menang campur aduk:** individu (terkaya) vs tim (geng vs pengkhianat). | Pemain bingung harus kerja sama atau saling sikut. Ending "Pengkhianat tertangkap + pemain jujur terkaya" menggabungkan dua hal yang tidak saling terkait. |
| 3 | **Dua ritme sudah ada di cerita v0.2, tapi belum di konsep/tech stack.** KONSEP-GAME masih menaruh kebun di dalam ronde 15 menit, TECH-STACK menaruh `plant/harvest` per `roundId`. Selain itu di v0.2 amplop peran dibagi dua kali (di Prolog dan di Hari-hari tenang). | Kalau tidak diselaraskan, yang dibangun beda dengan yang diceritakan. Kebun persisten juga butuh state per pemain, bukan per ronde. |
| 4 | **Zona aman + brankas + rampok** tumpang tindih. | Tiga aturan untuk satu hal (lindungi emas). Kebanyakan untuk MVP. |
| 5 | **"Urat Ibu" satu vs "klaim emas" banyak.** Cerita bilang satu urat utama, konsep bilang grid klaim. | Tidak jelas: gali buat dapat emas sedikit-sedikit, atau berburu satu jackpot? |
| 6 | **Babak terlalu banyak untuk 15 menit.** 6 babak + raid NPC + voting + lari ke dermaga. | Tiap aksi FHE butuh beberapa detik (tx + dekripsi). Banyak babak = banyak menunggu. |
| 7 | **Jumlah pemain.** Cerita 3–7, MVP 2–4. Pengkhianat + voting baru masuk akal di 4+. | Demo 2 jendela browser tidak bisa menunjukkan pengkhianat. |
| 8 | **Duel tidak punya alasan.** Kenapa orang mau terima tantangan? | Kalau bisa menolak tanpa rugi, duel jarang terjadi. |
| 9 | **Terlalu banyak mekanik FHE (9).** | Juri menilai "kerahasiaan yang bermakna", bukan jumlah. Lebih baik 4 yang dalam daripada 9 yang tipis. |

---

## 3. Usulan core yang dirapatkan

### 3.1 Satu kalimat baru
**Geng koboi harus mengumpulkan cukup emas ke Peti Geng sebelum kapal terakhir berangkat, sambil diam-diam menimbun emas pribadi di tas pelana. Di antara mereka, satu Pengkhianat berusaha menguras peti tanpa ketahuan.**

Ini *semi-kooperatif*: kerja sama untuk peti, saling sikut untuk tas. Pengkhianat jadi punya tujuan yang jelas beda, dan voting jadi penting.

### 3.2 Kondisi menang
| Hasil di dermaga | Siapa menang |
|---|---|
| Peti Geng ≥ target **dan** Pengkhianat ketahuan/terusir | Geng menang. Pemain jujur dengan tas terberat dapat **Akta Pulau** |
| Peti Geng ≥ target, Pengkhianat lolos | Geng tetap berlayar, tapi Pengkhianat ikut dapat bagian peti. Akta Pulau tetap ke tas terberat (bisa saja si Pengkhianat) |
| Peti Geng < target | **Bayangan Menang.** Kapal tidak berangkat untuk geng, Pengkhianat menang sendiri |

Isi Peti Geng **terenkripsi**. Tidak ada yang tahu sudah cukup atau belum sampai Pak Baut memberi satu kabar publik di senja ("peti sudah setengah" ya/tidak, dari `FHE.ge` yang didekripsi publik). Ini memberi drama tanpa membocorkan angka.

### 3.3 Dilema inti setiap pemain
Setiap emas yang kamu dapat, kamu pilih: **setor ke Peti Geng** (bantu semua orang menang) atau **simpan di tas** (peluang Akta Pulau). Pilihan setor terenkripsi, jadi tidak ada yang tahu siapa yang pelit. Ini yang membuat FHE *menentukan* game: kalau setoran publik, tidak ada curiga, tidak ada bluff, pengkhianat langsung ketahuan.

Pengkhianat punya tombol yang sama ("Setor ke peti"). Untuknya, tombol itu diam-diam **mengambil** dari peti (`FHE.select(isTraitor, ambil, setor)`).

### 3.4 Tiga cara cari emas (gaya main)
| Gaya | Aksi | Risiko | FHE |
|---|---|---|---|
| **Penambang** | Gali di Tambang Tua, ikuti hint panas/dingin menuju Urat Ibu | Varians tinggi: bisa jackpot, bisa kosong | Lokasi acak terenkripsi + hint |
| **Petani** | Tanam benih misteri di wisma, panen di senja, jual di kota | Aman dan pelan, tapi ada lotre "emas langka" | Sifat benih acak terenkripsi |
| **Pistolero** | Tantang duel dengan taruhan | Murni adu baca lawan | Pilihan duel terenkripsi |

"Urat Ibu" = satu jackpot per ronde. Setiap galian juga memberi sedikit emas kecil (biar penambang tidak pulang kosong). Konflik #5 beres.

### 3.5 Bertani: pakai dua ritme dari cerita v0.2
- **Hidup Santai (persisten) = jangka panjang.** Kebun 3x3 per pemain, benih tumbuh berdasarkan waktu nyata (beberapa menit untuk demo), state per pemain, bukan per ronde. Tidak ada pengkhianat, tidak bisa diduel.
- **Musim Emas (ronde) = jangka pendek.** Semua tegang terjadi di sini.
- **Tiga tempat emas, satu aturan sederhana:**
  - *Tas pelana* (ronde): emas yang kamu bawa di Musim Emas, dihitung untuk Akta Pulau, bisa hilang di duel.
  - *Peti Geng* (ronde): emas bersama, syarat kapal berangkat.
  - *Brankas wisma* (persisten): setelah kapal berangkat, sisa tas pindah ke brankas. Dipakai beli benih, upgrade rumah, hias. Aman selamanya.
- Rampok bebas **dicoret** (konflik #4). Pencurian cuma lewat duel (terbuka) dan Pengkhianat ke Peti Geng (tersembunyi).
- Hubungan dua ritme: makanan dari kebun = bekal Musim Emas (misal +1 gali), emas Musim Emas = modal kebun dan rumah. Pemain santai tetap berguna, pemain koboi tetap butuh kebun.
- Festival Panen, mancing ikan langka, hadiah NPC: tetap di cerita, tapi masuk stretch.

### 3.6 Alasan menerima duel
Tantangan yang ditolak menghabiskan 1 "Keberanian" (penanda publik di atas kepala). Atau lebih sederhana: duel cuma bisa ditantang di Kota Debu, dan pemenang duel dapat tambahan bonus dari Sheriff Paku. ❓ Pilih salah satu nanti, bukan keputusan besar.

### 3.7 Alur ronde baru (±15 menit, 4 fase)
| Fase | Waktu | Isi |
|---|---|---|
| **Pagi** | 0–1 mnt | Kabut naik, lonceng berbunyi, kumpul di Kamp Geng, ambil bekal dari kebun, amplop peran (sekali saja) |
| **Siang** | 1–9 mnt | Gali, duel, setor ke peti. Fase utama |
| **Senja** | 9–11 mnt | Kabar publik Pak Baut soal peti, Pengkhianat paling aktif (raid Taring Merah = stretch) |
| **Malam + Kapal** | 11–15 mnt | Api unggun, voting tertutup, lari ke dermaga, semua segel dibuka, sisa tas pulang ke brankas |

Prolog "Kapal Pagi" (tiba di pulau, dapat wisma, tanam benih pertama) cukup sekali saat pemain baru pertama main, bukan tiap ronde.

### 3.8 Mekanik FHE yang dipertahankan (4 inti + 1)
1. **Peti Geng terenkripsi** + setor rahasia + aksi Pengkhianat (baru, jantung game)
2. **Tas pelana terenkripsi** (ERC-7984)
3. **Lokasi emas + hint panas/dingin** (random on-chain, dibuka di akhir = Fairness)
4. **Duel terenkripsi**
5. Benih misteri (pakai ulang pola random no. 3, murah)

Voting = bagian dari no. 1. Lelang, jejak buronan, pasar tertutup, brankas, rampok bebas: dicoret atau ke daftar "kalau ada waktu".

---

## 4. Dampak ke scope

### MVP baru
1. 3 zona: Kota Debu, Tambang Tua, Lembah Wisma (dermaga cukup di pinggir kota).
2. Gali + hint + Urat Ibu.
3. Tas pelana + Peti Geng terenkripsi + setor.
4. Duel 1v1.
5. Kebun 3x3 benih misteri (persisten per pemain) + brankas sederhana.
6. Reveal akhir ronde.

Perlu diubah di TECH-STACK: `plant/harvest` jangan pakai `roundId`; tambah `deposit(roundId, externalEuint32 amount)` untuk Peti Geng.

### Prioritas pertama setelah MVP
7. Pengkhianat + voting (menggunakan Peti Geng yang sudah ada, jadi kontraknya kecil).

Tanpa Pengkhianat pun game sudah utuh: geng tetap harus memenuhi peti, dan ada persaingan Akta Pulau. Jadi kalau waktu habis, demo tetap masuk akal.

### Demo 3 menit
2–3 jendela browser. Tunjukkan: gali dapat "PANAS", explorer cuma ciphertext, duel, setor ke peti (tidak ada yang tahu jumlahnya), kabar senja "peti belum setengah!", voting, reveal di dermaga siapa Pengkhianat dan siapa yang pelit.

---

## 5. Keputusan untuk kamu ❓

1. **Struktur menang:** semi-kooperatif dengan Peti Geng (usulan) atau tetap bebas "terkaya menang"?
2. **Dua ritme dari cerita v0.2** (kebun persisten + Musim Emas) dipakai juga di konsep dan kontrak? Usulanku ya, dengan isi santai MVP cuma kebun + brankas.
3. **Jumlah pemain target:** 3–6 (usulan, pengkhianat butuh minimal 3) atau 2–4?
4. **Alasan terima duel:** penalti tolak, atau bonus Sheriff?
