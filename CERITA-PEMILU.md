# DMV: Dead Men Vote, Cerita Pemilu (v0.2, 5 Des 2026) · dokumen cerita utama

> Dokumen ini adalah **sumber cerita yang berlaku**. Spesifikasi fitur dan scope ada di `PRD.md`. Versi cerita lama (Old Gembok, gold rush) sudah dipindah ke `arsip/`.
> Arah dari yahya: pemilu yang diakali oknum sampai dia berkuasa terus, lalu detektif + ilmuwan membongkarnya, dan akhirnya pemungutan suara pakai konsep Zama (FHE).
> Semua tokoh, tempat, dan negara **fiktif**. Tidak menyindir partai, tokoh, atau negara nyata. Nada: western, lucu-satir, tapi misterinya serius.
> Bagian bertanda ❓ butuh keputusan kamu.

---

## 1. Premis

**Shadow Isle adalah wilayah merdeka di ujung peta yang bangga dengan demokrasinya: setiap 4 tahun warga memilih Gubernur dengan kotak suara kayu. Masalahnya, Gubernur Buckley Fatwell sudah menang 7 kali berturut-turut dengan 99,7% suara, termasuk suara dari 312 orang yang sudah meninggal. William, detektif kelana, dan Dr. Ada Quill, ilmuwan yang diusir karena "matematika berbahaya", menyelidiki kecurangan itu, membongkar siapa dalang sebenarnya, dan akhirnya menggelar pemilu jujur pertama di pulau itu: pemilu yang suaranya bisa dihitung tapi tidak bisa dibaca siapa pun.**

Kalimat pitch: *"Selama 28 tahun, satu orang tahu isi setiap kotak suara. Kami membuat kotak suara yang bahkan pembuatnya tidak bisa intip."*

---

## 2. Lore: Shadow Ink (= FHE versi cerita)

- **Shadow Ink** ditemukan Dr. Ada Quill: tinta yang angkanya bisa **dijumlah, dibandingkan, dan dipindah** oleh mesin, tapi **tidak bisa dibaca** mata siapa pun.
- Untuk membuka tinta itu, butuh **Kunci Lima Penjaga**: kunci dipecah ke lima orang berbeda, dan butuh mayoritas dari mereka bersama-sama. Tidak ada satu orang pun, termasuk Ada, yang bisa membuka sendirian.
- **Brass Counter** = mesin hitung kuningan di Balai Kota. Di bab akhir, mesin ini diganti dengan **Quill Engine** yang menghitung di atas tinta.

| Di cerita | Di teknologi |
|---|---|
| Shadow Ink | Ciphertext (`euint`, `ebool`) |
| Quill Engine | Smart contract fhEVM + coprocessor Zama |
| Kunci Lima Penjaga | Threshold decryption (KMS Zama) |
| Segel nama pemilik | `FHE.allow` (ACL) |
| Membuka hasil di alun-alun | Public decryption |
| "Tidak bisa membuktikan pilihanmu ke penyogok" | Receipt-free voting: suaramu terenkripsi, tidak ada bukti yang bisa dijual |

---

## 3. Dunia

| Tempat | Isi | Peran di cerita |
|---|---|---|
| **Foggy Pier** | Dermaga berkabut | William tiba, kapal Syndicate datang diam-diam |
| **Dusty Hollow** | Ibu kota kecil: Balai Kota, saloon, kantor sheriff | Pusat kampanye dan Rumah Hitung |
| **The Counting House** | Ruang belakang Balai Kota, selalu terkunci | Tempat suara "dihitung ulang" |
| **Boot Hill** | Kuburan di bukit | Asal 312 "pemilih hantu" |
| **Old Ruby Mine** | Tambang tua | Gudang kotak suara asli yang disembunyikan |
| **Willow Valley** | Padang, kebun, wisma warga | Rumah warga kecil, markas rahasia Ada |
| **Red Canyon** | Ngarai | Persembunyian Cinder Jack, preman bayaran |

