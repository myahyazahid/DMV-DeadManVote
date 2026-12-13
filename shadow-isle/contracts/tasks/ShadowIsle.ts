import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

/**
 * THP03: cek kontrak game di jaringan asli.
 *   npx hardhat --network sepolia case:alamat
 *   npx hardhat --network sepolia case:mulai
 *   npx hardhat --network sepolia case:status
 *   npx hardhat --network sepolia case:gali --x 2 --y 3
 */

async function getGame(hre: any) {
  const d = await hre.deployments.get("ShadowIsleCase");
  const [signer] = await hre.ethers.getSigners();
  const game = await hre.ethers.getContractAt("ShadowIsleCase", d.address);
  return { game, address: d.address as string, signer };
}

const PHASES = ["None", "Digging", "Nights", "Finale", "Voted", "Revealed"];

task("case:alamat", "Alamat GoldToken + ShadowIsleCase").setAction(async (_a: TaskArguments, hre) => {
  console.log("GoldToken:     ", (await hre.deployments.get("GoldToken")).address);
  console.log("ShadowIsleCase:", (await hre.deployments.get("ShadowIsleCase")).address);
});

task("case:mulai", "Panggil startCase()").setAction(async (_a: TaskArguments, hre) => {
  const { game, signer } = await getGame(hre);
  const t0 = Date.now();
  const tx = await game.connect(signer).startCase();
  console.log("tx:", tx.hash);
  const rc = await tx.wait();
  console.log(`status ${rc?.status}, gas ${rc?.gasUsed}, ${((Date.now() - t0) / 1000).toFixed(1)} dtk`);
});

task("case:status", "Tampilkan status kasus + bukti (user decryption)").setAction(async (_a: TaskArguments, hre) => {
  await hre.fhevm.initializeCLIApi();
  const { game, address, signer } = await getGame(hre);
  const v = await game.getCase(signer.address);
  console.log("pemain:", signer.address);
  console.log("kasus #", v.caseNumber.toString(), "fase:", PHASES[Number(v.phase)]);
  console.log(
    "galian:",
    v.digsUsed.toString(),
    "ronde duel:",
    v.duelRound.toString(),
    "malam:",
    v.nightsDone.toString(),
  );
  if (v.evidence !== hre.ethers.ZeroHash) {
    console.log("bukti:", (await hre.fhevm.userDecryptEuint(FhevmType.euint8, v.evidence, address, signer)).toString());
  }
  if (v.lastHint !== hre.ethers.ZeroHash) {
    console.log(
      "petunjuk terakhir:",
      (await hre.fhevm.userDecryptEuint(FhevmType.euint8, v.lastHint, address, signer)).toString(),
    );
  }
});

task("case:gali", "Gali satu petak dan buka petunjuknya")
  .addParam("x", "kolom 0..5")
  .addParam("y", "baris 0..5")
  .setAction(async (args: TaskArguments, hre) => {
    await hre.fhevm.initializeCLIApi();
    const { game, address, signer } = await getGame(hre);
    const tx = await game.connect(signer).dig(Number(args.x), Number(args.y));
    console.log("tx:", tx.hash);
    await tx.wait();
    const v = await game.getCase(signer.address);
    const hint = await hre.fhevm.userDecryptEuint(FhevmType.euint8, v.lastHint, address, signer);
    console.log("petunjuk:", ["dingin", "hangat", "panas", "KETEMU"][Number(hint)]);
  });
