# DMV — Dead Men Vote | Roadmap IMPROVE01–IMPROVE30

**13 Desember 2026 · Rencana pengembangan · 30 tahap dalam 7 bagian**

Tujuannya membuat pemain akrab dengan warga Shadow Isle, merasakan dampak penyelidikan Kotak, dan punya alasan untuk kembali setelah pemilu. Pertahankan gaya kartun bulat, cerita utama, serta aturan kerahasiaan FHE.

Seri `IMPROVE` berdiri sendiri. Nomor dan status tahap `THP` tetap mengikuti `URUTAN-PENGERJAAN.md`. Semua kotak di sini menandai pekerjaan yang diusulkan. Beberapa fitur sudah punya bentuk awal di game, seperti Ballot yang mengikuti Kotak sebentar, kegiatan memancing, dan dua versi akhir cerita. Checklist ini mencatat pengembangannya.

## Prioritas hackathon

Jika waktunya terbatas, ambil versi ringan dari delapan tahap berikut sesuai urutan. Menyelesaikan versi ringan masih menyisakan pekerjaan di checklist lengkap.

| Urutan | Tahap | Fokus versi ringan |
|---|---|---|
| 1 | IMPROVE01 | Cahaya sore dan bayangan lembut di Dusty Hollow |
| 2 | IMPROVE02 | Suasana malam saat tiga giliran investigasi di Willow Valley |
| 3 | IMPROVE03 | Debu jalanan, asap cerobong, dan kunang-kunang |
| 4 | IMPROVE07 | Reaksi warga setelah menemukan bukti dan setelah duel |
| 5 | IMPROVE10 | Ballot menemani Kotak saat berpindah lokasi |
| 6 | IMPROVE11 | Percakapan Granny tentang mendiang suaminya |
| 7 | IMPROVE27 | Antrean pemilih dan reaksi warga saat hasil diumumkan |
| 8 | IMPROVE28 | Dialog penutup dan suasana kota sesuai pemenang |

## Urutan pengerjaan yang disarankan

Nomor tahap adalah identitas tetap. Urutan batch mengelompokkan pekerjaan berdasarkan pengalaman yang ingin dibangun.

| Batch | Tahap IMPROVE | Fokus |
|---|---|---|
| 1 | 01, 02, 03, 09 | Suasana hangat dan gerak Kotak |
| 2 | 05, 06, 07, 10 | Kehidupan warga dan Ballot sebagai pendamping |
| 3 | 11, 12, 18, 23 | Kedekatan pemain dengan karakter dan lingkungan |
| 4 | 13, 14, 15, 16, 17 | Penyelidikan dan misi utama |
| 5 | 25, 26, 27, 28 | Kamera, antarmuka, pemilu, dan akhir cerita |
| 6 | 04, 08, 19, 20, 21, 22, 24 | Cuaca, kegiatan tambahan, perjalanan, dan musik |
| 7 | 29, 30 | Optimasi dan pengujian menyeluruh |

## A. Visual dan atmosfer

### IMPROVE01 — Cinematic Lighting

- [ ] Sesuaikan pencahayaan Dusty Hollow, Old Ruby Mine, Willow Valley, dan Foggy Pier dengan karakter tiap lokasi.
- [ ] Hadirkan cahaya keemasan menjelang matahari terbenam.
- [ ] Lembutkan tepi bayangan agar tampak alami.
- [ ] Tambahkan ambient occlusion ringan pada pertemuan objek dan permukaan.
- [ ] Atur palet warna dan kontras tiap lokasi.
- [ ] Tampilkan berkas cahaya matahari di sela pepohonan.
- [ ] Sediakan pengaturan pencahayaan ringan untuk laptop berspesifikasi rendah.

### IMPROVE02 — Day & Night System

