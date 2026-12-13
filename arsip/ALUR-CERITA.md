> ⚠️ ARSIP: konsep lama sebelum pivot ke cerita pemilu (5 Des 2026). Acuan yang berlaku: ../PRD.md dan ../CERITA-PEMILU.md

# Shadow Isle — Alur Cerita (draft v0.2: + kehidupan santai di ladang)

> Pendamping `KONSEP-GAME.md`. Fokus dokumen ini: dunia, tokoh, faksi, plot, misi, dan **kenapa di dalam cerita semuanya harus rahasia** (biar mekanik FHE terasa natural, bukan tempelan).
> Nada: western yang santai dan lucu, semua tokoh berkepala kotak (voxel). Original, bukan meniru game tertentu.
> **Baru di v0.2:** lapisan hidup santai ala farming/life-sim (rumah, ladang, mancing, festival) di samping demam emas. Lihat bagian 4 dan 7.
> Bagian bertanda ❓ butuh keputusan kamu.

---

## 1. Premis satu kalimat

**Si tua Gembok, tukang kunci paling jenius di Pulau Bayangan, mengunci seluruh emas pulau dengan "Tinta Bayangan" sebelum menghilang. Wasiatnya: siapa pun yang naik kapal terakhir dengan emas paling banyak, dialah pemilik pulau. Masalahnya, di geng kamu ada yang sudah dibayar untuk mengkhianati kalian.**

**Dan kalau lagi capek berburu emas? Wasiat Gembok juga memberi tiap pendatang sepetak tanah. Tanam benih, mancing di sungai, rawat hewan, hias rumah, ngobrol sama warga. Emas bikin kaya, tapi ladang bikin betah.**

---

## 2. Lore inti: Tinta Bayangan (= FHE versi cerita)

Ini kunci supaya juri langsung "klik" kenapa game ini butuh FHE.

- **Old Gembok** (kepala kotak berbentuk gembok, kacamata bulat) menciptakan **Tinta Bayangan**: tinta ajaib yang tulisannya **bisa dihitung, dibandingkan, dan dipindahkan, tapi tidak bisa dibaca** kecuali oleh orang yang namanya tertulis di segel.
- Semua hal penting di pulau ditulis pakai tinta ini: peta urat emas, isi tas pelana, hadiah buronan, surat suara, sampai peran tiap orang di geng.
- **Mesin Gembok** (mesin hitung kuningan raksasa di bawah Kota Debu) bisa "menghitung di atas tinta" tanpa pernah membacanya. Di dunia nyata, Mesin Gembok = smart contract fhEVM.
- Gembok sendiri tidak bisa curang: dia sengaja membuat mesinnya supaya dia pun tidak bisa membaca. *("Aku tidak percaya siapa pun. Termasuk diriku sendiri.")*

| Di cerita | Di teknologi |
|---|---|
| Tinta Bayangan | Ciphertext (`euint`, `ebool`) |
| Segel nama di tinta | `FHE.allow` (izin dekripsi) |
| Mesin Gembok | Smart contract fhEVM + coprocessor |
| "Membuka segel" saat kapal terakhir | Public decryption di akhir sesi |
| Kertas tinta yang dilihat orang lain | Data on-chain yang cuma ciphertext |

Kalimat pitch: *"Old Gembok menulis semuanya dengan tinta yang bisa dihitung tapi tidak bisa dibaca. Kami membangun tinta itu dengan FHE."*

---

## 3. Dunia: Pulau Bayangan

Pulau kecil di ujung peta, selalu tertutup kabut kecuali saat demam emas. Era fiksi "frontier" (rasa 1880-an), tanpa sejarah nyata.