---

## 4. Tokoh

### Protagonis
| Tokoh | Siapa |
|---|---|
| **William** | Detektif kelana dari Lantern Agency. Pendiam, topi lebar, tas pelana penuh catatan. Karakter pemain |
| **Dr. Ada Quill** | Ilmuwan eksentrik, kacamata tebal, rambut gosong karena eksperimen. Diusir dari Akademi Ibu Kota karena "matematika berbahaya". Penemu Shadow Ink |

### Sekutu
| Tokoh | Siapa | Rahasia |
|---|---|---|
| **Granny Maize** | Petani tua, pemilih paling setia | Suaminya ada di daftar 312 pemilih hantu, dan "memilih" Fatwell 3 kali setelah meninggal |
| **Sheriff Rusty Nails** | Sheriff, kelihatannya kaki tangan Fatwell | Diperas: utang ladang putrinya dipegang Fatwell. Berbalik jadi sekutu di Bab 2 |
| **Miss Ruby Lantern** | Pemilik saloon, ratu gosip | Pernah jadi petugas TPS. Menyimpan satu kotak suara asli tahun pertama |
| **Pebble** | Bocah penyemir sepatu | Pemberi petunjuk, sering "dengar sesuatu" |

### Antagonis
| Tokoh | Siapa | Rahasia |
|---|---|---|
| **Gubernur Buckley Fatwell** | Gubernur 28 tahun. Ramah, pandai pidato, perut buncit, suka memotong pita | Ternyata cuma boneka |
| **Clerk Tibbs** | Kepala Rumah Hitung, birokrat "tiga stempel" | Agen ganda. Pura-pura membelot ke William di Bab 3 |
| **Cinder Jack** | Preman bayaran, satu mata | Tukang intimidasi pemilih |
| **The Syndicate** | Bankir daratan bertopeng, tidak pernah muncul langsung | Dalang sebenarnya. Mereka mengendalikan Fatwell supaya bisa menguasai tambang dan dermaga pulau |

---

## 5. Alur cerita

### Prolog: Pemilu Ke-8
- **Dibuka langsung dengan aksi.** William turun dari kapal di Foggy Pier tepat di hari pemilu, dan langsung melihat Cinder Jack kabur membawa kotak suara asli setelah menukarnya dengan kotak palsu. Kejar-kejaran singkat lewat gang Dusty Hollow (tutorial jalan + lari, ±30 detik). Jack lolos, tapi menjatuhkan sesuatu.
- Kota penuh spanduk "FATWELL: STABIL, AMAN, SELAMANYA". Granny Maize mengomel: "Kotak suaraku tadi warnanya beda."
- Malamnya, hasil diumumkan: Fatwell 99,7%. Pesta kembang api.
- Seorang petugas TPS tua menyelinap ke William, menyerahkan **satu surat suara hangus** dengan tinta aneh yang berubah warna, lalu berbisik: *"Cari Quill. Dia tahu cara membuat suara yang tidak bisa dicuri."* Besok paginya petugas itu "pindah ke daratan" dan tidak pernah terlihat lagi.
- 🎮 *Gameplay:* tutorial jalan, ngobrol, ambil petunjuk.

### Bab 1: Pemilih dari Kuburan
- William mencocokkan daftar pemilih dengan batu nisan di Boot Hill: **312 orang mati ikut memilih**, termasuk suami Granny Maize.
- Petunjuk mengarah ke Willow Valley, ke laboratorium tersembunyi di bawah lumbung: Dr. Ada Quill.
- Ada awalnya menolak ("Terakhir kali aku membantu, aku diusir dari ibu kota"), tapi setuju setelah melihat surat suara hangus. Itu prototipe Shadow Ink miliknya yang dicuri bertahun-tahun lalu.
- **Twist:** Ada pernah menawarkan Shadow Ink untuk pemilu pulau 10 tahun lalu. Yang menolak, dan yang mengusirnya, adalah Fatwell.
- 🎮 *Gameplay:* cari kotak suara asli yang disembunyikan di Old Ruby Mine pakai petunjuk **panas/dingin terenkripsi**. Lokasinya diacak on-chain, dan cuma pencari yang tahu hasil petunjuknya.

