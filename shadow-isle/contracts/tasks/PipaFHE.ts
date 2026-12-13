import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

/**
 * THP01 dari CLI (localhost atau Sepolia):
 *   npx hardhat --network sepolia pipa:alamat
 *   npx hardhat --network sepolia pipa:roll
 *   npx hardhat --network sepolia pipa:lihat
 *   npx hardhat --network sepolia pipa:tebak --angka 7
 *   npx hardhat --network sepolia pipa:verifikasi
 */

async function getPipa(hre: any, address?: string) {
  const d = address ? { address } : await hre.deployments.get("PipaFHE");
  const [signer] = await hre.ethers.getSigners();
  const pipa = await hre.ethers.getContractAt("PipaFHE", d.address);
  return { pipa, address: d.address as string, signer };
}

task("pipa:alamat", "Alamat PipaFHE yang ter-deploy").setAction(async (_a: TaskArguments, hre) => {
  const d = await hre.deployments.get("PipaFHE");
  console.log("PipaFHE:", d.address);
});

task("pipa:roll", "Panggil roll() → 2 angka acak terenkripsi")
  .addOptionalParam("address", "Alamat kontrak (opsional)")
  .setAction(async (args: TaskArguments, hre) => {
    const { pipa, signer } = await getPipa(hre, args.address);
    const tx = await pipa.connect(signer).roll();
    console.log("tx:", tx.hash);
    const rc = await tx.wait();
    console.log("status:", rc?.status, "gas:", rc?.gasUsed.toString());
  });

task("pipa:lihat", "userDecrypt secret + publicDecrypt publicRoll")
  .addOptionalParam("address", "Alamat kontrak (opsional)")
  .setAction(async (args: TaskArguments, hre) => {
    await hre.fhevm.initializeCLIApi();
    const { pipa, address, signer } = await getPipa(hre, args.address);
    const secretHandle = await pipa.getSecret(signer.address);
    const publicHandle = await pipa.getPublicRoll(signer.address);
    console.log("secret handle:", secretHandle);
    console.log("public handle:", publicHandle);
    const secret = await hre.fhevm.userDecryptEuint(FhevmType.euint8, secretHandle, address, signer);
    console.log("secret (user decryption):", secret.toString());
    const pub = await hre.fhevm.publicDecrypt([publicHandle]);
    console.log("publicRoll (public decryption):", String(pub.clearValues[publicHandle as `0x${string}`]));
  });

task("pipa:tebak", "Tebak secret dengan input terenkripsi")
  .addParam("angka", "Tebakan 0..15")
  .addOptionalParam("address", "Alamat kontrak (opsional)")
  .setAction(async (args: TaskArguments, hre) => {
    await hre.fhevm.initializeCLIApi();
    const { pipa, address, signer } = await getPipa(hre, args.address);
    const enc = await hre.fhevm.createEncryptedInput(address, signer.address).add8(Number(args.angka)).encrypt();
    const tx = await pipa.connect(signer).guess(enc.handles[0], enc.inputProof);
    console.log("tx:", tx.hash);
    await tx.wait();
    const hit = await hre.fhevm.userDecryptEbool(await pipa.getLastGuessHit(signer.address), address, signer);
    console.log("kena?", hit);
  });

task("pipa:verifikasi", "publicDecrypt publicRoll lalu verifikasi bukti KMS on-chain")
  .addOptionalParam("address", "Alamat kontrak (opsional)")
  .setAction(async (args: TaskArguments, hre) => {
    await hre.fhevm.initializeCLIApi();
    const { pipa, signer } = await getPipa(hre, args.address);
    const handle = await pipa.getPublicRoll(signer.address);
    const res = await hre.fhevm.publicDecrypt([handle]);
    const tx = await pipa.connect(signer).verifyPublicRoll(res.abiEncodedClearValues, res.decryptionProof);
    console.log("tx:", tx.hash);
    await tx.wait();
    console.log("terverifikasi:", await pipa.getVerifiedPublicRoll(signer.address));
  });