| Zona | Cerita | Rahasia yang disimpan |
|---|---|---|
| **Lembah Wisma** 🌱 | Padang rumput dan sungai tempat wisma warisan Gembok: rumah kayu, kebun, kandang, tempat mancing. **Zona aman**, tidak ada duel atau rampok | Isi Benih Bayangan, lokasi ikan langka, brankas wisma |
| **Dermaga Kabut** | Tempat Kotak tiba, dan tempat kapal terakhir berangkat | Akhir sesi: semua segel dibuka di sini |
| **Kota Debu** | Kota kecil yang dibangun di atas Mesin Gembok. Saloon, kantor sheriff, bank, papan buronan | Hadiah buronan, lelang peta |
| **Tambang Tua** | Tambang pribadi Gembok, penuh lorong dan pintu berkunci | Lokasi **Urat Ibu** (urat emas utama) |
| **Ngarai Merah** | Markas geng bandit Taring Merah | Persembunyian Bos Arang |
| **Kamp Geng** | Api unggun geng di tepi hutan, tepat di luar batas aman Lembah Wisma | Peran tiap anggota, surat suara |
| **Rawa Kabut** (stretch) | Tempat Gembok terakhir terlihat | Petunjuk ending rahasia |

---

## 4. Dua ritme: Hidup Santai & Musim Emas

Pulau ini punya dua "mode" yang nyambung di cerita:

| | 🌱 Hidup Santai | 💰 Musim Emas |
|---|---|---|
| Kapan | Kapan saja, persisten | Event ±15 menit, mulai saat kabut naik dan lonceng kota berbunyi |
| Rasa | Cozy: bertani, mancing, rawat hewan, masak, hias rumah, ngobrol | Tegang: gali emas, duel, rampok, pengkhianat, voting |
| Main | Solo atau co-op, tidak ada pengkhianat | 4–8 pemain, kompetitif |
| Hubungan | Hasil panen & ikan bisa dijual jadi emas atau jadi bekal (makanan = stamina, umpan = alat) | Emas yang dibawa pulang bisa dipakai upgrade rumah & ladang |

**Kenapa di cerita ada dua ritme:** Gembok menulis di wasiatnya, *"Emas datang dan pergi bersama kabut. Tanah tetap tinggal."* Kabut di Pulau Bayangan hanya terangkat beberapa saat, dan cuma saat itu Tambang Tua terbuka. Di luar itu, para koboi kotak hidup tenang sebagai warga.

### Kegiatan santai (dan rahasianya)
Biar tetap "Confidential Gaming", hal santai juga punya sentuhan Tinta Bayangan, tapi ringan dan menyenangkan, bukan menegangkan:

| Kegiatan | Cerita | Sentuhan FHE |
|---|---|---|
| **Benih Bayangan** | Nenek Jagung menjual benih bersegel. Tidak ada yang tahu bakal tumbuh apa, sampai panen | Jenis & kelangkaan tanaman diacak terenkripsi (`FHE.randEuint8`), cuma terbuka saat panen. Tidak bisa diintip/di-reroll dari chain |
| **Mancing ikan langka** | Pak Kail bilang ikan emas legendaris pindah tempat tiap hari | Lokasi di sungai terenkripsi, petunjuk "airnya beriak / tenang" (versi santai dari panas/dingin) |
| **Festival Panen** | Tiap akhir minggu warga adu hasil kebun terbaik | Nilai kualitas tanaman tiap pemain terenkripsi, juri (contract) memilih pemenang tanpa membuka nilai yang kalah |
| **Hadiah untuk warga** | Tiap NPC punya hadiah favorit rahasia | Selera NPC disimpan terenkripsi, contract menjawab "suka / biasa / tidak suka" |
| **Brankas wisma** | Peti besi warisan Gembok di tiap rumah, satu-satunya tempat yang Serikat Bayangan pun tidak bisa sentuh | Saldo brankas terenkripsi dan tidak bisa dirampok. Emas di tas pelana tetap berisiko saat Musim Emas |
| **Pasar Sabtu** (stretch) | Barter antar pemain dengan harga tertutup | Penawaran terenkripsi, deal hanya jika harga cocok |

---

## 5. Tokoh & faksi

### Pemain: Geng Kotak
Kamu dan 3–7 teman, sekelompok koboi kotak yang datang naik kapal yang sama. Tiap orang membawa **tas pelana bersegel Tinta Bayangan** (cuma pemiliknya yang tahu isinya) dan mewarisi **satu wisma** (petak tanah + rumah kayu) di Lembah Wisma.
- **Kotak** = karakter utama/default. Pemain bisa ganti warna topi & syal.

