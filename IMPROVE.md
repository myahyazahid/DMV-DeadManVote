# DMV — Dead Men Vote | Roadmap IMPROVE01–IMPROVE30

**13 Desember 2026 · Rencana pengembangan · 30 tahap dalam 7 bagian**

Tujuannya membuat pemain akrab dengan warga Shadow Isle, merasakan dampak penyelidikan William, dan punya alasan untuk kembali setelah pemilu. Pertahankan gaya kartun bulat, cerita utama, serta aturan kerahasiaan FHE.

Seri `IMPROVE` berdiri sendiri. Nomor dan status tahap `THP` tetap mengikuti `URUTAN-PENGERJAAN.md`. Semua kotak di sini menandai pekerjaan yang diusulkan. Beberapa fitur sudah punya bentuk awal di game, seperti Ballot yang mengikuti William sebentar, kegiatan memancing, dan dua versi akhir cerita. Checklist ini mencatat pengembangannya.

## Catatan pelaksanaan

### Batch 1 · 13 Desember 2026 · Implementasi selesai

Keempat tahap mencakup 32 butir. Tanda centang berarti fitur sudah tersedia dalam kode. Cakupan uji dicatat terpisah di bawah.

- **IMPROVE01** — Palet tiap lokasi, bayangan lembut, dan berkas cahaya di antara pohon Willow Valley. Bayangan kontak di bawah properti menyimulasikan ambient occlusion secara ringan. Buka peta dengan M dan pilih *Lightweight lighting* untuk membatasi resolusi, menurunkan ukuran peta bayangan, dan mengurangi efek.
- **IMPROVE02** — Waktu mengikuti kasus. Pagi saat tiba dan menjelang pemilu, siang saat menggali, sore saat duel dan sebelum malam pertama, malam selama tiga giliran investigasi, lalu senja setelah pemilu. Cutscene tetap menggunakan pencahayaan adegannya sendiri.
- **IMPROVE03** — Rumput, tajuk, lentera, bendera, dan jemuran bergerak. Asap dan debu melengkapi tumbleweed yang sudah ada di Dusty Hollow. Willow Valley mendapat daun, kupu-kupu, dan kunang-kunang. Kilau air di kolam dan dermaga memakai animasi sederhana.
- **IMPROVE09** — Saat diam, William membetulkan topi, menyapu debu, dan menguap. Ia menoleh saat lonceng atau ledakan berbunyi, memeriksa kertas, dan bereaksi terhadap hasil galian. Gunakan E di bangku alun-alun atau api unggun untuk melihat pose duduk atau berjongkok.

**Pengujian.** TypeScript dan build produksi lulus. Chrome lokal dalam mode demo menampilkan keempat lokasi, senja dan tiga malam, interaksi bangku dan api unggun, serta penyimpanan pilihan pencahayaan ringan. Pengujian mengatur bab dan posisi secara langsung. Belum ada uji kasus penuh di Sepolia, pengukuran FPS Intel UHD, atau pemeriksaan visual setiap gerakan. Build memberi peringatan ukuran bundel, impor dinamis, dan kompatibilitas worker.

**Lokasi kode.** Lihat `shadow-isle/app/src/world/` terutama `Daylight.tsx`, `Atmosphere.tsx`, `toon/breeze.ts`, `Character.tsx`, `Player.tsx`, dan `toon/rig.ts`. Tahap berikutnya adalah IMPROVE05 dalam Batch 2.

### Batch 2 · 13 Desember 2026 · Implementasi selesai

- **IMPROVE05** — Jadwal mengikuti bab. Penny, Pete, dan Barley berjalan ke tempat kerja. Penny dan Pete bertemu di teras saloon saat senja. Button dan Pip bermain di lapangan. Warga beristirahat saat malam dan tetap bisa disapa. Tokoh misi tetap di posnya. Warga membawa perlengkapan kerja, termasuk buku kas Pete.
- **IMPROVE06** — Sapaan menyesuaikan jumlah pertemuan, waktu, angin, dan pencapaian. Ingatan warga menyimpan jumlah kunjungan per kasus di browser. Percakapan tidak menyimpan pilihan pemilih. Warga yang sedang beristirahat merespons ketika disapa.
- **IMPROVE07** — Perhatikan bisik-bisik warga setelah penemuan bukti, tanggapan Rusty, pengintai malam di saloon, antrean di Town Hall, dekorasi, serta perubahan papan kampanye dan perilaku warga sesuai pemenang.
- **IMPROVE10** — Elus Ballot dengan E di Dusty Hollow. Status pendamping tersimpan di browser. Tekan F di dekatnya sambil menghadap lahan terbuka untuk bermain lempar tongkat. Ballot mengendus surat suara hangus, menggonggong di dekat Fatwell, bereaksi terhadap embusan angin, beristirahat, dan ikut dalam kedua akhir cerita. Hujan, badai pasir, dan cuaca lain tetap dalam IMPROVE04.

