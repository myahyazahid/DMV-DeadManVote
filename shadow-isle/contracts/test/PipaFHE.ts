import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { PipaFHE, PipaFHE__factory } from "../types";

describe("PipaFHE (THP01)", function () {
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;
  let pipa: PipaFHE;
  let addr: string;

  before(async function () {
    [, alice, bob] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn("Test ini hanya jalan di mode mock");
      this.skip();
    }
    const factory = (await ethers.getContractFactory("PipaFHE")) as PipaFHE__factory;
    pipa = (await factory.deploy()) as PipaFHE;
    addr = await pipa.getAddress();
  });

  it("belum ada ronde: handle kosong, guess & verify revert", async function () {
    expect(await pipa.getSecret(alice.address)).to.eq(ethers.ZeroHash);
    const enc = await fhevm.createEncryptedInput(addr, alice.address).add8(3).encrypt();
    await expect(pipa.connect(alice).guess(enc.handles[0], enc.inputProof)).to.be.revertedWithCustomError(
      pipa,
      "NoRoundYet",
    );
    await expect(pipa.connect(alice).verifyPublicRoll("0x", "0x")).to.be.revertedWithCustomError(pipa, "NoRoundYet");
  });

  it("roll → pemain bisa userDecrypt secret (0..15), orang lain tidak", async function () {
    await (await pipa.connect(alice).roll()).wait();
    const handle = await pipa.getSecret(alice.address);
    expect(handle).to.not.eq(ethers.ZeroHash);

    const clear = await fhevm.userDecryptEuint(FhevmType.euint8, handle, addr, alice);
    expect(clear).to.be.gte(0n);
    expect(clear).to.be.lt(16n);

    let bobFailed = false;
    try {
      await fhevm.userDecryptEuint(FhevmType.euint8, handle, addr, bob);
    } catch {
      bobFailed = true;
    }
    expect(bobFailed, "bob tidak boleh bisa dekripsi secret alice").to.eq(true);
  });

  it("guess terenkripsi: tebakan benar → true, salah → false", async function () {
    await (await pipa.connect(alice).roll()).wait();
    const secret = Number(
      await fhevm.userDecryptEuint(FhevmType.euint8, await pipa.getSecret(alice.address), addr, alice),
    );

    const right = await fhevm.createEncryptedInput(addr, alice.address).add8(secret).encrypt();
    await (await pipa.connect(alice).guess(right.handles[0], right.inputProof)).wait();
    expect(await fhevm.userDecryptEbool(await pipa.getLastGuessHit(alice.address), addr, alice)).to.eq(true);

    const wrong = await fhevm
      .createEncryptedInput(addr, alice.address)
      .add8((secret + 1) % 16)
      .encrypt();
    await (await pipa.connect(alice).guess(wrong.handles[0], wrong.inputProof)).wait();
    expect(await fhevm.userDecryptEbool(await pipa.getLastGuessHit(alice.address), addr, alice)).to.eq(false);
  });

  it("publicRoll → public decrypt → verifikasi KMS on-chain", async function () {
    await (await pipa.connect(alice).roll()).wait();
    const handle = await pipa.getPublicRoll(alice.address);

    const res = await fhevm.publicDecrypt([handle]);
    const clear = res.clearValues[handle as `0x${string}`] as bigint;
    expect(clear).to.be.lt(8n);

    await expect(pipa.connect(alice).verifyPublicRoll(res.abiEncodedClearValues, res.decryptionProof))
      .to.emit(pipa, "PublicRollVerified")
      .withArgs(alice.address, clear);

    const [verified, value] = await pipa.getVerifiedPublicRoll(alice.address);
    expect(verified).to.eq(true);
    expect(value).to.eq(clear);

    await expect(
      pipa.connect(alice).verifyPublicRoll(res.abiEncodedClearValues, res.decryptionProof),
    ).to.be.revertedWithCustomError(pipa, "AlreadyVerified");
  });

  it("nilai publik palsu ditolak", async function () {
    await (await pipa.connect(alice).roll()).wait();
    const handle = await pipa.getPublicRoll(alice.address);
    const res = await fhevm.publicDecrypt([handle]);
    const real = res.clearValues[handle as `0x${string}`] as bigint;
    const forged = ethers.AbiCoder.defaultAbiCoder().encode(["uint8"], [(real + 1n) % 8n]);
    await expect(pipa.connect(alice).verifyPublicRoll(forged, res.decryptionProof)).to.be.reverted;
  });

  it("secret pemain lain tidak bisa didekripsi publik", async function () {
    await (await pipa.connect(alice).roll()).wait();
    let failed = false;
    try {
      await fhevm.publicDecrypt([await pipa.getSecret(alice.address)]);
    } catch {
      failed = true;
    }
    expect(failed).to.eq(true);
  });
});