### NPC di Kota Debu
| Tokoh | Peran | Fungsi gameplay |
|---|---|---|
| **Sheriff Paku** | Sheriff tegas tapi gampang disogok | Wasit duel, kasih misi buronan |
| **Mama Lentera** | Pemilik saloon, tahu semua gosip | Lelang peta tertutup, tempat tukar emas |
| **Pak Baut** | Juru tulis Mesin Gembok, murid Gembok | Tutorial: menjelaskan Tinta Bayangan |
| **Si Kerikil** | Anak penyemir sepatu yang selalu "dengar sesuatu" | Pemberi hint, comic relief |
| **Nenek Jagung** 🌽 | Petani tertua di pulau, teman lama Gembok, pemarah tapi baik | Toko benih, tutorial bertani, Festival Panen |
| **Pak Kail** 🎣 | Nelayan pendiam di sungai Lembah Wisma, ngomongnya cuma pakai peribahasa | Toko umpan, misi ikan langka |
| **Mbak Palu** 🔨 | Tukang kayu kota | Upgrade & hias rumah |

### Antagonis
| Faksi | Siapa | Mau apa |
|---|---|---|
| **Geng Taring Merah** | Bandit NPC dipimpin **Bos Arang** (kepala kotak hangus, satu mata) | Mencuri emas siapa saja. Musuh "terbuka" |
| **Serikat Bayangan** | Kelompok misterius bertopeng, tidak pernah muncul langsung | Ingin akta pulau. Tiap musim mereka **membayar satu anggota geng** jadi Pengkhianat. Musuh "tersembunyi" |

> Serikat Bayangan adalah justifikasi cerita untuk peran Pengkhianat: Pengkhianat bukan "orang jahat dari awal", tapi koboi biasa yang menerima amplop bersegel dari Serikat malam pertama.

---

## 6. Plot utama

Satu sesi multiplayer (±15 menit) = **satu "Musim Emas"**. Ceritanya dibagi jadi babak yang otomatis mengikuti siklus siang–malam.

### Prolog: Kapal Pagi (tutorial, ±2 menit, bisa di-skip)
- Kotak tiba di Dermaga Kabut. Pak Baut menyambut dan menyegel tas pelana dengan Tinta Bayangan.
- Pak Baut: *"Mulai sekarang cuma kamu yang bisa baca isi tasmu. Bahkan aku pun tidak."*
- Tiap pemain diam-diam menerima **amplop peran**. Hampir semua isinya "Anggota Geng". Satu isinya "Pengkhianat — Serikat Bayangan menunggumu."
- Pak Baut mengantar Kotak ke wismanya: rumah reyot, kebun penuh rumput liar, satu kantong Benih Bayangan dari Nenek Jagung. *"Tanam dulu. Emas bisa menunggu kabut."*
- 🔐 *FHE:* inisialisasi saldo terenkripsi, benih terenkripsi pertama.

### Hari-hari tenang (Hidup Santai, persisten)
- Bertani, mancing, kenalan dengan warga, perbaiki rumah. Sedikit demi sedikit pemain dengar cerita tentang Gembok dari Nenek Jagung dan Pak Kail.
- Lonceng kota dan kabut yang naik jadi tanda **Musim Emas** dimulai. Pemain berkumpul di Kamp Geng.
- Saat berkumpul, tiap pemain diam-diam menerima **amplop peran**. Hampir semua isinya "Anggota Geng". Satu isinya "Pengkhianat — Serikat Bayangan menunggumu."
- 🔐 *FHE:* `ebool isTraitor` diacak per Musim Emas, cuma bisa didekripsi masing-masing.

### Babak 1: Siang, Demam Emas
- Sheriff Paku membacakan wasiat Gembok di Kota Debu: *"Siapa yang naik kapal terakhir dengan emas terbanyak, dialah pemilik pulau."*
- Pemain berpencar: menggali di Tambang Tua, memburu poster buronan, atau berdagang di saloon.
- 🔐 *FHE:* petunjuk panas/dingin, hadiah "???", lelang tertutup.

### Babak 2: Siang Bolong, Tantangan
- Konflik antar pemain mulai: saling curiga, saling tantang **duel** di jalan utama dengan taruhan emas.
- Sheriff Paku jadi wasit. Pilihan duel ditulis Tinta Bayangan supaya *"tidak ada yang bisa ngintip tangan lawan"*.
- 🔐 *FHE:* duel terenkripsi (Tembak / Menghindar / Isi Peluru).