**Pengujian.** Build produksi dan TypeScript lulus. Di Chrome lokal, pengujian demo memeriksa rute ke saloon, interaksi malam dengan Button, variasi sapaan, mengambil dan mengembalikan tongkat, Ballot saat berganti lokasi, antrean dan suasana kedua hasil pemilu. Kamera dua adegan dermaga disesuaikan agar wajah Ballot terlihat di atas dialog. Pengujian berpindah langsung ke kondisi dan adegan yang dituju. Perjalanan penuh lewat kendaraan, seluruh kombinasi percakapan, dan performa perangkat rendah belum diuji di batch ini.

**Lokasi kode.** Lihat `world/routine.ts`, `world/conversation.ts`, `world/Square.tsx`, `world/BallotDog.tsx`, serta `cutscene/Stage.tsx` dan `cutscene/scripts.ts` di bawah `shadow-isle/app/src/`. Berikutnya Batch 3 dimulai dari IMPROVE11.

### Batch 3 · 13 Desember 2026 · Implementasi selesai

- **IMPROVE11** — William bisa menanyakan kehidupan Granny, masa lalu Ada, utang keluarga Rusty, serta alasan Ruby, Pebble, dan Tibbs menjaga rahasia. Pilih makan bersama Granny untuk berbagi roti jagung di kebunnya. Ballot ikut setelah berteman. Setelah pemilu, ada pilihan berpamitan.
- **IMPROVE12** — Pilih jawaban dengan klik atau angka 1–3 di akhir dialog. E tetap menutup percakapan. Kamera berfokus pada lawan bicara. Gerak wajah, tangan, dan rekaman reaksi melengkapi dialog tanpa mengubah penilaian alibi.
- **IMPROVE18** — Bangku dan api unggun dari Batch 1 dilengkapi gerakan tangan, animasi piano dan hewan, respons penghuni, burung bereaksi terhadap lonceng, serta ember di sisi utara sumur.
- **IMPROVE23** — Sumber suara lokal memakai Web Audio dan mengikuti jarak serta arah. Langkah mengikuti permukaan, api berderak, piano dan suara warga terdengar di sekitar saloon. Suara alam mengikuti habitat, angin, dan bab.

**Uji lokal.** Build lulus. Chrome mode demo dengan posisi uji langsung mencakup pilihan Granny, meja makan, mengambil air, piano dan dialog Rusty. Kamera awal terhalang topi William dan sudah diperbaiki. Keseimbangan suara belum dinilai lewat uji dengar. Pilihan cerita tidak menambah transaksi. Berikutnya Batch 4 mulai IMPROVE13.

### Batch 4 · 13 Desember 2026 · Implementasi selesai

- **IMPROVE13** — N membuka jurnal per kasus, profil dan alibi, progres bab, lokasi dan surat suara.
- **IMPROVE14** — V mengangkat kaca pembesar dan menyorot jejak. Barang bukti surat suara bisa diputar.
- **IMPROVE15** — Board menghubungkan temuan ke potret, menandai kontradiksi dan menyimpan dugaan lokal tanpa membaca data tersembunyi.
- **IMPROVE16** — Cocokkan makam Ezra dan surat di Registry, periksa jejak gerobak dan abu, atau ikuti tersangka dengan T saat malam untuk membuka pertanyaan.
- **IMPROVE17** — Petunjuk jarak galian, partikel penemuan, tempo duel dan bunyi pengejaran, negosiasi Jack, kertas anonim dan hitungan hasil publik dengan reaksi penjaga.

**Uji lokal.** Build lulus. Chrome demo dengan penempatan langsung memverifikasi jejak gerobak, pertanyaan tambahan, empat tab, benang, memo dan respons Jack. Belum uji satu kasus lengkap atau transaksi langsung. Berikutnya Batch 5.

### Batch 5 · 13 Desember 2026 · Implementasi selesai

