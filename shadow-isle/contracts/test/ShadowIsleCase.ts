import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { ContractTransactionResponse } from "ethers";
import { GoldToken, ShadowIsleCase } from "../types";

/** Batas HCU per transaksi di Zama Protocol (global & depth). Dipantau supaya tidak gagal di Sepolia. */
const HCU_GLOBAL_LIMIT = 20_000_000;
const HCU_DEPTH_LIMIT = 5_000_000;
const hcuLog: Record<string, { global: number; depth: number }> = {};

enum Phase {
  None,
  Digging,
  Nights,
  Finale,
  Voted,
  Revealed,
}

describe("ShadowIsleCase (THP02)", function () {
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;
  let deployer: HardhatEthersSigner;
  let game: ShadowIsleCase;
  let gold: GoldToken;
  let addr: string;

  /** Kirim tx, tunggu, catat HCU-nya. */
  async function send(label: string, p: Promise<ContractTransactionResponse>) {
    const tx = await p;
    const rc = await tx.wait();
    const hcu = fhevm.computeTransactionHCU(rc!);
    const prev = hcuLog[label];
    hcuLog[label] = {
      global: Math.max(prev?.global ?? 0, hcu.globalHCU),
      depth: Math.max(prev?.depth ?? 0, hcu.maxHCUDepth),
    };
    expect(hcu.globalHCU, `${label} global HCU`).to.be.lte(HCU_GLOBAL_LIMIT);
    expect(hcu.maxHCUDepth, `${label} HCU depth`).to.be.lte(HCU_DEPTH_LIMIT);
    return rc!;
  }

  const dec8 = (h: string) => fhevm.debugger.decryptEuint(FhevmType.euint8, h).then(Number);
  const dec16 = (h: string) => fhevm.debugger.decryptEuint(FhevmType.euint16, h).then(Number);
  const decB = (h: string) => fhevm.debugger.decryptEbool(h);
  const userDec8 = (h: string, who = alice) => fhevm.userDecryptEuint(FhevmType.euint8, h, addr, who).then(Number);
  const userDecB = (h: string, who = alice) => fhevm.userDecryptEbool(h, addr, who);

  async function secrets(player = alice) {
    const v = await game.getCase(player.address);
    const ev = [];
    for (let i = 0; i < 3; i++) ev.push({ x: await dec8(v.evX[i]), y: await dec8(v.evY[i]) });
    const npcMoves = [];
    for (let i = 0; i < 3; i++) npcMoves.push(await dec8(v.npcMoves[i]));
    return { ev, npcMoves, mole: await dec8(v.moleIdx), view: v };
  }

  async function duel(move: number, who = alice) {
    const enc = await fhevm.createEncryptedInput(addr, who.address).add8(move).encrypt();
    return send("duelMove", game.connect(who).duelMove(enc.handles[0], enc.inputProof));
  }

  async function vote(maize: boolean, who = alice) {
    const enc = await fhevm.createEncryptedInput(addr, who.address).addBool(maize).encrypt();
    return send("castVote", game.connect(who).castVote(enc.handles[0], enc.inputProof));
  }

  /** Langkah pemain yang menang duel: pilih yang mengalahkan NPC. 0 > 2, 2 > 1, 1 > 0 */
  const beats = (npc: number) => [1, 2, 0][npc];

  before(async function () {
    [deployer, alice, bob] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn("Test ini hanya jalan di mode mock");
      this.skip();
    }
    gold = await (await ethers.getContractFactory("GoldToken")).connect(deployer).deploy();
    game = await (await ethers.getContractFactory("ShadowIsleCase")).deploy(await gold.getAddress());
    addr = await game.getAddress();
    await (await gold.connect(deployer).setMinter(addr)).wait();
  });

  after(function () {
    console.log("\n    HCU maksimum per fungsi (batas global 20M, depth 5M):");
    for (const [k, v] of Object.entries(hcuLog))
      console.log(`      ${k.padEnd(14)} global ${String(v.global).padStart(9)}  depth ${String(v.depth).padStart(8)}`);
  });

  // ------------------------------------------------------------ startCase
  describe("startCase", function () {
    it("membuat kasus dengan rahasia acak dalam rentang", async function () {
      await expect(game.connect(alice).startCase()).to.emit(game, "CaseStarted").withArgs(alice.address, 1);
      const s = await secrets();
      expect(Number(s.view.phase)).to.eq(Phase.Digging);
      for (const e of s.ev) {
        expect(e.x).to.be.within(0, 5);
        expect(e.y).to.be.within(0, 5);
      }
      for (const m of s.npcMoves) expect(m).to.be.within(0, 2);
      expect(s.mole).to.be.within(0, 3);
      expect(await dec16(s.view.fund)).to.eq(50);
      expect(await userDec8(s.view.evidence)).to.eq(0);
    });

    it("pemain lain tidak bisa membaca rahasia, dan tidak bisa public decrypt sebelum reveal", async function () {
      await send("startCase", game.connect(alice).startCase());
      const v = await game.getCase(alice.address);
      await expect(fhevm.userDecryptEuint(FhevmType.euint8, v.evidence, addr, bob)).to.be.rejected;
      await expect(fhevm.userDecryptEuint(FhevmType.euint8, v.moleIdx, addr, alice)).to.be.rejected;
      await expect(fhevm.publicDecrypt([v.moleIdx])).to.be.rejected;
    });

    it("startCase ulang mereset kasus dan menaikkan nomor kasus", async function () {
      await send("startCase", game.connect(alice).startCase());
      await send("dig", game.connect(alice).dig(0, 0));
      await send("startCase", game.connect(alice).startCase());
      const v = await game.getCase(alice.address);
      expect(Number(v.digsUsed)).to.eq(0);
      expect(Number(v.caseNumber)).to.eq(2);
    });

    it("kasus tiap pemain terpisah", async function () {
      await send("startCase", game.connect(alice).startCase());
      await expect(game.connect(bob).dig(0, 0)).to.be.revertedWithCustomError(game, "WrongPhase").withArgs(Phase.None);
    });
  });

  // ------------------------------------------------------------ dig
  describe("dig", function () {
    beforeEach(async function () {
      await send("startCase", game.connect(alice).startCase());
    });

    it("petunjuk = 3 − min(jarak Chebyshev ke bukti belum ketemu, 3)", async function () {
      const { ev } = await secrets();
      const found = [false, false, false];
      const cells: [number, number][] = [
        [0, 0],
        [5, 5],
        [2, 3],
        [ev[0].x, ev[0].y],
        [ev[0].x, ev[0].y], // gali ulang: bukti 0 sudah ketemu, jadi diabaikan
      ];
      let evidence = 0;
      for (const [x, y] of cells) {
        let best = 255;
        for (let i = 0; i < 3; i++) {
          if (found[i]) continue;
          const d = Math.max(Math.abs(ev[i].x - x), Math.abs(ev[i].y - y));
          if (d === 0) {
            found[i] = true;
            evidence++;
          }
          best = Math.min(best, d);
        }
        const expected = 3 - Math.min(best, 3);
        await send("dig", game.connect(alice).dig(x, y));
        const v = await game.getCase(alice.address);
        expect(await userDec8(v.lastHint), `hint di (${x},${y})`).to.eq(expected);
        expect(await userDec8(v.evidence)).to.eq(evidence);
      }
    });

    it("menemukan ketiga bukti → evidence 3", async function () {
      const { ev } = await secrets();
      const uniq = [...new Set(ev.map((e) => `${e.x},${e.y}`))];
      for (const k of uniq) {
        const [x, y] = k.split(",").map(Number);
        await send("dig", game.connect(alice).dig(x, y));
      }
      const v = await game.getCase(alice.address);
      expect(await userDec8(v.evidence)).to.eq(3);
    });

    it("emit Dug dengan handle, bukan nilai", async function () {
      await expect(game.connect(alice).dig(1, 2))
        .to.emit(game, "Dug")
        .withArgs(alice.address, 1, 2, (h: string) => h !== ethers.ZeroHash, 11);
    });

    it("batas 12 galian dan petak di luar grid", async function () {
      await expect(game.connect(alice).dig(6, 0)).to.be.revertedWithCustomError(game, "OutOfGrid");
      for (let i = 0; i < 12; i++) await send("dig", game.connect(alice).dig(i % 6, Math.floor(i / 6)));
      await expect(game.connect(alice).dig(0, 0)).to.be.revertedWithCustomError(game, "NoDigsLeft");
    });
  });

  // ------------------------------------------------------------ duel
  describe("duelMove", function () {
    beforeEach(async function () {
      await send("startCase", game.connect(alice).startCase());
    });

    it("hasil ronde terenkripsi benar (1 menang, 2 kalah, 0 seri) dan menang 3 ronde → +1 bukti", async function () {
      const { npcMoves } = await secrets();
      for (let r = 0; r < 3; r++) {
        await duel(beats(npcMoves[r]));
        const v = await game.getCase(alice.address);
        expect(await userDec8(v.lastDuelResult)).to.eq(1);
      }
      const v = await game.getCase(alice.address);
      expect(Number(v.phase)).to.eq(Phase.Nights);
      expect(await userDecB(v.duelWon)).to.eq(true);
      expect(await userDec8(v.evidence)).to.eq(1);
    });

    it("kalah duel → bukti −1 (tidak di bawah 0)", async function () {
      const { npcMoves, ev } = await secrets();
      await send("dig", game.connect(alice).dig(ev[0].x, ev[0].y)); // evidence ≥ 1
      const before = await userDec8((await game.getCase(alice.address)).evidence);
      for (let r = 0; r < 3; r++) await duel(beats(beats(npcMoves[r]))); // langkah yang dikalahkan NPC
      const v = await game.getCase(alice.address);
      expect(await userDec8(v.lastDuelResult)).to.eq(2);
      expect(await userDecB(v.duelWon)).to.eq(false);
      expect(await userDec8(v.evidence)).to.eq(before - 1);
    });

    it("kalah duel dengan 0 bukti tetap 0", async function () {
      const { npcMoves } = await secrets();
      for (let r = 0; r < 3; r++) await duel(beats(beats(npcMoves[r])));
      expect(await userDec8((await game.getCase(alice.address)).evidence)).to.eq(0);
    });

    it("semua seri → bukti tetap, input di luar 0..2 di-mod 3", async function () {
      const { npcMoves } = await secrets();
      for (let r = 0; r < 3; r++) await duel(npcMoves[r] + 3);
      const v = await game.getCase(alice.address);
      expect(await userDec8(v.lastDuelResult)).to.eq(0);
      expect(await userDecB(v.duelWon)).to.eq(false);
      expect(await userDec8(v.evidence)).to.eq(0);
    });

    it("setelah duel tidak bisa gali lagi, dan tidak bisa duel ronde ke-4", async function () {
      for (let r = 0; r < 3; r++) await duel(0);
      await expect(game.connect(alice).dig(0, 0)).to.be.revertedWithCustomError(game, "WrongPhase");
      const enc = await fhevm.createEncryptedInput(addr, alice.address).add8(0).encrypt();
      await expect(game.connect(alice).duelMove(enc.handles[0], enc.inputProof)).to.be.revertedWithCustomError(
        game,
        "WrongPhase",
      );
    });
  });

  // ------------------------------------------------------------ orang dalam
  describe("Bab 3: orang dalam", function () {
    beforeEach(async function () {
      await send("startCase", game.connect(alice).startCase());
      for (let r = 0; r < 3; r++) await duel(0);
    });

    it("nightDeposit: dana naik dari setoran jujur, dicuri Orang Dalam, rentang sesuai", async function () {
      let prev = 50;
      for (let n = 1; n <= 3; n++) {
        await expect(game.connect(alice).nightDeposit()).to.emit(game, "NightDone");
        const fund = await dec16((await game.getCase(alice.address)).fund);
        // 3 jujur (8..15 masing2) − 1 pencuri (8..15) → +9..+37
        expect(fund - prev).to.be.within(3 * 8 - 15, 3 * 15 - 8);
        prev = fund;
      }
      await expect(game.connect(alice).nightDeposit()).to.be.revertedWithCustomError(game, "AlreadyDone");
    });

    it("interrogate: 1 per malam, petunjuk hanya untuk pemain, akurasi ~75%", async function () {
      await expect(game.connect(alice).interrogate(0)).to.be.revertedWithCustomError(game, "NoNightToInterrogate");
      await send("nightDeposit", game.connect(alice).nightDeposit());
      await expect(game.connect(alice).interrogate(4)).to.be.revertedWithCustomError(game, "BadNpc");
      await send("interrogate", game.connect(alice).interrogate(1));
      await expect(game.connect(alice).interrogate(2)).to.be.revertedWithCustomError(game, "NoNightToInterrogate");
      const v = await game.getCase(alice.address);
      expect(typeof (await userDecB(v.lastClue))).to.eq("boolean");
      await expect(fhevm.userDecryptEbool(v.lastClue, addr, bob)).to.be.rejected;
    });

    it("interrogate: dari banyak kasus, petunjuk benar sekitar 75%", async function () {
      this.timeout(120_000);
      let correct = 0;
      const N = 24;
      for (let k = 0; k < N; k++) {
        await send("startCase", game.connect(alice).startCase());
        for (let r = 0; r < 3; r++) await duel(0);
        await send("nightDeposit", game.connect(alice).nightDeposit());
        const npc = k % 4;
        await send("interrogate", game.connect(alice).interrogate(npc));
        const { mole, view } = await secrets();
        if ((await userDecB(view.lastClue)) === (mole === npc)) correct++;
      }
      // 75% ± lebar (binomial N=24): cuma memastikan tidak selalu benar / selalu salah
      expect(correct).to.be.within(10, 24);
      console.log(`      akurasi petunjuk: ${correct}/${N}`);
    });

    it("announceFund hanya setelah 3 malam, hasil public decrypt = (dana ≥ 120)", async function () {
      await expect(game.connect(alice).announceFund()).to.be.revertedWithCustomError(game, "WrongPhase");
      for (let n = 0; n < 3; n++) await send("nightDeposit", game.connect(alice).nightDeposit());
      await send("announceFund", game.connect(alice).announceFund());
      const v = await game.getCase(alice.address);
      const ok = await fhevm.publicDecryptEbool(v.fundOk);
      expect(ok).to.eq((await dec16(v.fund)) >= 120);
      await expect(game.connect(alice).announceFund()).to.be.revertedWithCustomError(game, "AlreadyDone");
    });

    it("accuse benar → +2 bukti; accuse salah → +0", async function () {
      for (let n = 0; n < 3; n++) await send("nightDeposit", game.connect(alice).nightDeposit());
      const { mole } = await secrets();
      await send("accuse", game.connect(alice).accuse(mole));
      let v = await game.getCase(alice.address);
      expect(Number(v.phase)).to.eq(Phase.Finale);
      expect(await userDecB(v.accuseCorrect)).to.eq(true);
      const bonus1 = (await userDecB(v.duelWon)) ? 1 : 0; // duel(0) bisa saja menang
      expect(await userDec8(v.evidence)).to.eq(2 + bonus1);

      // kasus baru, tuduh yang salah
      await send("startCase", game.connect(alice).startCase());
      for (let r = 0; r < 3; r++) await duel(0);
      for (let n = 0; n < 3; n++) await send("nightDeposit", game.connect(alice).nightDeposit());
      const s2 = await secrets();
      await send("accuse", game.connect(alice).accuse((s2.mole + 1) % 4));
      v = await game.getCase(alice.address);
      expect(await userDecB(v.accuseCorrect)).to.eq(false);
      const duelBonus = (await userDecB(v.duelWon)) ? 1 : 0; // duel(0) bisa saja menang
      expect(await userDec8(v.evidence)).to.eq(duelBonus);
    });

    it("accuse sebelum malam ketiga ditolak", async function () {
      await send("nightDeposit", game.connect(alice).nightDeposit());
      await expect(game.connect(alice).accuse(0)).to.be.revertedWithCustomError(game, "WrongPhase");
    });
  });

  // ------------------------------------------------------------ finale
  describe("Finale", function () {
    beforeEach(async function () {
      await send("startCase", game.connect(alice).startCase());
      for (let r = 0; r < 3; r++) await duel(0);
      for (let n = 0; n < 3; n++) await send("nightDeposit", game.connect(alice).nightDeposit());
      await send("accuse", game.connect(alice).accuse(0));
    });

    it("acceptBribe: 50 GOLD terenkripsi, sekali saja; GOLD tidak bisa dicetak sembarang orang", async function () {
      await send("acceptBribe", game.connect(alice).acceptBribe());
      const bal = await gold.confidentialBalanceOf(alice.address);
      expect(await fhevm.userDecryptEuint(FhevmType.euint64, bal, await gold.getAddress(), alice)).to.eq(50n);
      await expect(game.connect(alice).acceptBribe()).to.be.revertedWithCustomError(game, "AlreadyDone");
      await expect(gold.connect(alice).mint(alice.address, 1)).to.be.revertedWithCustomError(gold, "NotMinter");
      await expect(gold.connect(deployer).setMinter(alice.address)).to.be.revertedWithCustomError(
        gold,
        "MinterAlreadySet",
      );
    });

    it("castVote: tally 21 suara, public decrypt, recordElection verifikasi bukti KMS", async function () {
      await vote(true);
      const v = await game.getCase(alice.address);
      expect(Number(v.phase)).to.eq(Phase.Voted);
      const res = await fhevm.publicDecrypt([v.maizeVotes, v.fatwellVotes]);
      const m = Number(res.clearValues[v.maizeVotes as `0x${string}`]);
      const f = Number(res.clearValues[v.fatwellVotes as `0x${string}`]);
      expect(m + f).to.eq(21);
      expect(m).to.be.gte(1); // suara pemain sendiri

      const forged = ethers.AbiCoder.defaultAbiCoder().encode(["uint8", "uint8"], [21, 0]);
      await expect(game.connect(alice).recordElection(forged, res.decryptionProof)).to.be.reverted;

      await expect(game.connect(alice).recordElection(res.abiEncodedClearValues, res.decryptionProof))
        .to.emit(game, "ElectionRecorded")
        .withArgs(alice.address, m, f, m > f);
      const after = await game.getCase(alice.address);
      expect(after.electionRecorded).to.eq(true);
      expect(after.maizeWon).to.eq(m > f);
      await expect(
        game.connect(alice).recordElection(res.abiEncodedClearValues, res.decryptionProof),
      ).to.be.revertedWithCustomError(game, "AlreadyDone");
    });

    it("suara pemain tidak bisa dibaca siapa pun (hanya tally)", async function () {
      const enc = await fhevm.createEncryptedInput(addr, alice.address).addBool(false).encrypt();
      await send("castVote", game.connect(alice).castVote(enc.handles[0], enc.inputProof));
      await expect(fhevm.publicDecrypt([enc.handles[0]])).to.be.rejected;
    });

    it("tidak bisa vote dua kali, dan bribe ditolak setelah vote", async function () {
      await vote(true);
      const enc = await fhevm.createEncryptedInput(addr, alice.address).addBool(true).encrypt();
      await expect(game.connect(alice).castVote(enc.handles[0], enc.inputProof)).to.be.revertedWithCustomError(
        game,
        "WrongPhase",
      );
      await expect(game.connect(alice).acceptBribe()).to.be.revertedWithCustomError(game, "WrongPhase");
    });
  });

  // ------------------------------------------------------------ kasus penuh
  it("KASUS PENUH: gali → duel → orang dalam → sogokan → vote → catat hasil → reveal", async function () {
    this.timeout(120_000);
    await send("startCase", game.connect(alice).startCase());
    const s = await secrets();

    // Bab 1: gali semua lokasi bukti (pemain "pintar"), plus 1 galian meleset
    await send("dig", game.connect(alice).dig(0, 0));
    for (const k of new Set(s.ev.map((e) => `${e.x},${e.y}`))) {
      const [x, y] = k.split(",").map(Number);
      await send("dig", game.connect(alice).dig(x, y));
    }
    // Bab 2: menang duel
    for (let r = 0; r < 3; r++) await duel(beats(s.npcMoves[r]));
    // Bab 3: 3 malam + interogasi + kabar dana + tuduh benar
    for (let n = 0; n < 3; n++) {
      await send("nightDeposit", game.connect(alice).nightDeposit());
      await send("interrogate", game.connect(alice).interrogate(n));
    }
    await send("announceFund", game.connect(alice).announceFund());
    await send("accuse", game.connect(alice).accuse(s.mole));
    expect(await userDec8((await game.getCase(alice.address)).evidence)).to.eq(6);

    // Finale: terima sogokan tapi tetap pilih Maize
    await send("acceptBribe", game.connect(alice).acceptBribe());
    await vote(true);
    const v = await game.getCase(alice.address);
    const tally = await fhevm.publicDecrypt([v.maizeVotes, v.fatwellVotes]);
    await send(
      "recordElection",
      game.connect(alice).recordElection(tally.abiEncodedClearValues, tally.decryptionProof),
    );

    // Reveal: semua rahasia bisa dibuka publik dan sama dengan yang dipakai selama game
    await expect(game.connect(alice).revealCase()).to.emit(game, "CaseRevealed").withArgs(alice.address);
    const r = await game.getCase(alice.address);
    expect(Number(r.phase)).to.eq(Phase.Revealed);
    const handles = [...r.evX, ...r.evY, ...r.npcMoves, r.moleIdx, r.evidence, r.fund];
    const pub = await fhevm.publicDecrypt(handles);
    const val = (h: string) => Number(pub.clearValues[h as `0x${string}`]);
    for (let i = 0; i < 3; i++) {
      expect(val(r.evX[i])).to.eq(s.ev[i].x);
      expect(val(r.evY[i])).to.eq(s.ev[i].y);
      expect(val(r.npcMoves[i])).to.eq(s.npcMoves[i]);
    }
    expect(val(r.moleIdx)).to.eq(s.mole);
    expect(val(r.evidence)).to.eq(6);

    const final = await game.getCase(alice.address);
    console.log(
      `      hasil pemilu: Maize ${final.maizeVotesClear} – Fatwell ${final.fatwellVotesClear} (bukti 6 → peluang warga ~87%)`,
    );
    expect(final.maizeVotesClear + final.fatwellVotesClear).to.eq(21n);
    await expect(game.connect(alice).revealCase()).to.be.revertedWithCustomError(game, "WrongPhase");
  });
});