### Bab 2: Sheriff yang Diperas
- William dan Ada mencoba masuk Counting House, tapi dihadang Sheriff Rusty Nails.
- Duel di jalan utama saat matahari tepat di atas kepala.
- Setelah duel, Rusty mengaku: dia diperas, utang ladang putrinya dipegang Fatwell. Dia memberi kunci pintu belakang Counting House.
- Di dalam, mereka menemukan **buku besar kedua**: angka asli vs angka yang diumumkan. Selisihnya ribuan suara setiap pemilu.
- **Twist:** buku besar itu ditandatangani bukan oleh Fatwell, tapi dengan cap ular perak yang tidak dikenal siapa pun.
- 🎮 *Gameplay:* **duel terenkripsi** (Tembak / Menghindar / Isi Peluru). Pilihan dikunci dengan Shadow Ink, jadi tidak ada yang bisa curang dengan menunggu pilihan lawan.

### Bab 3: Orang Dalam
- Clerk Tibbs datang diam-diam, gemetar: *"Aku sudah muak. Aku akan bantu kalian."* Dia memberi jadwal pemindahan kotak suara.
- Ada mengusulkan uji coba: **pemilihan kecil di saloon** (siapa ketua serikat petani) pakai Shadow Ink, untuk membuktikan ke warga bahwa sistemnya bisa dipercaya.
- Selama uji coba, satu orang di tim mencoba merusak hasil. Tidak ada yang tahu siapa, karena semua orang mengirim aksi yang terlihat sama.
- **Twist:** ternyata Tibbs adalah agen ganda. Jadwal yang dia beri adalah jebakan, dan Cinder Jack sudah menunggu di Red Canyon.
- 🎮 *Gameplay (solo, utama):* **Orang Dalam di antara 4 rekan NPC** (Rusty, Ruby, Pebble, Tibbs). Siapa Orang Dalam diacak terenkripsi on-chain, jadi frontend pun tidak tahu. Tiap NPC melakukan aksi "setor" yang terlihat sama, dan kontrak menghitung efeknya pakai `FHE.select(isMole, rusak, setor)`. Pemain mengamati, menginterogasi (tiap pertanyaan memberi petunjuk terenkripsi yang cuma pemain bisa baca), lalu menuduh. Tuduhan dicek on-chain.
- 🎮 *Gameplay (multiplayer, mode bebas):* sama, tapi salah satu pemain manusia yang jadi Orang Dalam, dan tuduhan lewat voting terenkripsi.

### Bab 4: Ikuti Uangnya
- William lolos dari jebakan Red Canyon (bandit + kejar-kejaran).
- Dari saku Cinder Jack ditemukan kuitansi: **Dana Pembangunan Dermaga**. Selama 20 tahun warga iuran untuk dermaga baru, tapi dermaganya tidak pernah jadi.
- Uangnya mengalir ke kapal-kapal tanpa bendera yang datang tengah malam ke Foggy Pier.
- Miss Ruby Lantern akhirnya membuka rahasianya: kotak suara asli dari pemilu pertama Fatwell. Isinya: Fatwell **kalah telak** di pemilu pertamanya.
- **Twist besar:** cap ular perak = lambang **The Syndicate**, bankir daratan. Fatwell bukan dalang, dia cuma boneka yang dipasang karena tambang dan dermaga pulau bernilai besar.
- 🎮 *Gameplay:* **kas bersama terenkripsi.** Warga mengumpulkan dana untuk mencetak Shadow Ink pemilu. Setoran tiap orang rahasia, total rahasia, dan cuma satu kabar yang dibuka: "dana sudah cukup?" ya/tidak.