- **IMPROVE25** — Kamera mendekat saat menemukan bukti, getar ringan, gerakan perjalanan melengkung, partikel lokasi dan notifikasi pergantian bab dengan suara.
- **IMPROVE26** — HUD kertas western, kontrol ringkas saat menjelajah, peta rute ilustratif, progres misi dalam jurnal, status demo dibedakan dari transaksi. Judge’s Eye tetap tersedia.
- **IMPROVE27** — Spanduk, percakapan antrean, kunci penjaga, reaksi berdasarkan hasil, konfeti dan kembang api.
- **IMPROVE28** — Perayaan dermaga, hasil resmi mengatur kondisi kota dan perbaikan dermaga. Papan baru di belakang pagar masih dalam pembangunan. Makan dan pamitan tetap opsional. Sail away memutar perpisahan, Ballot mengejar kapal, kredit singkat lalu kembali ke dunia bebas.

**Uji lokal.** Build lulus. Chrome demo dengan fase langsung menampilkan antrean, keberangkatan dan kembalinya kontrol setelah kredit. Arah hadap William dan pesan pagar dikoreksi setelah tinjauan visual. Belum mengulang dua rute pemilu penuh. Berikutnya Batch 6.

### Batch 6 · 13 Desember 2026 · Implementasi selesai

- **IMPROVE04** — Pagi berkabut, cuaca cerah, awan, hujan, genangan serta debu di daerah kering. Efek suara dan gerak warga serta hewan mengikuti cuaca.
- **IMPROVE08** — Di jalan selatan Dusty Hollow, dekati tanda tanya lalu tekan G. Delapan kejadian siang diacak tanpa pengulangan dalam satu siklus, satu misteri saat malam.
- **IMPROVE19** — I di dekat pintu atau Granny membuka salah satu dari delapan interior 3D dengan kamera geser dan aktivitas. Format diorama, tanpa jalan bebas di dalam. E tetap untuk interaksi utama.
- **IMPROVE20** — H memanggil Clover, naik atau turun. Shift berlari dan B memberi makan saat berdiri dekat kuda. Rute gerobak dan kapal memakai transisi kamera perjalanan.
- **IMPROVE21** — Tunggu tarikan saat memancing lalu E lagi. Beri ikan pada Admiral, petik bunga, duduk menikmati senja, menginap, minum, makan, musik jalanan dan perapian. Penginapan mengubah cahaya sementara tanpa memajukan malam kasus. P untuk mode foto dan O menyimpan PNG.
- **IMPROVE22** — N → Collection memuat misi warga, kancing Barley, tiga lemparan Ballot, empat cerita tersembunyi, kejutan dan dua topi tambahan. Progres rekreasi lokal lintas kasus.
- **IMPROVE24** — Musik lokasi, penemuan, malam, pemilu, Granny, Ballot dan dua akhir cerita dengan transisi volume.

**Uji lokal.** Build lulus. Chrome demo mencakup saloon dan minuman, panggil, beri makan dan naik kuda dengan hujan uji, mode foto dan tab Collection. Tinggi tokoh di balik meja dan label kejadian disesuaikan setelah inspeksi. Belum memeriksa setiap variasi atau mendengarkan seluruh musik. Berikutnya Batch 7.

### Batch 7 · 13 Desember 2026 · Optimasi dan uji lokal selesai, Sepolia tertunda

- **IMPROVE29** — Pilihan Low, Medium dan High, resolusi adaptif, bayangan lebih ringan, penggabungan mesh interior dan NPC jauh, pembaruan hewan jauh lebih jarang, jumlah serta umur partikel mengikuti preset.
- **IMPROVE30** — Alur demo dan catatan per kasus dapat dipulihkan dalam tab yang sama dengan sessionStorage. Tambahan uji regresi dari direktori shadow-isle/app memakai `node scripts/check-demo.mjs`. Build produksi dan kedua cabang uji regresi lulus. Vite masih memperingatkan ukuran bundle dan impor dinamis world/store.

**Pengukuran lokal.** Chrome headless pada Intel UHD Graphics via ANGLE D3D11, viewport 940 × 660, Vite dev. Sampel requestAnimationFrame sekitar empat detik per kondisi, posisi uji langsung, resolusi adaptif. Angka ini bukan jaminan FPS selama permainan. Pengukuran dilakukan sebelum perubahan menu terpisah.

| Preset | Jalan · FPS | Kerumunan · FPS | Lebar render jalan / kerumunan |
| --- | ---: | ---: | --- |
| High | 55,1 | 52,1 | 789 / 789 px |
| Medium | 48,2 | 49,2 | 908 / 789 px |
| Low | 95,8 | 110,4 | 771 / 771 px |

Adegan lima penjaga Low mencapai 144 FPS. Heap JavaScript dari sampel tersebut sekitar 137–168 MiB, tidak mencakup seluruh memori GPU. Waktu dari navigasi sampai pemeriksaan canvas sesudah menekan Play 21,5 detik pada pengujian performa. Pengujian berikutnya dengan New game mencatat 9,3 detik dalam kondisi muat berbeda.