- [ ] Buat suasana pagi, siang, sore, dan malam.
- [ ] Ubah warna langit secara bertahap.
- [ ] Tampilkan matahari, bulan, dan bintang sesuai waktu.
- [ ] Nyalakan lampu jalan secara otomatis saat gelap.
- [ ] Beri cahaya hangat pada jendela rumah berpenghuni.
- [ ] Selaraskan waktu dengan bab cerita.
- [ ] Hadirkan suasana malam saat pemain menyelidiki ketiga malam di Willow Valley.

### IMPROVE03 — Living Environment

- [ ] Gerakkan rumput dan pepohonan mengikuti angin.
- [ ] Tambahkan daun yang berguguran.
- [ ] Terbangkan debu di jalanan Dusty Hollow.
- [ ] Tambahkan asap dari cerobong rumah.
- [ ] Gerakkan jemuran dan bendera mengikuti arah angin.
- [ ] Hadirkan kupu-kupu pada siang hari dan kunang-kunang saat gelap.
- [ ] Biarkan tumbleweed sesekali melintasi jalan.
- [ ] Buat lentera bergoyang.
- [ ] Perhalus gerakan air dan pantulan cahaya di permukaannya.

### IMPROVE04 — Dynamic Weather

- [ ] Variasikan cuaca cerah dan berawan.
- [ ] Tambahkan hujan ringan.
- [ ] Hadirkan kabut pagi.
- [ ] Tambahkan badai pasir ringan.
- [ ] Tampilkan genangan air setelah hujan.
- [ ] Buat warga dan hewan bereaksi terhadap perubahan cuaca.
- [ ] Sesuaikan efek suara dengan cuaca.

## B. Kehidupan di Shadow Isle

### IMPROVE05 — NPC Daily Life

- [ ] Susun jadwal harian warga.
- [ ] Buat warga berangkat ke tempat kerja.
- [ ] Ajak warga berkumpul di saloon setelah bekerja.
- [ ] Tampilkan percakapan antarwarga.
- [ ] Buat anak-anak bermain bersama.
- [ ] Beri warga waktu beristirahat pada malam hari.
- [ ] Lengkapi warga dengan barang bawaan sesuai pekerjaannya.
- [ ] Sisipkan kegiatan acak di sela rutinitas kota.

### IMPROVE06 — NPC Personality & Memory

- [ ] Bedakan kepribadian dan cara bicara tiap karakter.
- [ ] Variasikan sapaan saat bertemu Kotak.
- [ ] Buat warga mengingat interaksi sebelumnya.
- [ ] Buat warga mengenali pencapaian Kotak.
- [ ] Sesuaikan dialog dengan waktu dan cuaca.
- [ ] Selaraskan ekspresi wajah dengan emosi.
- [ ] Tambahkan reaksi ketika pemain mengganggu aktivitas warga.
- [ ] Siapkan dialog khusus setelah kasus selesai.

### IMPROVE07 — Reactive World

- [ ] Ubah kondisi kota mengikuti perkembangan cerita.
- [ ] Tampilkan poster propaganda Fatwell di awal kasus.
- [ ] Buat warga membicarakan bukti yang telah ditemukan dan boleh diketahui publik.
- [ ] Hadirkan kerumunan saat peristiwa penting terjadi.
- [ ] Sesuaikan sikap Sheriff Rusty dengan hasil duel.
- [ ] Bangun suasana mencurigakan selama investigasi malam.
- [ ] Pasang dekorasi menjelang pemilu.
- [ ] Bentuk antrean pemilih di Town Hall.
- [ ] Bedakan kondisi kota setelah kemenangan Granny Maize atau Fatwell.

### IMPROVE08 — Random World Events

- [ ] Biarkan ayam sesekali lepas dari kandang.
- [ ] Hadirkan gerobak yang rusak di tengah jalan.
- [ ] Datangkan pedagang keliling.
- [ ] Hadirkan musisi jalanan.
- [ ] Buat warga kehilangan barang.
- [ ] Tampilkan pertengkaran kecil antarwarga.
- [ ] Buat anak-anak mengejar anjing.
- [ ] Beri warga kesempatan meminta bantuan sederhana.
- [ ] Sisipkan kejadian misterius pada malam hari.