### Bab 5: Tinta yang Dicuri
- Malam sebelum pemilu baru, lab Ada dibakar. **Ada diculik**, rumus Shadow Ink dicuri.
- Pagi harinya Fatwell berpidato: *"Demi kemajuan, pemilu tahun ini memakai teknologi tinta rahasia!"* Warga bingung: itu kan ide Ada?
- Pebble mendengar rencananya: Syndicate memakai tinta curian, tapi dengan **satu kunci tunggal** yang dipegang Fatwell. Jadi suaranya tetap terenkripsi, tapi Fatwell bisa membaca semuanya, mengancam yang memilih lawan, dan mengubah hasil.
- Ini pelajaran inti cerita: **enkripsi saja tidak cukup kalau satu orang memegang kuncinya.**
- William menyelamatkan Ada dari kapal Syndicate di Foggy Pier. Ada menjelaskan rancangan aslinya: **Kunci Lima Penjaga**, dipecah ke lima orang yang tidak saling percaya (Granny Maize, Sheriff Rusty, Miss Ruby, Pebble mewakili anak-anak, dan satu wakil Fatwell sendiri). Tidak ada yang bisa membuka suara sendirian.
- 🎮 *Gameplay:* kumpulkan pecahan kunci dari lima penjaga (misi jelajah), sambil dikejar anak buah Cinder Jack.

### Bab 6: Pemilu Jujur Pertama (finale)
- Hari pemilu. Quill Engine dipasang di alun-alun. Penantang Fatwell: **Granny Maize**, yang dicalonkan warga karena "satu-satunya orang yang tidak pernah bohong".
- Fatwell mencoba trik terakhir: **membeli suara.** "Satu suara untukku, sekantong emas untukmu. Tunjukkan bukti pilihanmu!" Tapi tidak ada yang bisa menunjukkan bukti, karena suara mereka terenkripsi. Penyogok tidak bisa tahu apakah dia ditipu. Jual-beli suara langsung mati.
- Clerk Tibbs mencoba menyabotase Quill Engine, tapi mesin cuma menghitung tinta. Tidak ada angka yang bisa diubah tanpa ketahuan.
- **Pemain benar-benar memilih: Granny Maize atau Fatwell.** Hasilnya sungguhan dari suara pemain + warga NPC, bukan skrip.
- Lima Penjaga membuka hasil bersama-sama di alun-alun.
  - **Granny Maize menang (ending utama):** Fatwell, di depan tukang foto, mencoba memotong pita dermaga setengah jadi sambil berpidato: *"Pembangunan berjalan sesuai rencana!"* Sheriff Rusty memborgolnya.
  - **Fatwell menang secara jujur (ending satir):** untuk pertama kalinya, kemenangannya sah. Fatwell bingung, lalu berpidato: *"Akhirnya rakyat memilihku... tanpa aku perlu repot!"* Warga saling pandang. Ada menghela napas: *"Demokrasi tidak menjamin pilihan yang bagus. Cuma menjamin pilihan itu benar-benar milik kalian."*
  - Peluang Granny Maize menang naik sesuai jumlah bukti yang pemain kumpulkan di Bab 1–4 (warga NPC lebih yakin kalau buktinya banyak).
- 🎮 *Gameplay:* **Jual-beli suara jadi mekanik.** Sebelum voting, anak buah Fatwell menawari pemain sekantong emas: "Pilih Fatwell, dan tunjukkan buktinya." Pemain boleh **menerima emasnya lalu tetap memilih bebas**, karena suaranya terenkripsi dan tidak ada bukti pilihan yang bisa ditunjukkan. Fatwell membayar banyak orang dan tidak pernah tahu siapa yang menipunya.
- 🎮 *Gameplay:* **pemain benar-benar voting di dalam game** pakai suara terenkripsi on-chain (solo: bersama warga NPC yang suaranya juga terenkripsi, dengan pilihan acak on-chain). Hasil dibuka lewat public decryption. Ini sekaligus momen utama video demo.