**Cakupan QA lokal.** Dua kasus Chrome demo dari pembukaan sampai Case File memakai pemanggilan aksi game, percepatan pergantian shot dan posisi langsung. Pengacakan pemilu dikendalikan saat uji, hasil 21–0 memutar endingMaize dan 0–21 memutar endingFatwell. Reload setelah menggali memulihkan jumlah galian, petak dan memo. Uji terpisah memeriksa label, koordinat dan isi dialog tiap fase, serta memicu 168 interaksi terdaftar pada fase awal di empat lokasi. Delapan interior, empat riwayat tersembunyi, hadiah bunga, tangkapan ikan, unduhan PNG, puzzle Ezra dan pertanyaan setelah mengikuti Rusty diuji. Koreksi teks saksi, pintu dan sambungan audio setelah pergantian AudioContext. Semua 31 MP3 terdekode dan memiliki sinyal. Pengujian otomatis tidak mencakup setiap kombinasi pilihan, jalan kaki penuh atau penilaian keseimbangan suara dengan telinga.

**Masih terbuka.** Uji FHE Sepolia belum dijalankan. Entri sepolia di src/contracts/addresses.json kosong dan tidak ditemukan konfigurasi alamat pengganti. Tes Hardhat lokal dengan kompilasi ulang lulus 30 dari 30 setelah percobaan tanpa kompilasi gagal. Hasil lokal ini tidak membuktikan integrasi Sepolia. Checklist jaringan tetap terbuka.

## Prioritas hackathon

Jika waktunya terbatas, ambil versi ringan dari delapan tahap berikut sesuai urutan. Menyelesaikan versi ringan masih menyisakan pekerjaan di checklist lengkap.

| Urutan | Tahap | Fokus versi ringan |
|---|---|---|
| 1 | IMPROVE01 | Cahaya sore dan bayangan lembut di Dusty Hollow |
| 2 | IMPROVE02 | Suasana malam saat tiga giliran investigasi di Willow Valley |
| 3 | IMPROVE03 | Debu jalanan, asap cerobong, dan kunang-kunang |
| 4 | IMPROVE07 | Reaksi warga setelah menemukan bukti dan setelah duel |
| 5 | IMPROVE10 | Ballot menemani William saat berpindah lokasi |
| 6 | IMPROVE11 | Percakapan Granny tentang mendiang suaminya |
| 7 | IMPROVE27 | Antrean pemilih dan reaksi warga saat hasil diumumkan |
| 8 | IMPROVE28 | Dialog penutup dan suasana kota sesuai pemenang |

## Urutan pengerjaan yang disarankan

Nomor tahap adalah identitas tetap. Urutan batch mengelompokkan pekerjaan berdasarkan pengalaman yang ingin dibangun.

| Batch | Tahap IMPROVE | Fokus |
|---|---|---|
| 1 | 01, 02, 03, 09 | Suasana hangat dan gerak William |
| 2 | 05, 06, 07, 10 | Kehidupan warga dan Ballot sebagai pendamping |
| 3 | 11, 12, 18, 23 | Kedekatan pemain dengan karakter dan lingkungan |
| 4 | 13, 14, 15, 16, 17 | Penyelidikan dan misi utama |
| 5 | 25, 26, 27, 28 | Kamera, antarmuka, pemilu, dan akhir cerita |
| 6 | 04, 08, 19, 20, 21, 22, 24 | Cuaca, kegiatan tambahan, perjalanan, dan musik |
| 7 | 29, 30 | Optimasi dan pengujian menyeluruh |

## A. Visual dan atmosfer

### IMPROVE01 — Cinematic Lighting

- [x] Sesuaikan pencahayaan Dusty Hollow, Old Ruby Mine, Willow Valley, dan Foggy Pier dengan karakter tiap lokasi.
- [x] Hadirkan cahaya keemasan menjelang matahari terbenam.
- [x] Lembutkan tepi bayangan agar tampak alami.
- [x] Tambahkan ambient occlusion ringan pada pertemuan objek dan permukaan.
- [x] Atur palet warna dan kontras tiap lokasi.
- [x] Tampilkan berkas cahaya matahari di sela pepohonan.
- [x] Sediakan pengaturan pencahayaan ringan untuk laptop berspesifikasi rendah.

### IMPROVE02 — Day & Night System

