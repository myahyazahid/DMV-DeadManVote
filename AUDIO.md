# DMV: Dead Men Vote, Audio Pendukung (v2, semua gratis)

Dicek 5 Des 2026 dari halaman aslinya. **Aturan kita: cuma pakai yang gratis dan lisensinya jelas boleh komersial** (hadiah lomba berupa uang). Lisensi bisa berubah: cek lagi sebelum dipakai, dan tulis semua kredit di README repo + layar kredit.

**Update 13 Des 2026:** daftar yang benar-benar dipakai (dengan lisensi yang dicek ulang) ada di `shadow-isle/app/src/audio/credits.ts`. Musik dan berkas efek suara berasal dari OpenGameArt. Untuk reaksi manusia lihat pembaruan di bawah. Incompetech, Freesound, Quendel, dan Sonniss tidak jadi dipakai, jadi **musik yang wajib kredit adalah "Western" oleh shalpin (CC-BY 3.0)**.

**Revisi 13 Des 2026:** tambah 4 efek (lompat, ledakan, kaleng, ketukan) dari Kenney dan rubberduck, CC0. Suara hewan, lonceng, klakson kapal, piano, landasan besi, gemuruh air terjun, nyanyian paus, dan nada penemuan tempat dibuat di kode (`app/src/audio/sound.ts`, osilator), jadi tidak ada lisensi atau AI. Musik mengecil otomatis saat tokoh bicara.

**Narasi lengkap cutscene (13 Des 2026)**

Atas persetujuan pemilik proyek, semua versi game memakai suara sintetis browser untuk membaca teks Inggris di film pembuka, kedatangan di Dusty Hollow, dan cutscene kasus. Suara yang tersedia bergantung pada browser dan perangkat. Sebagian suara browser diproses daring. Hanya teks yang tampil di cutscene yang dibacakan. Musik mengecil selama pembacaan, dan adegan menunggu kalimat selesai kecuali pemain memilih lanjut atau Skip.

Untuk rekaman video submit, pilih **Narration: off** di sebelah Sound dan gunakan narasi manusia asli. Pilihan ini tersimpan di browser. Reaksi manusia juga menjadi cadangan jika pembacaan tidak tersedia.

**Reaksi dialog dan cutscene (13 Des 2026)**

Sapaan dan reaksi memakai satu rekaman manusia utuh per momen. Teks Inggris tetap menampilkan dialog lengkap. Hasil duel dan interogasi menentukan reaksi. Narasi objek bertanda `*` hanya berupa teks. Musik mengecil selama reaksi. Skip atau pindah baris menghentikan suaranya.