### Epilog: Ular Masih di Laut
- Pulau berpesta. Granny Maize dilantik dan langsung menyuruh semua orang bekerja bakti membangun dermaga.
- Di laut, kapal tanpa bendera menjauh. Di dek, sosok bertopeng meremas surat: *"Pulau itu sudah punya tinta. Kita butuh pulau lain."*
- Ada dan William berdiri di dermaga. Ada: *"Mereka akan kembali."* William memasang topi: *"Biar saja. Kali ini suaranya tidak bisa dibeli."*
- Hook untuk lanjutan (dan untuk mode bebas multiplayer).

---

## 6. Peta bab ke mekanik FHE

| Bab | Mekanik inti | Fungsi kontrak (draft) | Kenapa harus FHE |
|---|---|---|---|
| Prolog | Tutorial, saldo/tas pribadi terenkripsi | `joinRound` | Inisialisasi data rahasia pertama |
| 1 | Pencarian panas/dingin | `dig(x,y)` + `FHE.randEuint8` | Kalau lokasi publik, semua orang langsung tahu jawabannya |
| 2 | Duel terenkripsi | `challengeDuel`, `answerDuel` | Kalau pilihan publik, lawan tinggal pilih belakangan |
| 3 | Peran rahasia + aksi tak terbedakan + voting | `act()` dengan `FHE.select`, `vote()` | Kalau peran publik, game langsung selesai. Bahkan transaksi pun tidak membocorkan pelaku |
| 4 | Kas bersama + bocoran terkontrol | `deposit()`, `FHE.ge` lalu public decrypt | Total rahasia, cuma satu fakta ya/tidak yang dibuka |
| 5 | Threshold key (cerita) | (penjelasan, bukan kontrak baru) | Menjelaskan ke juri kenapa KMS Zama terdesentralisasi itu penting |
| 6 | Pemilu terenkripsi receipt-free | `castVote()`, `tally()`, public decrypt | Suara tidak bisa dibeli karena tidak ada bukti pilihan |

Semua bab memakai **4 mekanik inti yang sama**: pencarian terenkripsi, duel, peran rahasia + aksi tak terbedakan, voting/kas terenkripsi. Ceritanya panjang, tapi kontraknya tetap kecil.

---

## 7. Cara membuatnya muat dalam 10 hari

Cerita yang panjang mahal kalau dibuat dengan cutscene 3D. Jadi:

- **Cerita disampaikan lewat panel komik + kotak dialog** di antara ronde (gambar statis dari engine + teks). Murah dibuat, tetap terasa sinematik.
- **Gameplay 3D cuma di 3 lokasi**: Dusty Hollow (alun-alun + Counting House), Old Ruby Mine, Willow Valley.
- **Prioritas yang benar-benar dimainkan untuk submit:**
  1. Bab 1 (gali) — MVP
  2. Bab 2 (duel) — MVP
  3. Bab 6 (pemilu jujur) — MVP, karena ini demo utama
  4. Bab 3 (orang dalam) — prioritas pertama setelah MVP
  5. Bab 4 (kas) — stretch
  6. Bab 5 — cukup panel komik, tanpa gameplay baru
- **Mode bebas (replayable):** setelah cerita, pemain bisa main "Musim Pemilu" multiplayer berulang kali: gali bukti, duel, ada Orang Dalam, dan voting di akhir. Ini yang bikin game bisa dimainkan juri lebih dari sekali.

---

## 7b. Improve supaya menang (disetujui 5 Des 2026)