- [x] Buat suasana pagi, siang, sore, dan malam.
- [x] Ubah warna langit secara bertahap.
- [x] Tampilkan matahari, bulan, dan bintang sesuai waktu.
- [x] Nyalakan lampu jalan secara otomatis saat gelap.
- [x] Beri cahaya hangat pada jendela rumah berpenghuni.
- [x] Selaraskan waktu dengan bab cerita.
- [x] Hadirkan suasana malam saat pemain menyelidiki ketiga malam di Willow Valley.

### IMPROVE03 — Living Environment

- [x] Gerakkan rumput dan pepohonan mengikuti angin.
- [x] Tambahkan daun yang berguguran.
- [x] Terbangkan debu di jalanan Dusty Hollow.
- [x] Tambahkan asap dari cerobong rumah.
- [x] Gerakkan jemuran dan bendera mengikuti arah angin.
- [x] Hadirkan kupu-kupu pada siang hari dan kunang-kunang saat gelap.
- [x] Biarkan tumbleweed sesekali melintasi jalan.
- [x] Buat lentera bergoyang.
- [x] Perhalus gerakan air dan pantulan cahaya di permukaannya.

### IMPROVE04 — Dynamic Weather

- [x] Variasikan cuaca cerah dan berawan.
- [x] Tambahkan hujan ringan.
- [x] Hadirkan kabut pagi.
- [x] Tambahkan badai pasir ringan.
- [x] Tampilkan genangan air setelah hujan.
- [x] Buat warga dan hewan bereaksi terhadap perubahan cuaca.
- [x] Sesuaikan efek suara dengan cuaca.

## B. Kehidupan di Shadow Isle

### IMPROVE05 — NPC Daily Life

- [x] Susun jadwal harian warga.
- [x] Buat warga berangkat ke tempat kerja.
- [x] Ajak warga berkumpul di saloon setelah bekerja.
- [x] Tampilkan percakapan antarwarga.
- [x] Buat anak-anak bermain bersama.
- [x] Beri warga waktu beristirahat pada malam hari.
- [x] Lengkapi warga dengan barang bawaan sesuai pekerjaannya.
- [x] Sisipkan kegiatan acak di sela rutinitas kota.

### IMPROVE06 — NPC Personality & Memory

- [x] Bedakan kepribadian dan cara bicara tiap karakter.
- [x] Variasikan sapaan saat bertemu William.
- [x] Buat warga mengingat interaksi sebelumnya.
- [x] Buat warga mengenali pencapaian William.
- [x] Sesuaikan dialog dengan waktu dan cuaca.
- [x] Selaraskan ekspresi wajah dengan emosi.
- [x] Tambahkan reaksi ketika pemain mengganggu aktivitas warga.
- [x] Siapkan dialog khusus setelah kasus selesai.

### IMPROVE07 — Reactive World

- [x] Ubah kondisi kota mengikuti perkembangan cerita.
- [x] Tampilkan poster propaganda Fatwell di awal kasus.
- [x] Buat warga membicarakan bukti yang telah ditemukan dan boleh diketahui publik.
- [x] Hadirkan kerumunan saat peristiwa penting terjadi.
- [x] Sesuaikan sikap Sheriff Rusty dengan hasil duel.
- [x] Bangun suasana mencurigakan selama investigasi malam.
- [x] Pasang dekorasi menjelang pemilu.
- [x] Bentuk antrean pemilih di Town Hall.
- [x] Bedakan kondisi kota setelah kemenangan Granny Maize atau Fatwell.

### IMPROVE08 — Random World Events

- [x] Biarkan ayam sesekali lepas dari kandang.
- [x] Hadirkan gerobak yang rusak di tengah jalan.
- [x] Datangkan pedagang keliling.
- [x] Hadirkan musisi jalanan.
- [x] Buat warga kehilangan barang.
- [x] Tampilkan pertengkaran kecil antarwarga.
- [x] Buat anak-anak mengejar anjing.
- [x] Beri warga kesempatan meminta bantuan sederhana.
- [x] Sisipkan kejadian misterius pada malam hari.

## C. Karakter dan kedekatan emosional

### IMPROVE09 — William Character Polish

- [x] Variasikan gerakan William saat diam.
- [x] Buat William sesekali membetulkan topinya.
- [x] Tambahkan gerakan menguap setelah lama diam.
- [x] Buat William membersihkan debu dari pakaian.
- [x] Arahkan kepala William ke sumber suara.
- [x] Tambahkan ekspresi senang, curiga, sedih, dan terkejut.
- [x] Tambahkan animasi duduk dan berjongkok.
- [x] Buat gerakan khusus saat memeriksa barang bukti.
- [x] Perhalus transisi antargerakan.

### IMPROVE10 — Ballot Companion

