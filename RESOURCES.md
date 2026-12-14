# DMV: Dead Men Vote, Resource Gratis (tema western)

Dicek 4 Des 2026 dari halaman aslinya. Lisensi bisa berubah, cek lagi sebelum dipakai dan simpan kredit di README.

**Aturan (5 Des 2026): semua kebutuhan harus gratis dan lisensinya jelas boleh komersial**, karena hadiah lomba berupa uang. Yang berbayar, non-komersial, atau lisensinya tidak jelas ditandai ❌ dan **tidak dipakai**.

Legenda: ✅ dipakai (CC0 / gratis & boleh komersial) · ❌ tidak dipakai (berbayar / non-komersial / lisensi tidak jelas)

> **Update 12 Des 2026:** tampilan game sekarang kartun bulat dan semua model 3D dibuat dari kode (`shadow-isle/app/src/world/toon/`). Aset 3D di bawah **tidak dipakai**, tanda ✅ hanya berarti lisensinya aman kalau suatu saat dibutuhkan. Yang masih relevan: bagian audio dan referensi kode.

## Aset 3D: kota & properti western
| Status | Nama | Pembuat | Harga | Lisensi | Format | Isi |
|---|---|---|---|---|---|---|
| ✅ | [Voxel Western Pack](https://palmstudio.itch.io/voxel-western-pack) | PalmStudio | Gratis | Boleh personal & komersial, tidak boleh dijual ulang | FBX, PNG | 150+ model voxel modular + karakter rigged (Mixamo). Cocok dengan gaya voxel lama |
| ✅ | [Low poly CC0: Western Objects Pack](https://opengameart.org/content/low-poly-cc0-western-objects-pack) | Lucian Pavel | Gratis | CC0 | ZIP (2 MB) | 43 objek western, 8 tekstur, ringan untuk web |
| ✅ | [CC0 Old West Town](https://naivegoblin.itch.io/old-west-asset-pack) | NaiveGoblin | Gratis | CC0 | GLB (15 MB) | Bangunan kota dengan interior, kaktus. Masih prototipe |
| ❌ | [Voxel West pack](https://voxelempire.itch.io/west-pack) | VoxelGameAssets | Bayar seikhlasnya | Non-komersial saja | OBJ | 47 model: saloon, bank, hotel, kereta, kincir. Hadiah hackathon berupa uang, jadi hindari |
| ❌ | [Voxel West: Props](https://mstanimirov.itch.io/voxel-west-props) | mstanimirov | $1,99 | Komersial OK, tanpa atribusi | FBX, VOX, BLEND | 9 props: tengkorak, salib, kaktus, tong |
| ❌ | [Western Pack Low Poly](https://heartindiesel.itch.io/western-pack-low-poly) | Simon CO Studio | $4,99 | Tidak disebut | Unity | Gurun & tambang: rel, lentera, peti. Format Unity, kurang cocok untuk web |
| ❌ | [Retro Wild West Props](https://theretrorealms.itch.io/retro-wild-west-props) | The Retro Realms | £10 | Tidak disebut | ZIP 443 MB | 100+ props retro (gerobak, piano, roulette) |

## Karakter & kuda
| Status | Nama | Pembuat | Harga | Lisensi | Format | Isi |
|---|---|---|---|---|---|---|
| ✅ | [Amir Low-Poly Horses Pack](https://ahmedamirdev.itch.io/amir-low-poly-horses-pack) | Ahmed Amir | Gratis (pakai versi gratis 4 kuda saja; versi $4,99 tidak dipakai) | Personal & komersial | FBX, **GLTF** | Animasi idle, jalan, lari. **Pilihan utama untuk kuda** |
| ✅ | [Kenney Mini Characters](https://kenney.nl/assets/mini-characters) | Kenney | Gratis | CC0 | (GLB/FBX/OBJ khas Kenney) | Karakter mini beranimasi, bisa jadi NPC |
| ❌ | [Voxel West: Cowboys](https://mstanimirov.itch.io/voxel-west-cowboys) | mstanimirov | $8,99 | Komersial OK, tanpa atribusi | FBX, VOX, BLEND | 7 koboi rigged, 4 topi, pistol, 4 animasi (idle, tembak, tertembak, mati). Bagus untuk NPC buronan |
| ❌ | [Low poly western horse](https://sketchfab.com/3d-models/low-poly-western-horse-0995712a05a64d5b9b41ba3bda9da63a) | NHMLA | Gratis | CC BY-NC-SA (non-komersial) | Sketchfab | Rekonstruksi kuda purba, bukan kuda game. Lewati |

William dan semua NPC dibuat dari kode. Definisinya ada di `shadow-isle/app/src/world/toon/cast.ts`.

## Alam & medan
| Status | Nama | Pembuat | Harga | Lisensi | Isi |
|---|---|---|---|---|---|
| ✅ | [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | Kenney | Gratis | CC0 | 330 aset: pohon, batu, tebing, tanaman. Untuk ngarai & rawa |

## Musik & suara

> Daftar audio lengkap per adegan + kredit ada di `AUDIO.md` (5 Des 2026). Lisensi Umplix ternyata tidak tercantum formal, jadi tidak dipakai.
| Status | Nama | Pembuat | Lisensi | Isi |
|---|---|---|---|---|
| ❌ | [Wild West Music](https://opengameart.org/node/134201) | Umplix | Kredit tidak perlu (lisensi tidak ditulis eksplisit) | 3 lagu: Cowboy Theme, Desert Theme, Game Over (WAV/MP3) |
| ✅ | [Western](https://opengameart.org/content/western) | shalpin | CC-BY 3.0 (gratis, wajib kredit) | 37 detik suasana "sebelum duel". Pas untuk hitungan mundur duel |

Efek suara (tembakan, taji sepatu, kuda, cangkul): cari di freesound.org dengan filter lisensi CC0.

## Referensi game FHEVM (untuk belajar pola kode)
| Nama | Apa | Pola FHE yang bisa ditiru |
|---|---|---|
| [Crackd](https://community.zama.org/t/crackd-a-confidential-1v1-code-breaking-game-where-your-code-is-encrypted-on-chain-fhevm/4506) | Tebak kode 1v1, live di Sepolia | `FHE.eq`, `FHE.min`, `FHE.select`, hasil di-`allow` ke penebak lalu `userDecrypt`. Mirip mekanik gali + duel kita |
| [Cipher Mines](https://github.com/malikdevhunk/cipher-mines) | Minefield 5x5 terenkripsi (pesaing S5) | Stack lengkap: fhevm-hardhat-template + React/Vite + relayer-sdk, hosting GitHub Pages |
| [Deep Secret](https://github.com/agadape/deep-secret) | Game mancing multiplayer (pesaing S5) | Token ERC-7984 + server presence realtime terpisah |
| [Kryphochroma](https://community.zama.org/t/kryphochroma-a-card-game-with-hidden-hands-on-fhevm-season-5-confidential-gaming/4774) | Game kartu tangan tersembunyi (pesaing S5) | `FHE.randEuint16`, session key + EIP-712 tanpa popup wallet |
| [FHERPG](https://github.com/0xWhitmore/FHERPG) | Kuis on-chain terenkripsi | Skor terenkripsi `euint32`, ACL dasar |
| [FHEordle](https://www.zama.org/post/build-an-encrypted-wordle-game-onchain-using-fhe-and-zama-fhevm) | Wordle terenkripsi (2024) | Ide bitmask; API-nya versi lama (`TFHE.*`), jangan disalin langsung |

## Rekomendasi paket awal
1. Kota, properti, medan, dan tokoh: dari kode, tidak perlu aset.
2. Kalau butuh kuda: **Amir Horses** versi gratis.
3. Audio: lihat `AUDIO.md` (Kenney CC0, opengameart CC0/CC-BY, Freesound CC0).
4. Total biaya: Rp0.

Catatan teknis: aset FBX perlu dikonversi ke GLB (Blender atau `fbx2gltf`) supaya ringan di browser.
