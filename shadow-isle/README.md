# DMV: Dead Men Vote

*Count every vote. Read none of them.*

> Nama lama proyek: Shadow Isle. Sekarang itu hanya nama pulau di cerita. Folder `shadow-isle`, kontrak `ShadowIsleCase`, dan kunci `shadowisle.*` sengaja tidak diganti.

Game detektif western 3D bergaya kartun bulat untuk Zama Developer Program Season 5 (Confidential Gaming). Semua rahasia game ada on-chain dan terenkripsi dengan FHEVM di Sepolia.

| Folder | Isi |
|---|---|
| `contracts/` | Kontrak Solidity + test (Hardhat, `@fhevm/solidity`) |
| `app/` | Frontend Vite + React + TS + React Three Fiber + `@zama-fhe/relayer-sdk` + viem |
| `api/faucet.ts` | Faucet gas untuk burner wallet (Vercel Function) |

## Status
- **THP01 Pipa FHE**: kontrak `PipaFHE` + 6 test mock lulus, halaman uji di `app/`. Menunggu deploy Sepolia.
- **THP02 Kontrak lengkap**: `ShadowIsleCase` (12,9 KB) + `GoldToken` (ERC-7984, 8,2 KB), 24 test mock lulus termasuk satu kasus penuh.

- **THP03 (persiapan)**: task `case:mulai`, `case:status`, `case:gali` + `npm run sync` di app/ untuk menyalin alamat & ABI. Menunggu deploy Sepolia.
- **THP04 Session key + faucet**: burner wallet di localStorage, semua tx & tanda tangan dekripsi tanpa popup. Faucet diuji di jaringan lokal (klaim, tolak saldo cukup, batas IP), burner bisa `startCase` + `dig`.
- **THP05 Kerangka dunia 3D**: R3F + drei, William (jalan/lari/E), kamera third-person, 3 lokasi (Dusty Hollow, Old Ruby Mine dengan grid galian 6×6, Willow Valley dengan 4 NPC), pindah lokasi lewat papan Peta / tombol M. Aksi gali/bicara masih toast, disambung ke kontrak di THP06.
- **THP06 Sambung bab ke kontrak**: `app/src/game/` (chainApi = kontrak Sepolia, store, panel). Mulai Kasus (HUD) → gali di Old Ruby Mine → duel di Kantor Sheriff → lab Dr. Ada (3 malam, kabar dana, tuduh) + interogasi NPC → sogokan di Saloon → pemilu di Balai Kota (tally public decrypt + `recordElection`) → Berkas Kasus (`revealCase` + public decrypt semua rahasia). Progress dibaca ulang dari chain saat refresh; hasil dekripsi pribadi disimpan di localStorage. Mode `?demo` = simulasi aturan yang sama tanpa FHE/chain, hanya untuk uji alur UI (ada label merah). Satu kasus penuh lulus di mode simulasi; belum diuji di Sepolia.
- **Tampilan kartun bulat (12-13 Des)**: menggantikan versi voxel. Semua tokoh, bangunan, dan medan dibuat dari kode three.js di `app/src/world/toon/`, tanpa aset 3D dari luar. `geo.ts` bentuk dasar dan material, `rig.ts` kerangka dan gerakan, `cast.ts` 11 tokoh, `props.ts` bangunan dan alam. Potret di panel dirender dari model yang sama. NPC yang terakhir ketahuan gelisah terlihat gemetar dan berkeringat. Build produksi di Intel UHD: 65-74 fps pada 1440x860, 44-53 fps pada 1920x1080. Butuh keyboard, jadi layar sentuh hanya menampilkan keterangan.
- **THP07 Satu kasus penuh (13 Des)**: lulus lewat kontrak, faucet, dan aplikasi asli di chain lokal Hardhat (FHE tiruan), di Chrome dan Firefox, dua kasus berturut-turut, termasuk refresh di tengah kasus. **Di Sepolia belum bisa diuji** karena wallet deploy belum diisi. Enkripsi dan kunci dari relayer Zama yang asli sudah dites dari browser (muat kunci ±7 dtk). Dekripsi dicoba ulang otomatis 4 kali. Kalau tetap gagal muncul tombol "Try again", dan transaksi yang sudah masuk tidak dikirim dua kali.
- **THP08 Mata Juri + Berkas Kasus**: tombol `J` membuka Judge's Eye: tiap rahasia, siapa yang bisa membacanya, "You see" lawan "The world sees", dan apa yang rusak kalau nilainya publik. Case File punya "Verify this case" dengan 6 pemeriksaan (`app/src/game/verify.ts`), termasuk tanda tangan KMS yang dicek langsung di kontrak KMSVerifier.
- **THP09 Cutscene**: `app/src/cutscene/`, 7 cutscene (C0+C1+C2 jadi satu prolog, C4, C9, C10, C11, dua versi C12). Semuanya data di `scripts.ts`. Prolog, duel, dan Lima Penjaga menutup waktu tunggu transaksi. Ketuk Spasi atau klik = lanjut, tahan Spasi = lewati. Panel komik (P1) tidak dibuat.
- **THP10 Audio, polish, stabil**: 4 musik, 4 suasana, dan 18 efek di `app/public/audio` (3,5 MB, sumber di `app/src/audio/credits.ts` dan tombol Credits). Animasi menggali minimal 3 detik. Semua teks game berbahasa Inggris. Build 12 MB. Di laptop lemah resolusi 3D turun sendiri: Intel UHD 65-71 fps pada 1440x860, 53-62 fps pada 1920x1080. Prolog kejar-kejaran yang bisa dimainkan diganti versi C0, C1, C2.
- **Revisi dunia hidup (13 Des)**: kontrol ala Minecraft (mouse menoleh, WASD, Spasi lompat, klik atau E untuk interaksi), dialog disertai sapaan dan reaksi pendek dari rekaman manusia (lihat kredit reaksi suara), tombol Skip scene di cutscene. Peta jauh lebih luas ditambah lokasi ke-4 Foggy Pier, penduduk baru yang berjalan dan bekerja, 24 model hewan, peta kecil, dan 12 surat suara hangus tersembunyi (hadiah topi emas). Peta memakai model ringan (`detail()` dan `bake()` di `toon/geo.ts`), cutscene tetap model penuh. Build produksi di Intel UHD: 62-87 fps pada 1440x860, 52-74 fps pada 1920x1080.
- **Perluasan alam (13 Des)**: tiap kota kini dikelilingi alam liar dengan bukit yang bisa didaki, danau, dan air terjun. Luas jelajah sekitar 180 x 175 meter per peta (Foggy Pier 180 x 95, sisanya laut). Ada 20 tempat untuk ditemukan (5 per peta, tersimpan di `localStorage`), titik "Enjoy the view" (HUD hilang, kamera berputar), hewan liar, 4 tokoh baru, dan peta kecil yang mengikuti pemain. Kode: `world/toon/land.ts` (tanah berbukit, dipakai gambar dan pijakan), `toon/nature.ts`, `places/wild-*.tsx`, `discover.tsx`. Pohon di antara kamera dan pemain jadi tembus pandang (`seeThrough` di `toon/geo.ts`). Build produksi di Intel UHD: 54-89 fps pada 1440x860, 52-84 fps pada 1920x1080.
- **Film pembuka (13 Des)**: game dibuka dengan layar judul (tombol Play), lalu kisah pulau bernarasi 7 adegan (sekitar 42 detik, bisa dilewati), dan kamera terbang turun ke belakang pemain. Kunjungan berikutnya: Play langsung ke kota, "Watch the story" memutar ulang. Data adegan: `opening` di `cutscene/scripts.ts`. Selama layar judul, film dan kota dirakit dan dipanaskan ke GPU (`world/warm.ts`). Prolog di Start Case kini mulai dari kejadian kotak suara ditukar.