## C. Karakter dan kedekatan emosional

### IMPROVE09 — Kotak Character Polish

- [ ] Variasikan gerakan Kotak saat diam.
- [ ] Buat Kotak sesekali membetulkan topinya.
- [ ] Tambahkan gerakan menguap setelah lama diam.
- [ ] Buat Kotak membersihkan debu dari pakaian.
- [ ] Arahkan kepala Kotak ke sumber suara.
- [ ] Tambahkan ekspresi senang, curiga, sedih, dan terkejut.
- [ ] Tambahkan animasi duduk dan berjongkok.
- [ ] Buat gerakan khusus saat memeriksa barang bukti.
- [ ] Perhalus transisi antargerakan.

### IMPROVE10 — Ballot Companion

- [ ] Kembangkan Ballot dari anjing yang mengikuti sebentar menjadi pendamping Kotak.
- [ ] Biarkan Ballot ikut berpindah lokasi.
- [ ] Buat Ballot mengendus barang bukti.
- [ ] Beri isyarat ketika benda koleksi berada di dekat pemain.
- [ ] Buat Ballot menggonggong saat bertemu karakter tertentu.
- [ ] Animasikan Kotak saat mengelus Ballot.
- [ ] Tambahkan permainan lempar tongkat.
- [ ] Biarkan Ballot tidur di samping Kotak.
- [ ] Beri Ballot reaksi terhadap perubahan cuaca.
- [ ] Libatkan Ballot dalam akhir cerita.

### IMPROVE11 — Emotional Storytelling

- [ ] Perdalam kisah hidup Granny Maize di luar kampanye.
- [ ] Ceritakan perasaan Granny saat nama mendiang suaminya kembali muncul sebagai pemilih.
- [ ] Ungkap masa lalu Dr. Ada Quill.
- [ ] Jelaskan alasan Sheriff Rusty bekerja untuk Fatwell.
- [ ] Beri setiap tersangka motivasi pribadi.
- [ ] Sisipkan percakapan personal di luar misi.
- [ ] Jadikan undangan makan Granny sebagai adegan bersama Kotak.
- [ ] Bangun persahabatan Kotak dan Ballot lewat kejadian kecil.
- [ ] Siapkan dialog perpisahan setelah kasus ditutup.

### IMPROVE12 — Dialogue & Expression

- [ ] Gerakkan mulut karakter selama berbicara.
- [ ] Gunakan mata dan alis untuk memperjelas ekspresi.
- [ ] Tambahkan gerak tangan saat berbicara.
- [ ] Atur sudut kamera percakapan agar ekspresi lawan bicara terlihat.
- [ ] Variasikan reaksi suara tiap karakter.
- [ ] Beri pemain pilihan respons.
- [ ] Tambahkan humor sesuai kepribadian tokoh.
- [ ] Sisipkan percakapan spontan saat pemain lewat.
- [ ] Sederhanakan dialog teknis di tengah cerita dan tempatkan detail FHE di Judge's Eye.

## D. Gameplay detektif

### IMPROVE13 — Detective Notebook

- [ ] Buat buku catatan pribadi Kotak.
- [ ] Sediakan profil seluruh tersangka.
- [ ] Tambahkan foto dan ilustrasi karakter.
- [ ] Catat barang bukti yang telah ditemukan.
- [ ] Simpan riwayat interogasi per malam.
- [ ] Catat lokasi penting beserta temuannya.
- [ ] Ringkas progres cerita per bab.
- [ ] Simpan isi surat suara hangus yang dikumpulkan agar bisa dibaca ulang.
- [ ] Animasikan gerakan membuka buku dan membalik halaman.

