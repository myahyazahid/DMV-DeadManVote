# Dead Men Vote · Demo produk V7

[Buka V7](http://127.0.0.1:5173/?pitch=v7) dengan server lokal aktif. V7 selalu memutar kasus Sepolia yang sama. Tidak perlu menghubungkan wallet atau membayar gas. Ketika pemanasan selesai, tunggu hitung mundur lima detik. Klik **Play now with sound** selama hitung mundur jika browser memblokir audio otomatis. Pertahankan layar 16:9 dan tab aktif. Rekam dari perbandingan pertama sampai tepat sebelum daftar transaksi interaktif di akhir. Durasi isi film 03:00.

Subtitle Inggris sudah muncul di layar. [File SRT](./PITCH-V7.srt) disediakan untuk referensi atau penggantian teks saat menyunting. Hindari menumpuk subtitle tersebut di atas teks yang sudah ada. Bacakan kolom Inggris dengan jeda mengikuti gambar. Saat masuk menit 01:01, ucapkan “Let’s try the middle” lalu tunggu kotak muncul sekitar 01:05 sebelum melanjutkan.

## Asal data

Arsip [kasus 02](./app/src/pitch/v7/sepolia.json) memuat 22 transaksi dari blok 12328387 sampai 12328424 pada [kontrak ShadowIsleCase](https://eth-sepolia.blockscout.com/address/0xD133c0dd952DA89e61C5aDc318B9129484E6e817). Kamera, pergerakan karakter dan klik merupakan rekonstruksi di dalam game. Tiga ronde duel dilewati secara visual, tetapi seluruh transaksi tetap ada di daftar.

Enam koordinat galian dan urutan interogasi diambil dari event publik. Petunjuk jarak dihitung ulang mengikuti aturan game setelah lokasi bukti dibuka. Jawaban pribadi NPC, isi surat suara, dan saldo pribadi tidak tersedia di arsip. Layar pembuka dan pilihan Maize memperagakan contoh. Hasil pemilu 15–6 berasal dari transaksi pencatatan hasil.

KMSVerifier Sepolia menerima bukti untuk 12 nilai yang dibuka saat audit. Replay berjalan offline dengan hasil pemeriksaan yang direkam. Untuk audit independen, dari folder `shadow-isle/app` jalankan `node --experimental-strip-types scripts/verify-v7.mjs` memakai Node 22.18 atau yang lebih baru. Ini hanya membaca data. Gunakan `SEPOLIA_AUDIT_RPC` untuk mengganti RPC dengan endpoint yang mendukung pembacaan blok historis.

## Naskah

| Waktu | Act | English | Indonesia |
| --- | --- | --- | --- |
| 00:00–00:07 | 1 | What’s the point of a detective game if anyone can read the answer on the blockchain? | Apa serunya game detektif kalau siapa pun bisa membaca jawabannya di blockchain? |
| 00:07–00:14 | 1 | The hiding spots. The criminal. Even your vote. Where’s the mystery? | Lokasi bukti, identitas pelaku, bahkan pilihanmu. Di mana misterinya? |
| 00:14–00:21 | 2 | This is Dead Men Vote, an on-chain detective game built with Zama. | Inilah Dead Men Vote, game detektif on-chain yang dibuat dengan Zama. |
| 00:21–00:28 | 2 | I play Detective William. My first case? An election where even dead people voted. | Aku berperan sebagai Detektif William. Kasus pertamaku? Pemilu yang bahkan diikuti orang mati. |
| 00:28–00:33 | 3 | Let’s replay a real case from Ethereum Sepolia. | Mari putar ulang satu kasus sungguhan di Ethereum Sepolia. |
| 00:33–00:42 | 3 | The contract picks three hiding spots and an insider. All four secrets start encrypted. | Kontrak menentukan tiga lokasi dan satu pengkhianat. Keempatnya terenkripsi sejak awal. |
| 00:42–00:48 | 4 | I have twelve digs to find three boxes. I’ll start here. | Aku punya dua belas kesempatan untuk menemukan tiga kotak. Aku mulai di sini. |
| 00:48–00:54 | 4 | Hot! That means I’m one square away, but I don’t know which way. | Hot! Berarti jaraknya satu petak, tapi aku belum tahu arahnya. |
| 00:54–01:01 | 4 | Each guess is public. The contract checks it against the encrypted locations. | Tebakanku terlihat di publik. Kontrak membandingkannya dengan lokasi yang masih terenkripsi. |
| 01:01–01:07 | 4 | Let’s try the middle. There! My fifth dig finds a box. | Coba di tengah. Nah! Galian kelima menghasilkan sebuah kotak. |
| 01:07–01:12 | 4 | One more try before I head back. | Coba sekali lagi sebelum kembali. |
| 01:12–01:19 | 5 | Here’s that first dig again. I see a hint. What can everyone else see? | Ini galian pertamaku tadi. Aku melihat petunjuk. Apa yang bisa dilihat orang lain? |
| 01:19–01:25 | 5 | They see the square I tried, and a handle pointing to my encrypted hint. | Mereka melihat petak yang kucoba dan referensi ke petunjuk terenkripsi. |
| 01:25–01:30 | 6 | Back in town, someone’s stealing from the campaign fund. | Kembali ke kota, ada yang mencuri uang kampanye. |
| 01:30–01:41 | 6 | I get one interview each night. Only the player can read the replies. And the suspects can lie. | Aku bisa menginterogasi satu orang tiap malam. Hanya pemain yang bisa membaca jawabannya. Para tersangka juga bisa berbohong. |
| 01:41–01:47 | 6 | I accuse Pebble. We’ll check that choice when the case opens. | Aku menuduh Pebble. Kita cek nanti saat rahasia kasus dibuka. |
| 01:47–01:53 | 7 | Every piece of evidence makes voters more likely to support Granny Maize. | Setiap bukti meningkatkan peluang warga memilih Granny Maize. |
| 01:53–01:59 | 7 | So Fatwell offers me fifty gold for my vote. Let’s take it. | Jadi Fatwell menawarkan lima puluh keping emas untuk suaraku. Kita ambil saja. |
| 01:59–02:04 | 7 | The deal is public. My token balance stays encrypted. | Kesepakatannya terlihat di publik. Saldo tokenku tetap terenkripsi. |
| 02:04–02:09 | 8 | But can Fatwell check if I kept my promise? | Tapi bisakah Fatwell mengecek apakah aku menepati janji? |
| 02:09–02:15 | 8 | Say I vote for Granny instead. Watch what happens. | Misalnya aku malah memilih Granny. Perhatikan apa yang terjadi. |
| 02:15–02:23 | 8 | My choice is encrypted in the browser. Even in this replay, you can’t read the original vote. | Pilihanku dienkripsi di browser. Bahkan di replay ini, pilihan aslinya tak terbaca. |
| 02:23–02:29 | 8 | Twenty townspeople and one detective. Maize wins, fifteen to six. | Dua puluh warga dan satu detektif. Maize menang lima belas lawan enam. |
| 02:29–02:37 | 9 | Now we can open the case. Pebble was the insider. Here are the three hiding spots. | Sekarang buka kasusnya. Ternyata Pebble pengkhianatnya. Ini ketiga lokasi persembunyian. |
| 02:37–02:44 | 9 | We can reconstruct every dig and check the signed decryption proof. | Kita bisa merekonstruksi setiap galian dan memeriksa bukti dekripsi bertanda tangan. |
| 02:44–02:50 | 9 | All twenty-two transactions are here to inspect. My own ballot stays sealed. | Seluruh 22 transaksi bisa diperiksa di sini. Pilihanku tetap rahasia. |
| 02:50–02:56 | 10 | That’s Dead Men Vote. A mystery you actually have to solve. | Itulah Dead Men Vote. Misteri yang harus kamu pecahkan sendiri. |
| 02:56–03:00 | 10 | Play it on Shadow Isle. | Mainkan di Shadow Isle. |