- [x] Kembangkan Ballot dari anjing yang mengikuti sebentar menjadi pendamping William.
- [x] Biarkan Ballot ikut berpindah lokasi.
- [x] Buat Ballot mengendus barang bukti.
- [x] Beri isyarat ketika benda koleksi berada di dekat pemain.
- [x] Buat Ballot menggonggong saat bertemu karakter tertentu.
- [x] Animasikan William saat mengelus Ballot.
- [x] Tambahkan permainan lempar tongkat.
- [x] Biarkan Ballot tidur di samping William.
- [x] Beri Ballot reaksi terhadap perubahan cuaca.
- [x] Libatkan Ballot dalam akhir cerita.

### IMPROVE11 — Emotional Storytelling

- [x] Perdalam kisah hidup Granny Maize di luar kampanye.
- [x] Ceritakan perasaan Granny saat nama mendiang suaminya kembali muncul sebagai pemilih.
- [x] Ungkap masa lalu Dr. Ada Quill.
- [x] Jelaskan alasan Sheriff Rusty bekerja untuk Fatwell.
- [x] Beri setiap tersangka motivasi pribadi.
- [x] Sisipkan percakapan personal di luar misi.
- [x] Jadikan undangan makan Granny sebagai adegan bersama William.
- [x] Bangun persahabatan William dan Ballot lewat kejadian kecil.
- [x] Siapkan dialog perpisahan setelah kasus ditutup.

### IMPROVE12 — Dialogue & Expression

- [x] Gerakkan mulut karakter selama berbicara.
- [x] Gunakan mata dan alis untuk memperjelas ekspresi.
- [x] Tambahkan gerak tangan saat berbicara.
- [x] Atur sudut kamera percakapan agar ekspresi lawan bicara terlihat.
- [x] Variasikan reaksi suara tiap karakter.
- [x] Beri pemain pilihan respons.
- [x] Tambahkan humor sesuai kepribadian tokoh.
- [x] Sisipkan percakapan spontan saat pemain lewat.
- [x] Sederhanakan dialog teknis di tengah cerita dan tempatkan detail FHE di Judge's Eye.

## D. Gameplay detektif

### IMPROVE13 — Detective Notebook

- [x] Buat buku catatan pribadi William.
- [x] Sediakan profil seluruh tersangka.
- [x] Tambahkan foto dan ilustrasi karakter.
- [x] Catat barang bukti yang telah ditemukan.
- [x] Simpan riwayat interogasi per malam.
- [x] Catat lokasi penting beserta temuannya.
- [x] Ringkas progres cerita per bab.
- [x] Simpan isi surat suara hangus yang dikumpulkan agar bisa dibaca ulang.
- [x] Animasikan gerakan membuka buku dan membalik halaman.

### IMPROVE14 — Detective Mode

- [x] Sediakan mode khusus untuk menyelidiki lingkungan.
- [x] Tampilkan jejak kaki.
- [x] Tampilkan bekas roda gerobak.
- [x] Tampilkan sisa Shadow Ink.
- [x] Sorot objek yang patut diperiksa.
- [x] Animasikan penggunaan kaca pembesar.
- [x] Biarkan pemain memutar dan memeriksa barang bukti dalam 3D.

### IMPROVE15 — Evidence Board

- [x] Buat papan investigasi milik William.
- [x] Tempelkan foto tersangka dan barang bukti.
- [x] Biarkan pemain menghubungkan petunjuk dengan benang merah.
- [x] Sediakan cara membandingkan alibi.
- [x] Biarkan pemain menandai kontradiksi.
- [x] Sediakan penanda tersangka untuk dugaan pribadi pemain.
- [x] Beri ruang untuk menyusun kesimpulan sementara berdasarkan bukti.
- [x] Batasi isi papan pada informasi yang sudah boleh dilihat pemain agar antarmuka tidak membocorkan rahasia terenkripsi.

### IMPROVE16 — Investigation Gameplay

- [x] Buat teka-teki mencocokkan nama di batu nisan dengan daftar pemilih.
- [x] Hubungkan surat suara bertanda tangan Ezra Pike dengan tahun wafat di nisannya.
- [x] Ajak pemain melacak rute gerobak pembawa kotak suara.
- [x] Biarkan pemain menyelidiki lokasi pembakaran surat suara.
- [x] Beri kesempatan mengikuti tersangka pada malam hari.
- [x] Kumpulkan keterangan dari para saksi.
- [x] Buka pilihan interogasi berdasarkan bukti yang ditemukan.
- [x] Variasikan hasil penyelidikan sesuai petunjuk yang diperoleh.

### IMPROVE17 — Main Mission Enhancement