### IMPROVE14 — Detective Mode

- [ ] Sediakan mode khusus untuk menyelidiki lingkungan.
- [ ] Tampilkan jejak kaki.
- [ ] Tampilkan bekas roda gerobak.
- [ ] Tampilkan sisa Shadow Ink.
- [ ] Sorot objek yang patut diperiksa.
- [ ] Animasikan penggunaan kaca pembesar.
- [ ] Biarkan pemain memutar dan memeriksa barang bukti dalam 3D.

### IMPROVE15 — Evidence Board

- [ ] Buat papan investigasi milik Kotak.
- [ ] Tempelkan foto tersangka dan barang bukti.
- [ ] Biarkan pemain menghubungkan petunjuk dengan benang merah.
- [ ] Sediakan cara membandingkan alibi.
- [ ] Biarkan pemain menandai kontradiksi.
- [ ] Sediakan penanda tersangka untuk dugaan pribadi pemain.
- [ ] Beri ruang untuk menyusun kesimpulan sementara berdasarkan bukti.
- [ ] Batasi isi papan pada informasi yang sudah boleh dilihat pemain agar antarmuka tidak membocorkan rahasia terenkripsi.

### IMPROVE16 — Investigation Gameplay

- [ ] Buat teka-teki mencocokkan nama di batu nisan dengan daftar pemilih.
- [ ] Hubungkan surat suara bertanda tangan Ezra Pike dengan tahun wafat di nisannya.
- [ ] Ajak pemain melacak rute gerobak pembawa kotak suara.
- [ ] Biarkan pemain menyelidiki lokasi pembakaran surat suara.
- [ ] Beri kesempatan mengikuti tersangka pada malam hari.
- [ ] Kumpulkan keterangan dari para saksi.
- [ ] Buka pilihan interogasi berdasarkan bukti yang ditemukan.
- [ ] Variasikan hasil penyelidikan sesuai petunjuk yang diperoleh.

### IMPROVE17 — Main Mission Enhancement

- [ ] Perjelas hubungan antara hasil galian dan keputusan memilih petak berikutnya.
- [ ] Tambahkan animasi khusus ketika pemain menemukan bukti.
- [ ] Bangun ketegangan saat duel melalui tempo dan pembingkaian kamera.
- [ ] Perkuat suasana tegang selama investigasi malam.
- [ ] Beri pemain lebih banyak interaksi ketika menerima tawaran suap.
- [ ] Hadirkan gerakan mencoblos dan memasukkan surat suara ke kotak dengan tetap menjaga kerahasiaan pilihan.
- [ ] Animasikan proses penghitungan suara.
- [ ] Tonjolkan reaksi emosional para tokoh saat hasil pemilu diumumkan.

## E. Eksplorasi dan kegiatan santai

### IMPROVE18 — Physical Interaction

- [ ] Biarkan Kotak duduk di kursi.
- [ ] Animasikan tangan Kotak saat menghangatkan diri di api unggun.
- [ ] Tampilkan gerakan Kotak memainkan piano.
- [ ] Animasikan interaksi mengelus hewan.
- [ ] Beri respons penghuni ketika Kotak mengetuk pintu.
- [ ] Buat burung beterbangan saat lonceng dibunyikan.
- [ ] Tambahkan interaksi mengambil air dari sumur.
- [ ] Buat warga sekitar bereaksi terhadap tindakan Kotak.
- [ ] Lengkapi interaksi yang hanya memunculkan teks dengan gerak, suara, atau perubahan di lingkungan.

### IMPROVE19 — Building Interiors

- [ ] Buat interior saloon.
- [ ] Buat interior kantor Sheriff.
- [ ] Buat interior Town Hall.
- [ ] Buat interior laboratorium Dr. Ada.
- [ ] Buat interior rumah Granny.
- [ ] Buat interior penginapan.
- [ ] Buat interior toko.
- [ ] Buat interior bank.
- [ ] Perhalus transisi saat masuk dan keluar bangunan.

