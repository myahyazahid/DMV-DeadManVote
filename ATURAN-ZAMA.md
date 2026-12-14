# Aturan Zama Developer Program Season 5: Confidential Gaming

Sumber resmi: https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming
Form submit: https://forms.zama.org/zama-developer-program-mainnet-season-5-confidential-gaming
Kontak: developer@zama.org
Syarat pengumpulan diperbarui 15 Desember 2026 berdasarkan formulir resmi.

## Tanggal penting
- **Batas pengiriman 14 Desember 2026 pukul 23.59 AoE**, setara dengan **15 Desember 2026 pukul 18.59 WIB**.
- Tanggal pengumuman pemenang: tidak disebut.

## Hadiah
Total 5.000 cUSDT untuk maksimal 3 pemenang: juara 1 2.500, juara 2 1.500, juara 3 1.000 (bisa disesuaikan dengan kualitas submisi).

## Syarat wajib (semua harus ada)
1. **Game yang jalan, dibangun di atas Zama Protocol, deploy di Sepolia testnet** (bukan mainnet).
2. **Kode smart contract + frontend.**
3. **Demo jalan yang di-deploy di website** (juri bisa main langsung).
4. **Dokumentasi yang jelas dan terstruktur.** Tampilkan teks di bawah ini di aplikasi dan README.
5. **Video pitch maksimal 3 menit** dengan pembicara asli. Video atau suara buatan AI tidak dinilai. Gunakan X (diutamakan), YouTube, atau Loom.
6. **Perkenalkan proyek di X** dengan menandai @zama dan menyertakan #ZamaDeveloperProgram. Thread atau artikel memenuhi kedua bagian petunjuk di formulir.
7. Jangan gunakan kata “Zama” dalam nama proyek. Gunakan **Dead Men Vote**.

> This project is not audited, endorsed or operated by Zama. Use at your own risk.

Satu email hanya bisa mengirim satu proyek satu kali. Jawaban tidak dapat diubah setelah dikirim. Karena kontrak dan frontend ada di satu repositori, gunakan tautan repositori yang sama untuk kedua kolom.

Catatan dari Zama: *"FHE working is the entry ticket, not the goal."* FHE jalan itu cuma tiket masuk; yang dinilai adalah apakah game-nya bagus dan kerahasiaannya bermakna.

Tidak disebut di aturan: ukuran tim, versi SDK wajib, lisensi, wajib open source atau tidak, aturan aset pihak ketiga. Aman: pakai aset berlisensi jelas (CC0 / boleh komersial) dan cantumkan kredit.

## Kriteria penilaian (tanpa bobot angka)
| Kriteria | Pertanyaan juri | Jawaban DMV: Dead Men Vote |
|---|---|---|
| Gameplay & UX | Seru dan intuitif? State terenkripsi terasa simpel? | Latency disamarkan jadi animasi (gali, duel), tanpa popup wallet (session key) |
| Confidentiality design | Apa yang dienkripsi, dan penting nggak? Game rusak kalau state publik? | Lokasi bukti, pilihan duel, identitas orang dalam, dan pilihan pemilih terenkripsi. Penerimaan sogokan terlihat di chain. Pilihan pemilih tetap tertutup setelah kasus dibuka. |
| Fairness | Randomness dibuat on-chain dan bisa diverifikasi? | Lokasi bukti, orang dalam, langkah NPC dan suara warga memakai `FHE.randEuint*` on-chain. Lokasi, identitas pelaku dan langkah duel dibuka. Untuk pemilu hanya total suara dibuka. |
| Functionality | Jalan end-to-end di Sepolia? Satu ronde penuh bisa dimainkan & diverifikasi? | Fokus MVP: satu kasus lengkap dari prolog sampai reveal |
| Demo quality | Video 3 menit menjelaskan dengan baik? | Film memakai rekonstruksi transaksi Case 02. Tautan video final perlu dicek sebelum dikirim. |
| Code quality | Bersih, ada test, terdokumentasi? | Test Hardhat (mock FHEVM) untuk tiap mekanik, README lengkap |

## Resource resmi yang direkomendasikan Zama
- Docs protocol: https://docs.zama.org/protocol
- Quick start: https://docs.zama.org/protocol/solidity-guides/getting-started/quick-start-tutorial
- Random terenkripsi: https://docs.zama.org/protocol/solidity-guides/smart-contract/operations/random
- Hardhat template: https://github.com/zama-ai/fhevm-hardhat-template
- OpenZeppelin Confidential Contracts (ERC-7984): https://github.com/OpenZeppelin/openzeppelin-confidential-contracts
- Contoh FHEVM: https://docs.zama.org/protocol/examples/
- Alamat kontrak Sepolia: https://docs.zama.org/protocol/protocol-apps/addresses/testnet/sepolia
- Zama SDK: https://docs.zama.org/protocol/sdk

## Pesaing Season 5 yang sudah kelihatan
- **Kryphochroma**: game kartu dengan tangan tersembunyi. Pakai session key + EIP-712 supaya tanpa popup wallet.
- **Cipher Mines**: minefield 5x5 terenkripsi. Hardhat template + React/Vite + relayer-sdk, hosting GitHub Pages.
- **Deep Secret**: game mancing pixel multiplayer (Phaser 3 + React), token ERC-7984, server realtime untuk presence.

Pelajaran: kebanyakan game 2D/kartu sederhana. **Dunia 3D western multiplayer bakal menonjol**, asal tetap jalan end-to-end. Itu risiko terbesar kita, jadi scope harus ketat.

## Pemeriksaan sebelum mengirim
- Buka halaman GitHub dan game dari browser tanpa login. Cek disclaimer di kedua halaman setelah publikasi.
- Periksa tautan video final, postingan X, serta hasil [verifikasi kasus Sepolia](README.md#verify-case-02).