- [x] Perjelas hubungan antara hasil galian dan keputusan memilih petak berikutnya.
- [x] Tambahkan animasi khusus ketika pemain menemukan bukti.
- [x] Bangun ketegangan saat duel melalui tempo dan pembingkaian kamera.
- [x] Perkuat suasana tegang selama investigasi malam.
- [x] Beri pemain lebih banyak interaksi ketika menerima tawaran suap.
- [x] Hadirkan gerakan mencoblos dan memasukkan surat suara ke kotak dengan tetap menjaga kerahasiaan pilihan.
- [x] Animasikan proses penghitungan suara.
- [x] Tonjolkan reaksi emosional para tokoh saat hasil pemilu diumumkan.

## E. Eksplorasi dan kegiatan santai

### IMPROVE18 — Physical Interaction

- [x] Biarkan William duduk di kursi.
- [x] Animasikan tangan William saat menghangatkan diri di api unggun.
- [x] Tampilkan gerakan William memainkan piano.
- [x] Animasikan interaksi mengelus hewan.
- [x] Beri respons penghuni ketika William mengetuk pintu.
- [x] Buat burung beterbangan saat lonceng dibunyikan.
- [x] Tambahkan interaksi mengambil air dari sumur.
- [x] Buat warga sekitar bereaksi terhadap tindakan William.
- [x] Lengkapi interaksi yang hanya memunculkan teks dengan gerak, suara, atau perubahan di lingkungan.

### IMPROVE19 — Building Interiors

- [x] Buat interior saloon.
- [x] Buat interior kantor Sheriff.
- [x] Buat interior Town Hall.
- [x] Buat interior laboratorium Dr. Ada.
- [x] Buat interior rumah Granny.
- [x] Buat interior penginapan.
- [x] Buat interior toko.
- [x] Buat interior bank.
- [x] Perhalus transisi saat masuk dan keluar bangunan.

### IMPROVE20 — Horse Riding & Transportation

- [x] Biarkan pemain menjelajah sambil menunggang kuda.
- [x] Animasikan gerakan naik dan turun kuda.
- [x] Bedakan gerakan kuda saat berjalan dan berlari.
- [x] Beri pemain cara memanggil kuda.
- [x] Tambahkan interaksi memberi makan kuda.
- [x] Perhalus perjalanan dengan gerobak.
- [x] Perhalus perjalanan dengan kapal.
- [x] Tampilkan pemandangan khas sepanjang rute perjalanan.

### IMPROVE21 — Cozy Activities

- [x] Kembangkan aktivitas memancing menjadi minigame dengan tarikan pancing dan ikan yang melompat.
- [x] Perluas pilihan memberi makan hewan.
- [x] Biarkan pemain memetik bunga.
- [x] Sediakan tempat untuk menikmati matahari terbenam.
- [x] Biarkan pemain bermalam di penginapan.
- [x] Tambahkan aktivitas memesan minuman di saloon.
- [x] Biarkan William makan roti jagung bersama Granny.
- [x] Sediakan kesempatan mendengarkan musik jalanan.
- [x] Tambahkan waktu istirahat di api unggun.
- [x] Sediakan mode foto untuk mengabadikan pemandangan dan momen bersama warga.

### IMPROVE22 — Side Quests & Collectibles

- [x] Tambahkan misi membantu warga.
- [x] Buat misi mencari barang hilang.
- [x] Siapkan misi khusus Ballot.
- [x] Sembunyikan satu misi rahasia di setiap lokasi.
- [x] Tambahkan koleksi benda bersejarah.
- [x] Ungkap cerita tambahan melalui benda koleksi.
- [x] Berikan hadiah kosmetik.
- [x] Tambahkan variasi topi William.
- [x] Sisipkan kejutan tersembunyi atau easter egg.
- [x] Catat pencapaian pemain secara lokal.

## F. Audio, kamera, dan respons permainan

### IMPROVE23 — Immersive Audio

- [x] Tempatkan sumber suara sesuai posisi objek dalam ruang 3D.
- [x] Bedakan bunyi langkah menurut permukaan yang diinjak.
- [x] Perdengarkan percakapan warga dari kejauhan.
- [x] Perdengarkan piano dari dalam saloon.
- [x] Tambahkan suara angin menerpa bangunan.
- [x] Tambahkan derit kayu.
- [x] Sesuaikan volume bunyi api unggun dengan jarak pemain.
- [x] Sesuaikan suara hewan dengan habitatnya.
- [x] Bedakan suasana suara pagi dan malam.

### IMPROVE24 — Dynamic Soundtrack