### Babak 3: Senja, Bayangan Bergerak
- Geng Taring Merah menyerbu kota (event bersama). Di tengah kekacauan, **Pengkhianat** beraksi: mencuri dari tas pelana teman atau membocorkan lokasi ke Bos Arang.
- Semua pemain menekan tombol aksi yang sama ("Jaga kamp", "Periksa kuda"), jadi tidak ada yang tahu siapa yang benar-benar mencuri.
- 🔐 *FHE:* aksi bercabang `FHE.select(isTraitor, curi, jaga)`.

### Babak 4: Malam, Api Unggun
- Geng berkumpul. Si Kerikil datang membawa gosip ("Ada yang tasnya tiba-tiba lebih berat..."). Diskusi lewat chat.
- **Voting tertutup**: siapa yang diusir dari geng? Hasil dihitung Mesin Gembok, siapa memilih siapa tetap rahasia.
- Kalau yang diusir ternyata Pengkhianat → dia kehilangan separuh emas curian. Kalau salah → geng kehilangan satu anggota jujur.
- 🔐 *FHE:* voting terenkripsi, cuma total yang dibuka.

### Finale: Kapal Terakhir
- Kabut naik, peluit kapal berbunyi. Semua lari ke Dermaga Kabut (bisa dirampok di jalan!).
- Di dermaga, Pak Baut membuka semua segel bersamaan: isi tas tiap orang, siapa Pengkhianat, dan di mana Urat Ibu sebenarnya.
- 🔐 *FHE:* public decryption semua hasil sekaligus = momen "WOW" untuk demo.
- Setelah kapal pergi, kabut turun lagi. Semua kembali ke ladang masing-masing, ada yang pulang kaya, ada yang pulang cuma bawa cerita. Emas hasil musim bisa dipakai upgrade rumah.

### Ending
| Hasil | Ending |
|---|---|
| Pengkhianat tertangkap + pemain jujur terkaya | **"Akta Pulau"**: pemain itu dapat gelar Pemilik Pulau, foto geng di dermaga |
| Pengkhianat lolos dan emasnya terbanyak | **"Bayangan Menang"**: kapal berlayar, Pengkhianat melepas topi, ternyata pakai topeng Serikat |
| Ada yang menemukan Urat Ibu sebelum kapal | Bonus besar + cutscene pendek Tambang Tua menyala emas |
| (Stretch) Petunjuk Rawa Kabut lengkap | **Ending rahasia**: Gembok ternyata masih hidup, dan "pemilik pulau" sebenarnya adalah siapa yang tidak pernah berbohong saat voting |

---

## 7. Daftar misi

| # | Misi | Pemberi | Zona | Mekanik FHE | Prioritas |
|---|---|---|---|---|---|
| 1 | **Segel Pertama** — tas pelana disegel, cek isi sendiri | Pak Baut | Dermaga | Dekripsi saldo sendiri | MVP |
| 2 | **Panas atau Dingin** — cari Urat Ibu dengan menggali | Wasiat Gembok | Tambang Tua | Jarak terenkripsi + hint | MVP |
| 3 | **Siang Bolong** — menang satu duel | Sheriff Paku | Kota Debu | Duel terenkripsi | MVP |
| 4 | **Perampok Jalanan** — rampok pemain lain | (bebas) | Mana saja | `FHE.ge` + `FHE.select` | MVP |
| 5 | **Hadiah ???** — tangkap anak buah Bos Arang | Papan buronan | Ngarai Merah | Jejak + hadiah terenkripsi | Stretch |
| 6 | **Lelang Tengah Malam** — menangkan peta tambang | Mama Lentera | Saloon | Lelang tertutup | Stretch |
| 7 | **Amplop Serikat** — (khusus Pengkhianat) curi 3x tanpa ketahuan | Serikat Bayangan | Kamp Geng | Aksi bercabang terenkripsi | Stretch |
| 8 | **Suara di Api Unggun** — usir orang yang tepat | Geng | Kamp Geng | Voting terenkripsi | Stretch |
| 9 | **Jejak Gembok** — kumpulkan 3 catatan tua | Si Kerikil | Rawa Kabut | Petunjuk terenkripsi per pemain | Bonus |
| 10 | **Benih Pertama** 🌱 — tanam, siram, panen Benih Bayangan | Nenek Jagung | Lembah Wisma | Hasil acak terenkripsi, dibuka saat panen | MVP-santai |
| 11 | **Ikan Emas Pak Kail** 🎣 — tangkap ikan legendaris | Pak Kail | Sungai Lembah Wisma | Lokasi terenkripsi + hint riak/tenang | Stretch |
| 12 | **Labu Juara** 🎃 — menang Festival Panen | Nenek Jagung | Kota Debu | Penjurian tertutup | Stretch |
| 13 | **Rumah Idaman** 🏠 — upgrade rumah pakai emas Musim Emas | Mbak Palu | Lembah Wisma | Bayar dari saldo terenkripsi | Stretch |
| 14 | **Hadiah yang Pas** 🎁 — temukan hadiah favorit 3 warga | Warga kota | Mana saja | Selera NPC terenkripsi | Bonus |