### IMPROVE20 — Horse Riding & Transportation

- [ ] Biarkan pemain menjelajah sambil menunggang kuda.
- [ ] Animasikan gerakan naik dan turun kuda.
- [ ] Bedakan gerakan kuda saat berjalan dan berlari.
- [ ] Beri pemain cara memanggil kuda.
- [ ] Tambahkan interaksi memberi makan kuda.
- [ ] Perhalus perjalanan dengan gerobak.
- [ ] Perhalus perjalanan dengan kapal.
- [ ] Tampilkan pemandangan khas sepanjang rute perjalanan.

### IMPROVE21 — Cozy Activities

- [ ] Kembangkan aktivitas memancing menjadi minigame dengan tarikan pancing dan ikan yang melompat.
- [ ] Perluas pilihan memberi makan hewan.
- [ ] Biarkan pemain memetik bunga.
- [ ] Sediakan tempat untuk menikmati matahari terbenam.
- [ ] Biarkan pemain bermalam di penginapan.
- [ ] Tambahkan aktivitas memesan minuman di saloon.
- [ ] Biarkan Kotak makan roti jagung bersama Granny.
- [ ] Sediakan kesempatan mendengarkan musik jalanan.
- [ ] Tambahkan waktu istirahat di api unggun.
- [ ] Sediakan mode foto untuk mengabadikan pemandangan dan momen bersama warga.

### IMPROVE22 — Side Quests & Collectibles

- [ ] Tambahkan misi membantu warga.
- [ ] Buat misi mencari barang hilang.
- [ ] Siapkan misi khusus Ballot.
- [ ] Sembunyikan satu misi rahasia di setiap lokasi.
- [ ] Tambahkan koleksi benda bersejarah.
- [ ] Ungkap cerita tambahan melalui benda koleksi.
- [ ] Berikan hadiah kosmetik.
- [ ] Tambahkan variasi topi Kotak.
- [ ] Sisipkan kejutan tersembunyi atau easter egg.
- [ ] Catat pencapaian pemain secara lokal.

## F. Audio, kamera, dan respons permainan

### IMPROVE23 — Immersive Audio

- [ ] Tempatkan sumber suara sesuai posisi objek dalam ruang 3D.
- [ ] Bedakan bunyi langkah menurut permukaan yang diinjak.
- [ ] Perdengarkan percakapan warga dari kejauhan.
- [ ] Perdengarkan piano dari dalam saloon.
- [ ] Tambahkan suara angin menerpa bangunan.
- [ ] Tambahkan derit kayu.
- [ ] Sesuaikan volume bunyi api unggun dengan jarak pemain.
- [ ] Sesuaikan suara hewan dengan habitatnya.
- [ ] Bedakan suasana suara pagi dan malam.

### IMPROVE24 — Dynamic Soundtrack

- [ ] Beri setiap lokasi musik khas.
- [ ] Siapkan musik santai untuk eksplorasi.
- [ ] Ubah musik saat pemain menemukan misteri.
- [ ] Siapkan musik untuk investigasi malam.
- [ ] Beri Granny tema musik yang mendukung adegan emosional.
- [ ] Beri Ballot tema musik tersendiri.
- [ ] Bangun antisipasi menjelang pemilu lewat musik.
- [ ] Bedakan musik untuk kedua akhir cerita.
- [ ] Perhalus peralihan antarbagian musik.

### IMPROVE25 — Game Feel & Camera

- [ ] Perhalus pergerakan kamera saat mengikuti Kotak.
- [ ] Dekatkan kamera saat pemain menemukan bukti.
- [ ] Gunakan getaran kamera ringan sesuai kejadian.
- [ ] Tambahkan efek partikel untuk interaksi penting.
- [ ] Animasikan pemberitahuan pencapaian.
- [ ] Buat efek visual saat pemain menemukan lokasi baru.
- [ ] Beri respons visual dan suara ketika misi selesai.
- [ ] Susun transisi kamera antarlokasi yang lebih sinematik.