- [x] Beri setiap lokasi musik khas.
- [x] Siapkan musik santai untuk eksplorasi.
- [x] Ubah musik saat pemain menemukan misteri.
- [x] Siapkan musik untuk investigasi malam.
- [x] Beri Granny tema musik yang mendukung adegan emosional.
- [x] Beri Ballot tema musik tersendiri.
- [x] Bangun antisipasi menjelang pemilu lewat musik.
- [x] Bedakan musik untuk kedua akhir cerita.
- [x] Perhalus peralihan antarbagian musik.

### IMPROVE25 — Game Feel & Camera

- [x] Perhalus pergerakan kamera saat mengikuti William.
- [x] Dekatkan kamera saat pemain menemukan bukti.
- [x] Gunakan getaran kamera ringan sesuai kejadian.
- [x] Tambahkan efek partikel untuk interaksi penting.
- [x] Animasikan pemberitahuan pencapaian.
- [x] Buat efek visual saat pemain menemukan lokasi baru.
- [x] Beri respons visual dan suara ketika misi selesai.
- [x] Susun transisi kamera antarlokasi yang lebih sinematik.

## G. Antarmuka, akhir cerita, dan pengujian

### IMPROVE26 — Immersive UI/UX

- [x] Sesuaikan tampilan HUD dengan gaya western.
- [x] Gunakan tekstur kertas tua pada panel.
- [x] Tampilkan daftar misi sebagai bagian dari buku detektif.
- [x] Buat peta bergaya ilustrasi tangan.
- [x] Seragamkan ikon interaksi.
- [x] Selaraskan animasi notifikasi dengan adegan.
- [x] Sederhanakan HUD secara otomatis saat pemain menjelajah.
- [x] Sesuaikan teks status transaksi dengan tindakan William dalam cerita.
- [x] Pertahankan akses ke detail teknis FHE melalui Judge's Eye.

### IMPROVE27 — Election Festival

- [x] Hiasi kota menjelang hari pemilu.
- [x] Pasang spanduk kedua kandidat.
- [x] Tampilkan kegiatan kampanye warga.
- [x] Hidupkan antrean pencoblosan dengan gerakan dan percakapan.
- [x] Kumpulkan warga di Town Hall untuk menunggu hasil.
- [x] Tampilkan lima penjaga membawa kunci masing-masing.
- [x] Bangun ketegangan beberapa saat sebelum pengumuman.
- [x] Sesuaikan reaksi warga dengan hasil penghitungan.
- [x] Tambahkan konfeti dan kembang api pada perayaan.

### IMPROVE28 — Emotional Ending & Postgame

- [x] Perluas adegan kemenangan Granny dengan perayaan warga.
- [x] Pertahankan nuansa satir saat Fatwell menang secara jujur.
- [x] Tunjukkan perubahan kota setelah pemilu sesuai hasil sebenarnya.
- [x] Tunjukkan perkembangan dermaga setelah pemilu.
- [x] Siapkan dialog penutup untuk seluruh karakter utama.
- [x] Beri pemain kesempatan makan bersama Granny setelah penghitungan.
- [x] Buat adegan perpisahan William dengan warga Shadow Isle.
- [x] Tampilkan Ballot mengejar kapal saat William berangkat.
- [x] Susun kredit penutup sinematik.
- [x] Sediakan kesempatan menjelajah bebas setelah cerita selesai.

### IMPROVE29 — Performance Optimization

- [x] Kurangi jumlah draw call untuk objek yang dapat digambar bersama.
- [x] Sesuaikan tingkat detail objek dengan jarak pandang.
- [x] Optimalkan pembaruan gerak NPC dan hewan.
- [x] Kurangi beban pencahayaan dan bayangan.
- [x] Optimalkan jumlah serta durasi efek partikel.
- [x] Sediakan pilihan kualitas Low, Medium, dan High.
- [x] Uji performa pada Intel UHD.
- [x] Ukur waktu muat dan penggunaan memori.

### IMPROVE30 — Final Quality Assurance

- [x] Mainkan satu kasus dari pembukaan hingga bab terakhir.
- [x] Uji kedua akhir cerita dan cocokkan dengan hasil pemilu.
- [x] Periksa seluruh interaksi utama dan sampingan.
- [x] Uji penyimpanan serta pemulihan progres setelah memuat ulang.
- [x] Uji alur lengkap dalam mode demo.
- [ ] Uji integrasi FHE di Sepolia secara terpisah dari mode demo.
- [x] Periksa konsistensi cerita, alibi, dialog, dan perubahan dunia.
- [x] Periksa gangguan visual dan audio.
- [x] Uji performa akhir saat eksplorasi, cutscene, dan kerumunan pemilu.