## Deploy ke Sepolia (THP03)
```powershell
cd contracts
npx hardhat vars set PRIVATE_KEY        # wallet KHUSUS testnet, isi Sepolia ETH dari faucet publik
npm run deploy:sepolia                  # PipaFHE + GoldToken + ShadowIsleCase
npx hardhat --network sepolia case:mulai
npx hardhat --network sepolia case:gali --x 2 --y 3
npx hardhat --network sepolia case:status
cd ..\app
npm run sync                            # alamat + ABI → app/src/contracts/
```

## Faucet gas (THP04)
Deploy repo ke Vercel (Hobby, gratis). `vercel.json` sudah mengatur build `app/` dan function `api/faucet.ts`.
Env di Vercel: `FAUCET_PRIVATE_KEY` (wallet faucet terpisah, khusus testnet), opsional `FAUCET_AMOUNT_ETH` (default 0.02),
`FAUCET_MAX_BALANCE_ETH` (0.005), `FAUCET_PER_IP_PER_DAY` (3), `FAUCET_PER_ADDR_PER_DAY` (2),
`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (Upstash free tier, supaya rate limit tidak reset tiap cold start).
`GET /api/faucet` menampilkan saldo faucet. Untuk dev lokal, jalankan `npm install` di `shadow-isle/` dan `app/`.
Simpan `FAUCET_PRIVATE_KEY` di `shadow-isle/.env` tanpa awalan `VITE_`, lalu jalankan `npm run dev` dari `app/`.
Gunakan localhost dan restart Vite setelah mengubah file env. Faucet lokal memakai jaringan Sepolia secara default.

## Kontrak game (`ShadowIsleCase`)
| Fungsi | Rahasia | Siapa bisa baca | Gas (mock) | HCU global / depth |
|---|---|---|---|---|
| `startCase()` | 3 lokasi bukti (x,y 0..5), 3 pilihan duel NPC, `moleIdx` 0..3, dana awal 50 | kontrak saja | 1,10 jt | 4,2 jt / 0,5 jt |
| `dig(x,y)` ×≤12 | petunjuk 0 dingin..3 ketemu (Chebyshev ke bukti terdekat yg belum ketemu), `evidence` | pemain | 0,89 jt | 3,3 jt / 0,9 jt |
| `duelMove(enc)` ×3 | hasil ronde 0 seri / 1 menang / 2 kalah. Menang: +1 bukti, kalah: −1 | pemain | 0,35–0,57 jt | 1,7 jt / 1,5 jt |
| `nightDeposit()` ×3 | 4 NPC setor 8..15, Orang Dalam mencuri setorannya | kontrak saja | 0,51 jt | 2,0 jt / 0,7 jt |
| `interrogate(npc)` 1/malam | "gelisah"/"tenang", benar 75% | pemain | 0,16 jt | 0,2 jt |
| `announceFund()` (opsional) | dana ≥ 120? | publik | 0,13 jt | 0,06 jt |
| `accuse(npc)` | benar → +2 bukti | pemain | 0,22 jt | 0,3 jt |
| `acceptBribe()` (opsional) | 50 GOLD, saldo terenkripsi | pemain | 0,31 jt | 0,2 jt |
| `castVote(enc)` | suara pemain + 20 warga (peluang Maize (26+5·min(bukti,6))/64) | tally publik, suara pemain tidak pernah | 1,16 jt | 3,8 jt / 2,2 jt |
| `recordElection(abi, proof)` | hasil pemilu dicatat on-chain setelah bukti KMS dicek | publik | 0,10 jt | – |
| `revealCase()` | buka lokasi bukti, pilihan duel NPC, Orang Dalam, bukti, dana | publik | 0,41 jt | – |

Batas Zama per transaksi: HCU global 20 jt, depth 5 jt. Semua fungsi aman. Satu kasus penuh ≈ 11 jt gas (6 galian) sampai ≈ 17 jt gas (12 galian).

Duel: 0 Tembak, 1 Menghindar, 2 Isi Peluru. Tembak > Isi Peluru > Menghindar > Tembak. NPC: 0 Rusty, 1 Ruby, 2 Pebble, 3 Tibbs.

## Kredit audio
- Music: "Western" by shalpin, opengameart.org/content/western, CC-BY 3.0 (dipotong dan disamakan volumenya)
- CC0: "Western Style Song" (DaGameKnower), "Old West Style" (Tozan), "Lasso Lady" (congusbongus), efek dari Kenney, rubberduck, kurt, themightyglider, jasinski, Rango Mango, bashar3a, wolfgang, JaggedStone, eXpl0it3r, bmaczero. Tautan lengkap di `app/src/audio/credits.ts`.

## Perjalanan antarpeta

Tekan **M** atau gunakan **E** di papan peta atau loket. Pilih tujuan untuk berangkat. Memilih tempat saat ini hanya menutup peta. Klik **Skip journey**, Spasi, Enter, atau Esc untuk langsung tiba. Kasus, petunjuk, dan koleksi tetap tersimpan.

| Tujuan | Stasiun | Kendaraan |
|---|---|---|
| Dusty Hollow | Dusty Express | Kereta kuda |
| Old Ruby Mine | Ruby Rail | Gerobak tambang |
| Willow Valley | Willow Stables | Kuda tunggangan |
| Foggy Pier | Foggy Ferry | Perahu kayu |

Perjalanan pertama ke setiap tujuan berlangsung sekitar 7,8 detik. Kunjungan berikutnya dan perangkat dengan preferensi pengurangan gerak memakai versi 2,6 detik. Game menyimpan riwayat per tujuan di `shadowisle.trip.v1.*` saat tiba, termasuk jika perjalanan dilewati. Perjalanan berjalan di browser tanpa transaksi.

Posisi loket dan kendaraan ada di `app/src/world/routes.ts`. Model dibuat di `world/toon/transport.ts`, kamera dan animasi di `world/Journey.tsx`. Jalur perjalanan memakai latar tersendiri agar kendaraan tidak melintasi aktivitas pemain di peta.

## Narasi cutscene

**Narration: on** membacakan seluruh teks cutscene dengan suara Inggris dari browser. **Narration: off** mengembalikan reaksi manusia. Pilih ini saat merekam video submit. **Sound: off** mematikan keduanya. Untuk mengulang film pembuka, muat ulang game dan klik **Watch the story**.

## Kredit reaksi suara

Dialog dan cutscene memakai reaksi manusia singkat. Teks Inggris tetap memuat kalimat lengkap. Bagian hening di tepi rekaman dipangkas, volumenya disamakan, dan klip dikemas sebagai satu MP3. Nada dan kecepatan putar dipertahankan.

- [Voice Pack 1](https://kittyjones.itch.io/kittyjones-pack1) oleh Kitty Jones (KittyJones). Dipakai dengan kredit sesuai ketentuan pembuat.
- [RPG Male Vocal](https://konakuma.itch.io/rpg-male-vocal) oleh konakuma. Pembuat mengizinkan penggunaan dan penyuntingan gratis.
- Rekaman [Tatoeba](https://tatoeba.org) oleh rul dan Them menggunakan [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tautan berikut mengarah ke rekaman sumber.
  - rul - [They lie to us.](https://tatoeba.org/audio/download/1247749), [Here we go!](https://tatoeba.org/audio/download/1249033), [Welcome!](https://tatoeba.org/audio/download/1285336), [Coming through.](https://tatoeba.org/audio/download/1249457), [Dig deep.](https://tatoeba.org/audio/download/1247467), [I dare you!](https://tatoeba.org/audio/download/1247633), [Too bad!](https://tatoeba.org/audio/download/1249379), [The truth?](https://tatoeba.org/audio/download/1249035), [Shall we?](https://tatoeba.org/audio/download/1249052), [Enough!](https://tatoeba.org/audio/download/1247018), [Well?](https://tatoeba.org/audio/download/1285375)
  - Them - [Remember!](https://tatoeba.org/audio/download/1121354), [Nice!](https://tatoeba.org/audio/download/1115368), [Morning!](https://tatoeba.org/audio/download/1115019), [Hmm.](https://tatoeba.org/audio/download/1121409), [Touché!](https://tatoeba.org/audio/download/1115398), [You see?](https://tatoeba.org/audio/download/1099953), [Hey, you.](https://tatoeba.org/audio/download/1099959), [Got that?](https://tatoeba.org/audio/download/1115325), [Done!](https://tatoeba.org/audio/download/1140660), [Hello there!](https://tatoeba.org/audio/download/1099982), [Holy cow!](https://tatoeba.org/audio/download/1099782)

## Versi (dicek 6 Des 2026)
| Paket | Versi | Catatan |
|---|---|---|
| `fhevm-hardhat-template` | commit 4 Mei 2026 (v0.4.1) | basis `contracts/` |
| `@fhevm/solidity` | 0.11.1 | 0.13.x sudah rilis, tapi `@fhevm/hardhat-plugin` 0.4.2 masih minta `^0.11.1`. Alamat Sepolia (ACL `0xf0Ffdc93…433D`, KMSVerifier `0xbE0E3839…311A`) sama di 0.11.1 dan 0.13.4 |
| `@fhevm/hardhat-plugin` | 0.4.2 | mode mock untuk test |
| `@zama-fhe/relayer-sdk` | 0.4.1 (contracts), 0.4.5 (app) | relayer Sepolia `https://relayer.testnet.zama.org` |
| Solidity | 0.8.27, evm `cancun` | |

### API yang dipakai
- Acak: `FHE.randEuint8(upperBound)` → `[0, upperBound-1]`, `upperBound` wajib pangkat 2.
- User decryption: kontrak `FHE.allow(handle, pemain)`; klien `generateKeypair` → `createEIP712` → tanda tangan → `userDecrypt`.
- Public decryption: kontrak `FHE.makePubliclyDecryptable(handle)`; klien `publicDecrypt([handle])` → `{clearValues, abiEncodedClearValues, decryptionProof}`; kontrak verifikasi dengan `FHE.checkSignatures(handles, abiEncodedClearValues, decryptionProof)`.
- Input terenkripsi: klien `createEncryptedInput(kontrak, user).add8(x).encrypt()`; kontrak `FHE.fromExternal(handle, proof)`.

## Jalan lokal
```bash
cd contracts && npm install && npm test
cd ../app && npm install && cp .env.example .env   # isi VITE_PIPA_ADDRESS
npm run dev
```
