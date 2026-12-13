# contracts/ (Hardhat + FHEVM)

Dibuat dari [`zama-ai/fhevm-hardhat-template`](https://github.com/zama-ai/fhevm-hardhat-template) (lisensi BSD-3-Clause-Clear, lihat `LICENSE`).

```bash
npm install
npm run compile
npm test                      # test mock FHEVM (tanpa Sepolia)
```

## Sepolia
Pakai **wallet khusus testnet**, jangan wallet utama.

```bash
npx hardhat vars set PRIVATE_KEY          # private key wallet testnet (atau: vars set MNEMONIC)
npx hardhat vars set SEPOLIA_RPC_URL      # opsional, default RPC publik gratis publicnode
npm run deploy:sepolia                     # deploy PipaFHE + GoldToken + ShadowIsleCase, catat alamatnya
# atau satu-satu: npx hardhat deploy --network sepolia --tags PipaFHE  (atau --tags ShadowIsle)

npx hardhat --network sepolia pipa:roll
npx hardhat --network sepolia pipa:lihat          # user decryption + public decryption
npx hardhat --network sepolia pipa:tebak --angka 7
npx hardhat --network sepolia pipa:verifikasi     # bukti KMS dicek on-chain
```