| # | Improve | Kenapa | Kriteria juri yang dikejar |
|---|---|---|---|
| 1 | **Orang Dalam versi solo** (4 NPC, peran terenkripsi on-chain) | Juri kemungkinan main sendirian. Hidden-role tetap bisa dicoba tanpa perlu 4 orang | Gameplay, Confidentiality, Functionality |
| 2 | **Jual-beli suara jadi mekanik** (terima sogokan, tetap pilih bebas) | Voting adalah contoh FHE paling umum. Mekanik receipt-free ini membuatnya beda dan cuma mungkin dengan FHE | Confidentiality, Demo |
| 3 | **Panel "Mata Juri"**: ciphertext/handle live dari kontrak di samping layar | Juri langsung lihat apa yang rahasia tanpa membuka Etherscan | Demo, Confidentiality |
| 4 | **Seru dalam 2 menit pertama**: prolog maksimal ±45 detik, lalu langsung gali petunjuk terenkripsi | Juri sibuk dan menilai banyak game | Gameplay & UX |
| 5 | **Jalan dulu**: Bab 1 → Bab 2 → Finale end-to-end di Sepolia sebelum menambah apa pun | Demo yang tidak jalan = kalah | Functionality |

Urutan kerja yang disesuaikan: kontrak (gali, duel, vote + sogokan) → jalur Bab 1/2/Finale → Orang Dalam solo → cutscene → sisanya.

---

## 7c. Cutscene

### Gaya: "diorama" di dalam engine
Cutscene **dirender langsung di three.js**, di adegan kartun yang sama dengan gameplay. Tidak ada video pra-render, tidak ada animasi rumit.

- **Kamera** bergerak mulus antar titik (pan, zoom, orbit pelan), seperti melihat diorama mainan.
- **Tokoh** cuma pakai animasi sederhana: memantul saat bicara, topi miring, kepala menoleh, gemetar, melompat. Cocok dengan gaya kartun bulat dan murah.
- **Kotak dialog** gaya buku cerita: potret tokoh, teks mengetik huruf per huruf, bunyi "blip" khas per tokoh (Fatwell rendah dan berat, Pebble tinggi dan cepat).
- **Letterbox** (bar hitam atas-bawah) + filter warna sepia tipis supaya terasa "film western".
- **Panel komik** untuk adegan yang mahal (kebakaran, penculikan, kejar kapal): screenshot dari engine diberi bingkai, filter, dan teks narasi. Tampil berurutan dengan efek geser.
- Semua bisa di-**skip** (tahan Spasi), dan maksimal ±40 detik per cutscene.
- Teks dalam bahasa Inggris, tanpa voice acting (musik + efek suara saja). Video pitch 3 menit tetap pakai suara asli kamu.

### Trik khusus: cutscene = layar tunggu FHE
Transaksi dan dekripsi FHE butuh beberapa detik. Cutscene pendek dipakai untuk menutup waktu tunggu itu, sehingga pemain tidak pernah melihat loading:
- Hitung mundur duel berjalan **sambil** transaksi duel diproses.
- Di finale, adegan **Lima Penjaga memutar kunci satu per satu** diputar **sambil** public decryption berjalan. Kalau hasil sudah siap, adegan langsung lanjut ke kunci terakhir.