`shadow-isle/app/public/audio/reactions.mp3` memuat 53 klip dengan jeda 160 ms. Indeks waktu ada di `src/audio/reactions.ts`, pemutaran di `src/audio/sound.ts`, dan pilihan reaksi film di `src/cutscene/scripts.ts`. Sumber dan kredit ada di [README game](shadow-isle/README.md#kredit-reaksi-suara) dan layar Credits. Rekaman LibriVox lama disimpan di `arsip/suara-suku-kata/` dan tidak ikut build.

Legenda: ✅ CC0 (bebas, tanpa kredit) · 🅱️ CC-BY (bebas, **wajib kredit**) · ⚠️ cek lisensinya dulu sebelum dipakai

**Jangan pakai audio buatan AI di video submit.** Pengecualian di game hanya berlaku untuk pembacaan teks lewat browser. Zama tidak menilai video dengan suara AI, jadi lebih aman semua audio buatan manusia dengan lisensi jelas.

---

## 1. Musik

| Status | Nama | Pembuat | Lisensi | Isi | Dipakai untuk |
|---|---|---|---|---|---|
| ✅ | [Lasso Lady (seamless loop)](https://opengameart.org/content/lasso-lady-seamless-loop) | congusbongus | CC0 | Chiptune western 140 bpm, ceria, loop mulus (OGG) | Prolog kejar Cinder Jack, menu |
| ✅ | [Old West Style](https://opengameart.org/content/old-west-style) | Tozan | CC0 | Lagu western (OGG) | Jelajah Dusty Hollow, saloon |
| ✅ | [Western Style Song](https://opengameart.org/content/western-style-song) | DaGameKnower | CC0 (dual CC0/CC-BY 3.0, kita pilih CC0) | Lagu western (WAV) | Pembuka C0, ending Maize menang |
| 🅱️ | [Western](https://opengameart.org/content/western) | shalpin | CC-BY 3.0 | 37 detik suasana tegang "sebelum duel" (MP3) | Duel Bab 2 (C4), tawaran sogokan (C10) |
| 🅱️ | [incompetech](https://incompetech.com) | Kevin MacLeod | CC-BY (cek per lagu) | Katalog besar, banyak lagu "sneaky/comedic/suspense" | Interogasi Bab 3, panel komik, Lima Penjaga (C11). Pilih 2–3 lagu dan catat judul + lisensinya |

---

## 2. Efek suara (SFX)

| Status | Nama | Pembuat | Lisensi | Isi | Dipakai untuk |
|---|---|---|---|---|---|
| ✅ | [Interface Sounds](https://kenney.nl/assets/interface-sounds) | Kenney | CC0 | 100 suara klik/tombol | Tombol UI, panel Mata Juri, notifikasi petunjuk |
| ✅ | [RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney | CC0 | 50 suara foley, langkah kaki, senjata | Langkah William, interaksi, pintu/peti |
| ✅ | [Casino Audio](https://kenney.nl/assets/casino-audio) | Kenney | CC0 | 50 suara kartu, dadu, chip | Koin sogokan, dana disetor, saloon |
| 🅱️ | [Free Crowd Cheering Sounds](https://gregor-quendel.itch.io/free-crowd-cheering-sounds) | Gregor Quendel | CC-BY 4.0 | 11 rekaman sorak penonton + ambience (download $0) | Pengumuman 99,7% (C1), hasil pemilu (C11/C12) |
| ✅ | [Freesound](https://freesound.org) | banyak | **Filter License: Creative Commons 0 saja** | Rekaman per suara | Tembakan, kembang api, kunci diputar, cangkul di kerikil, stempel, taji sepatu, angin, ombak, camar, api, borgol, jangkrik |
| ⚠️ | [Sonniss GDC Bundle](https://bedroomproducersblog.com/2026/03/16/sonniss-gdc-2026-bundle/) | Sonniss | Disebut "royalty-free, commercially usable", tapi teks lisensinya belum berhasil kami baca | 7,47 GB WAV profesional | Cadangan kalau Freesound kurang. Baca lisensi di gdc.sonniss.com dulu sebelum dipakai |

Kata kunci Freesound (pakai filter CC0): `gunshot revolver`, `fireworks`, `key turn lock`, `shovel gravel`, `rubber stamp`, `spurs`, `wind desert`, `ocean waves pier`, `seagull`, `fire crackling`, `handcuffs`, `crickets`, `ship horn`, `drum roll`.

---

## 3. Peta audio per adegan

| Adegan / cutscene | Musik | SFX |
|---|---|---|
| C0 Pembuka (Foggy Pier) | Western Style Song (CC0) | Ombak, camar, klakson kapal (Freesound CC0) |
| Prolog kejar Cinder Jack | Lasso Lady (CC0) | Langkah lari (Kenney RPG), kotak kayu jatuh |
| C1 Pengumuman 99,7% | — | Sorak penonton (Quendel), kembang api (Freesound) |
| Jelajah Dusty Hollow | Old West Style (CC0) | Angin, derit kayu |
| Bab 1 Gali di Old Ruby Mine | Ambience gua (Freesound) | Cangkul (Freesound), "ting" petunjuk (Kenney Interface): makin panas makin tinggi nadanya |
| Bab 2 Duel (C4) | Western, shalpin (CC-BY) | Detak jam, tembakan, taji sepatu (Freesound) |
| Bab 3 Interogasi | Lagu sneaky incompetech (CC-BY) | Stempel Tibbs (Freesound), koin (Kenney Casino) |
| Panel komik Bab 4–5 | Lagu suspense incompetech | Api (Freesound), kertas dibalik (Kenney RPG) |
| C10 Tawaran sogokan | Western, shalpin (pelan) | Kantong koin (Kenney Casino) |
| C11 Lima Penjaga memutar kunci | Drum roll loop selama dekripsi | 5x kunci diputar (Freesound) |
| C12 Ending Maize menang | Western Style Song (CC0) | Sorak penonton, borgol |
| Ending satir Fatwell menang | Old West Style diperlambat | Satu tepuk tangan canggung, jangkrik |
| Kotak dialog | — | Reaksi pendek dari rekaman manusia utuh |

---

## 4. Tidak dipakai (dan alasannya)

| Nama | Alasan |
|---|---|
| Complete Western Music Pack (Xander Wood) | Berbayar ($4) |
| Wild West Music (Harvey Carman) | Gratis, tapi lisensi cuma ditulis "Creative Commons 4.0" tanpa varian, jadi belum jelas boleh komersial |
| Wild West Music (Umplix, opengameart) | Tidak ada lisensi formal di halamannya |
| Generator musik/suara AI | Risiko dengan aturan Zama soal konten AI, dan hak ciptanya tidak jelas |

---

## 5. Teks kredit (README & layar kredit)

```
Music: "Western" by shalpin — opengameart.org/content/western — CC-BY 3.0
Music: [judul] by Kevin MacLeod (incompetech.com) — CC-BY 4.0
Crowd cheering: "Free Crowd Cheering Sounds" by Gregor Quendel — CC-BY 4.0
"Lasso Lady" by congusbongus, "Old West Style" by Tozan, "Western Style Song" by DaGameKnower — CC0
Interface, RPG and Casino sounds by Kenney (kenney.nl) — CC0
Additional sounds from freesound.org — CC0
```

Catatan teknis: konversi ke OGG/MP3 96–128 kbps supaya ringan, putar pakai `howler.js`.
