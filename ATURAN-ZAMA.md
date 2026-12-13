# Aturan Zama Developer Program Season 5: Confidential Gaming

Sumber resmi: https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming
Form submit: https://forms.zama.org/zama-developer-program-mainnet-season-5-confidential-gaming
Kontak: developer@zama.org
Dicek: 4 Des 2026

## Tanggal penting
- **Deadline submit: 14 Desember 2026, 23:59 AOE** (Anywhere on Earth). Kira-kira sama dengan 15 Des pagi/siang WIB.
- Tanggal pengumuman pemenang: tidak disebut.

## Hadiah
Total 5.000 cUSDT untuk maksimal 3 pemenang: juara 1 2.500, juara 2 1.500, juara 3 1.000 (bisa disesuaikan dengan kualitas submisi).

## Syarat wajib (semua harus ada)
1. **Game yang jalan, dibangun di atas Zama Protocol, deploy di Sepolia testnet** (bukan mainnet).
2. **Kode smart contract + frontend.**
3. **Demo jalan yang di-deploy di website** (juri bisa main langsung).
4. **Dokumentasi yang jelas.**
5. **Video pitch 3 menit, orang asli yang ngomong.** Video atau suara AI tidak akan dinilai.
6. **Thread atau artikel di X** yang memperkenalkan project.

Catatan dari Zama: *"FHE working is the entry ticket, not the goal."* FHE jalan itu cuma tiket masuk; yang dinilai adalah apakah game-nya bagus dan kerahasiaannya bermakna.

Tidak disebut di aturan: ukuran tim, versi SDK wajib, lisensi, wajib open source atau tidak, aturan aset pihak ketiga. Aman: pakai aset berlisensi jelas (CC0 / boleh komersial) dan cantumkan kredit.

## Kriteria penilaian (tanpa bobot angka)
| Kriteria | Pertanyaan juri | Jawaban DMV: Dead Men Vote |
|---|---|---|
| Gameplay & UX | Seru dan intuitif? State terenkripsi terasa simpel? | Latency disamarkan jadi animasi (gali, duel), tanpa popup wallet (session key) |
| Confidentiality design | Apa yang dienkripsi, dan penting nggak? Game rusak kalau state publik? | Lokasi bukti, pilihan duel, siapa orang dalam, isi suara pemilu (+ sogokan receipt-free). Kalau publik, semuanya bisa dicontek: game langsung rusak |
| Fairness | Randomness dibuat on-chain dan bisa diverifikasi? | Lokasi bukti, orang dalam, pilihan NPC & suara warga pakai `FHE.randEuint*` on-chain, di-reveal publik di akhir kasus supaya bisa dicek |
| Functionality | Jalan end-to-end di Sepolia? Satu ronde penuh bisa dimainkan & diverifikasi? | Fokus MVP: satu kasus lengkap dari prolog sampai reveal |
| Demo quality | Video 3 menit menjelaskan dengan baik? | Naskah demo di PRD.md bagian 11 |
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

## Implikasi buat kita (10 hari)
- Deadline 14 Des: sisa ±10 hari. Semi open world penuh terlalu besar. MVP dikecilkan: mode solo, 3 lokasi, gali bukti, duel, orang dalam, pemilu (lihat PRD.md).
- Sisakan 1,5 hari terakhir untuk video, thread X, README, dan deploy final.