### Daftar cutscene
| Kode | Kapan | Isi | Gaya | Durasi | Prioritas |
|---|---|---|---|---|---|
| C0 | Pembuka | Kabut di Foggy Pier, kapal tiba, spanduk "FATWELL: STABIL, AMAN, SELAMANYA", judul game muncul | Diorama | 20 dtk | MVP |
| C1 | Prolog | Granny Maize memilih, Cinder Jack menukar kotak suara, pengumuman 99,7% + kembang api | Diorama | 25 dtk | MVP |
| C2 | Prolog akhir | Petugas tua menyerahkan surat suara hangus: "Cari Quill." | Diorama | 15 dtk | MVP |
| C3 | Akhir Bab 1 | Kamera menyapu 312 nisan di Boot Hill, lalu turun ke lab rahasia Ada di bawah lumbung | Diorama | 30 dtk | Stretch |
| C4 | Awal Bab 2 | Standoff tengah hari, angin, gulungan rumput liar. Sekaligus layar tunggu tx duel | Diorama | 10 dtk | MVP |
| C5 | Akhir Bab 2 | Sheriff Rusty mengaku diperas, memberi kunci. Buku besar kedua dengan cap ular perak | Diorama | 20 dtk | Stretch |
| C6 | Bab 3 | Tibbs pura-pura membelot. Twist: jebakan di Red Canyon | Diorama + panel | 25 dtk | Stretch |
| C7 | Bab 4 | Kotak suara asli Miss Ruby: Fatwell kalah di pemilu pertamanya. Reveal The Syndicate | Panel komik | 20 dtk | Stretch |
| C8 | Bab 5 | Lab terbakar, Ada diculik, pidato "tinta rahasia" Fatwell, penyelamatan di kapal | Panel komik | 30 dtk | Stretch |
| C9 | Bab 5 akhir | Ada menjelaskan Kunci Lima Penjaga (sekaligus penjelasan FHE + KMS untuk juri) | Diorama | 25 dtk | MVP |
| C10 | Finale | Anak buah Fatwell menawari sogokan (interaktif: terima/tolak) | Diorama | 10 dtk | MVP |
| C11 | Finale | Lima Penjaga memutar kunci = layar tunggu public decryption, hasil diumumkan | Diorama | 15–30 dtk | MVP |
| C12 | Finale akhir | Fatwell potong pita dermaga setengah jadi: "Pembangunan berjalan sesuai rencana!", diborgol Rusty | Diorama | 20 dtk | MVP |
| C13 | Epilog | Kapal Syndicate menjauh, sosok bertopeng: "Kita butuh pulau lain." | Diorama | 15 dtk | Stretch |

Total semua ±5 menit. MVP (C0, C1, C2, C4, C9, C10, C11, C12) ±2,5 menit. Yang stretch tetap bisa diganti 1–2 panel komik statis supaya cerita tidak bolong.

### Cara membuatnya (murah)
- **Cutscene = data, bukan kode.** Tiap cutscene ditulis sebagai file JSON berisi daftar "shot": posisi + target kamera, aksi tiap tokoh, dan baris dialog. Satu komponen `CutscenePlayer` memutar semuanya (pakai tween kamera dari drei/GSAP).
- Contoh satu shot:
  ```json
  { "camera": { "pos": [12, 6, 8], "look": [0, 1, 0], "dur": 3 },
    "actors": { "fatwell": "bounce", "rusty": "tiltHat" },
    "line": { "who": "fatwell", "text": "Construction is proceeding as planned!" } }
  ```
- Estimasi kerja: sistem `CutscenePlayer` + kotak dialog ±1 hari, lalu tiap cutscene diorama ±1–2 jam, panel komik ±30 menit per set.
- **Untuk video demo:** C0 (pembuka), C10 (sogokan), dan C11 (Lima Penjaga) adalah 3 potongan terbaik untuk ditaruh di video 3 menit.

### Pertanyaan cutscene ❓
1. Gaya diorama + panel komik oke, atau mau semuanya panel komik saja (lebih cepat, kurang hidup)?
2. Narasi pembuka (C0) mau pakai suara kamu sendiri? Bisa sekalian dipakai di video pitch.

---

## 8. Pertanyaan ❓

1. **Jabatan Fatwell:** "Gubernur" (lebih dekat ke presiden) atau tetap "Mayor/Walikota"?
2. ~~Pemenang finale~~ → sudah diputuskan: pemain memilih Granny Maize vs Fatwell, hasil sungguhan, ada ending satir kalau Fatwell menang jujur.
3. **Nada:** lucu-satir seperti draft ini, atau lebih gelap/noir?
4. **Bahasa teks di game:** Inggris (usulanku, juri internasional) dengan nama-nama tetap seperti ini?
5. **Lapisan santai (kebun):** tetap ada di Willow Valley sebagai selingan, atau dibuang supaya fokus ke cerita?
