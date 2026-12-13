import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";
import { mkdirSync, writeFileSync } from "node:fs";

/**
 * THP07: mainkan SATU KASUS PENUH di jaringan asli dari CLI, catat lama & gas tiap transaksi.
 *   npx hardhat --network sepolia case:full
 * Hasil: tabel di terminal + reports/thp07-<waktu>.json (untuk hitung kapasitas faucet).
 */
task("case:full", "Mainkan satu kasus penuh (gali → duel → orang dalam → sogokan → vote → reveal)")
  .addOptionalParam("digs", "jumlah galian (1..12)", "6")
  .setAction(async (args: TaskArguments, hre) => {
    await hre.fhevm.initializeCLIApi();
    const { ethers, fhevm, deployments } = hre;
    const d = await deployments.get("ShadowIsleCase");
    const goldD = await deployments.get("GoldToken");
    const [signer] = await ethers.getSigners();
    const game = await ethers.getContractAt("ShadowIsleCase", d.address);
    const gold = await ethers.getContractAt("GoldToken", goldD.address);
    const addr = d.address;
    const rows: { step: string; tx: string; gas: string; txSec: number; decSec: number; note: string }[] = [];
    const feeData = await ethers.provider.getFeeData();
    console.log(`pemain ${signer.address} · kontrak ${addr}`);
    console.log(`saldo awal ${ethers.formatEther(await ethers.provider.getBalance(signer.address))} ETH`);

    const now = () => performance.now() / 1000;
    // RPC publik memakai banyak node yang tidak selalu sinkron: tepat setelah tx, sebagian node belum
    // melihat blok atau izin ACL barunya. Tx-nya sudah sukses, jadi cukup pembacaannya yang diulang.
    async function retry<T>(fn: () => Promise<T>, waitsMs = [2000, 4000, 8000, 12000]): Promise<T> {
      for (let i = 0; ; i++) {
        try {
          return await fn();
        } catch (e) {
          if (i >= waitsMs.length) throw e;
          console.log(
            `  baca/dekripsi gagal, coba lagi dalam ${waitsMs[i] / 1000}s (${(e as Error).message.slice(0, 80)})`,
          );
          await new Promise((r) => setTimeout(r, waitsMs[i]));
        }
      }
    }
    let lastBlock: number | undefined;
    async function step(name: string, send: () => Promise<any>, after?: () => Promise<string>) {
      const t0 = now();
      const tx = await send();
      const rc = await tx.wait();
      lastBlock = rc.blockNumber;
      const t1 = now();
      const note = after ? await after() : "";
      const t2 = now();
      rows.push({ step: name, tx: tx.hash, gas: rc.gasUsed.toString(), txSec: t1 - t0, decSec: t2 - t1, note });
      console.log(
        `${name.padEnd(22)} gas ${String(rc.gasUsed).padStart(9)}  tx ${(t1 - t0).toFixed(1)}s  dekripsi ${(t2 - t1).toFixed(1)}s  ${note}`,
      );
    }
    // dikunci ke blok tx terakhir supaya tidak terbaca keadaan sebelum tx
    const view = () => retry(() => game.getCase(signer.address, { blockTag: lastBlock ?? "latest" }));
    const u8 = async (h: string) =>
      Number(await retry(() => fhevm.userDecryptEuint(FhevmType.euint8, h, addr, signer)));
    const ub = (h: string) => retry(() => fhevm.userDecryptEbool(h, addr, signer));

    await step("startCase", () => game.startCase());

    const HINT = ["dingin", "hangat", "panas", "KETEMU"];
    const pattern = [
      [1, 1],
      [4, 1],
      [1, 4],
      [4, 4],
      [2, 2],
      [3, 3],
      [0, 5],
      [5, 0],
      [2, 5],
      [5, 2],
      [0, 2],
      [3, 0],
    ];
    const nDigs = Math.max(1, Math.min(12, Number(args.digs)));
    for (const [x, y] of pattern.slice(0, nDigs)) {
      await step(
        `dig(${x},${y})`,
        () => game.dig(x, y),
        async () => {
          const v = await view();
          return `petunjuk ${HINT[await u8(v.lastHint)]}, bukti ${await u8(v.evidence)}`;
        },
      );
    }

    for (let r = 0; r < 3; r++) {
      const move = Math.floor(Math.random() * 3);
      await step(
        `duelMove #${r + 1}`,
        async () => {
          const enc = await fhevm.createEncryptedInput(addr, signer.address).add8(move).encrypt();
          return game.duelMove(enc.handles[0], enc.inputProof);
        },
        async () => `hasil ${["seri", "menang", "kalah"][await u8((await view()).lastDuelResult)]}`,
      );
    }

    const nervous = [0, 0, 0, 0];
    for (let n = 0; n < 3; n++) {
      await step(`nightDeposit #${n + 1}`, () => game.nightDeposit());
      await step(
        `interrogate(${n})`,
        () => game.interrogate(n),
        async () => {
          const g = await ub((await view()).lastClue);
          if (g) nervous[n]++;
          return g ? "gelisah" : "tenang";
        },
      );
    }
    await step(
      "announceFund",
      () => game.announceFund(),
      async () => {
        const h = (await view()).fundOk;
        return `dana cukup? ${await retry(() => fhevm.publicDecryptEbool(h))}`;
      },
    );
    const suspect = nervous.indexOf(1) >= 0 ? nervous.indexOf(1) : 3;
    await step(
      `accuse(${suspect})`,
      () => game.accuse(suspect),
      async () => {
        const v = await view();
        return `benar? ${await ub(v.accuseCorrect)}, bukti ${await u8(v.evidence)}`;
      },
    );
    await step(
      "acceptBribe",
      () => game.acceptBribe(),
      async () => {
        const bal = await retry(() => gold.confidentialBalanceOf(signer.address, { blockTag: lastBlock ?? "latest" }));
        return `GOLD ${await retry(() => fhevm.userDecryptEuint(FhevmType.euint64, bal, goldD.address, signer))}`;
      },
    );

    let tally: Awaited<ReturnType<typeof fhevm.publicDecrypt>> | null = null;
    await step(
      "castVote(Maize)",
      async () => {
        const enc = await fhevm.createEncryptedInput(addr, signer.address).addBool(true).encrypt();
        return game.castVote(enc.handles[0], enc.inputProof);
      },
      async () => {
        const v = await view();
        tally = await retry(() => fhevm.publicDecrypt([v.maizeVotes, v.fatwellVotes]));
        return `Maize ${tally.clearValues[v.maizeVotes as `0x${string}`]} – Fatwell ${tally.clearValues[v.fatwellVotes as `0x${string}`]}`;
      },
    );
    await step("recordElection", () => game.recordElection(tally!.abiEncodedClearValues, tally!.decryptionProof));
    await step(
      "revealCase",
      () => game.revealCase(),
      async () => {
        const v = await view();
        const hs = [...v.evX, ...v.evY, ...v.npcMoves, v.moleIdx];
        const r = await retry(() => fhevm.publicDecrypt(hs));
        const val = (h: string) => r.clearValues[h as `0x${string}`];
        return `bukti di ${[0, 1, 2].map((i) => `(${val(v.evX[i])},${val(v.evY[i])})`).join(" ")}, Orang Dalam #${val(v.moleIdx)}`;
      },
    );

    const totalGas = rows.reduce((s, r) => s + BigInt(r.gas), 0n);
    const totalSec = rows.reduce((s, r) => s + r.txSec + r.decSec, 0);
    const price = feeData.gasPrice ?? 0n;
    console.log(`\nTOTAL: ${rows.length} tx, gas ${totalGas}, ${(totalSec / 60).toFixed(1)} menit`);
    console.log(
      `biaya @ gasPrice sekarang (${ethers.formatUnits(price, "gwei")} gwei): ${ethers.formatEther(totalGas * price)} ETH`,
    );
    console.log(`saldo akhir ${ethers.formatEther(await ethers.provider.getBalance(signer.address))} ETH`);
    mkdirSync("reports", { recursive: true });
    const file = `reports/thp07-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(
      file,
      JSON.stringify(
        {
          network: hre.network.name,
          contract: addr,
          player: signer.address,
          gasPriceWei: price.toString(),
          totalGas: totalGas.toString(),
          totalSec,
          rows,
        },
        null,
        2,
      ),
    );
    console.log(`laporan: ${file}`);
  });