## G. Antarmuka, akhir cerita, dan pengujian

### IMPROVE26 — Immersive UI/UX

- [ ] Sesuaikan tampilan HUD dengan gaya western.
- [ ] Gunakan tekstur kertas tua pada panel.
- [ ] Tampilkan daftar misi sebagai bagian dari buku detektif.
- [ ] Buat peta bergaya ilustrasi tangan.
- [ ] Seragamkan ikon interaksi.
- [ ] Selaraskan animasi notifikasi dengan adegan.
- [ ] Sederhanakan HUD secara otomatis saat pemain menjelajah.
- [ ] Sesuaikan teks status transaksi dengan tindakan Kotak dalam cerita.
- [ ] Pertahankan akses ke detail teknis FHE melalui Judge's Eye.

### IMPROVE27 — Election Festival

- [ ] Hiasi kota menjelang hari pemilu.
- [ ] Pasang spanduk kedua kandidat.
- [ ] Tampilkan kegiatan kampanye warga.
- [ ] Hidupkan antrean pencoblosan dengan gerakan dan percakapan.
- [ ] Kumpulkan warga di Town Hall untuk menunggu hasil.
- [ ] Tampilkan lima penjaga membawa kunci masing-masing.
- [ ] Bangun ketegangan beberapa saat sebelum pengumuman.
- [ ] Sesuaikan reaksi warga dengan hasil penghitungan.
- [ ] Tambahkan konfeti dan kembang api pada perayaan.

### IMPROVE28 — Emotional Ending & Postgame

- [ ] Perluas adegan kemenangan Granny dengan perayaan warga.
- [ ] Pertahankan nuansa satir saat Fatwell menang secara jujur.
- [ ] Tunjukkan perubahan kota setelah pemilu sesuai hasil sebenarnya.
- [ ] Tunjukkan perkembangan dermaga setelah pemilu.
- [ ] Siapkan dialog penutup untuk seluruh karakter utama.
- [ ] Beri pemain kesempatan makan bersama Granny setelah penghitungan.
- [ ] Buat adegan perpisahan Kotak dengan warga Shadow Isle.
- [ ] Tampilkan Ballot mengejar kapal saat Kotak berangkat.
- [ ] Susun kredit penutup sinematik.
- [ ] Sediakan kesempatan menjelajah bebas setelah cerita selesai.

### IMPROVE29 — Performance Optimization

- [ ] Kurangi jumlah draw call untuk objek yang dapat digambar bersama.
- [ ] Sesuaikan tingkat detail objek dengan jarak pandang.
- [ ] Optimalkan pembaruan gerak NPC dan hewan.
- [ ] Kurangi beban pencahayaan dan bayangan.
- [ ] Optimalkan jumlah serta durasi efek partikel.
- [ ] Sediakan pilihan kualitas Low, Medium, dan High.
- [ ] Uji performa pada Intel UHD.
- [ ] Ukur waktu muat dan penggunaan memori.

### IMPROVE30 — Final Quality Assurance

- [ ] Mainkan satu kasus dari pembukaan hingga bab terakhir.
- [ ] Uji kedua akhir cerita dan cocokkan dengan hasil pemilu.
- [ ] Periksa seluruh interaksi utama dan sampingan.
- [ ] Uji penyimpanan serta pemulihan progres setelah memuat ulang.
- [ ] Uji alur lengkap dalam mode demo.
- [ ] Uji integrasi FHE di Sepolia secara terpisah dari mode demo.
- [ ] Periksa konsistensi cerita, alibi, dialog, dan perubahan dunia.
- [ ] Periksa gangguan visual dan audio.
- [ ] Uji performa akhir saat eksplorasi, cutscene, dan kerumunan pemilu.