---

## 8. Dialog contoh (buat nada & demo)

- **Pak Baut:** "Tinta ini bisa dihitung mesin, tapi tidak bisa dibaca mata. Bahkan mataku."
- **Sheriff Paku:** "Di kota ini, kalian boleh tembak-tembakan. Yang tidak boleh: ngintip."
- **Mama Lentera:** "Tawar setinggi yang kau mau, sayang. Yang kalah tidak akan pernah tahu angkanya."
- **Bos Arang:** "Aku tidak tahu isi tasmu... jadi akan kuambil semuanya, untuk jaga-jaga!" *(lalu gagal karena `FHE.select` mengembalikan 0)*
- **Si Kerikil:** "Aku dengar tas seseorang bunyi *gemerincing* lebih keras dari tadi pagi..."
- **Nenek Jagung:** "Benih ini juga pakai tinta Gembok. Mau tahu isinya? Sabar. Siram tiap hari."
- **Pak Kail:** "Ikan yang paling besar tidak pernah bilang di mana dia tinggal."
- **Surat Serikat (untuk Pengkhianat):** "Kau tidak sendirian. Tapi mereka tidak boleh tahu itu."

---

## 9. Narasi pembuka demo (±20 detik, untuk video juri)

> *"Pulau Bayangan. Emasnya dikunci oleh Old Gembok dengan tinta yang bisa dihitung, tapi tidak bisa dibaca. Isi tasmu, benih di ladangmu, lokasi emas, bahkan siapa pengkhianat di gengmu, semua tersimpan di blockchain, dan tidak ada satu orang pun yang bisa membacanya. Bahkan kami, pembuat game ini. Selamat datang di Shadow Isle."*

Penutup: *"Di Wild West, kamu tidak pernah tahu siapa yang bisa dipercaya. Di Shadow Isle, blockchain pun tidak tahu."*

---

## 10. Pertanyaan terbuka ❓

1. **Nada cerita:** santai-lucu (seperti draft ini) atau lebih serius/gelap?
2. **Old Gembok** cocok jadi tokoh legenda, atau mau diganti konsep lain (misalnya kepala suku, bank misterius)?
3. **Ending rahasia "Gembok masih hidup"** mau dipertahankan atau terlalu banyak untuk hackathon?
4. **Bahasa di dalam game:** Indonesia, Inggris, atau dua-duanya? (Juri internasional, usulanku nama tokoh tetap seperti ini tapi teks UI bahasa Inggris.)
5. **Ada mode cerita solo** (prolog lebih panjang vs NPC) atau cukup multiplayer per sesi?
6. **Porsi santai di MVP:** usulanku cukup kebun 3x3 + Benih Bayangan (tanam → siram → panen terenkripsi) dan rumah sederhana. Mancing, festival, dan hias rumah jadi stretch, karena waktu hackathon terbatas dan juri menilai FHE-nya dulu.
7. **Waktu di ladang:** tanaman tumbuh real-time (seperti game HP santai) atau mengikuti hari dalam game?
