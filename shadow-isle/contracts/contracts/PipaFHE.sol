// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title PipaFHE (THP01)
/// @notice Contract kecil untuk membuktikan pipa FHE end-to-end di Sepolia:
///         1. `roll()`      → 2 angka acak on-chain (FHE.randEuint8).
///                            `secret` hanya bisa didekripsi pemain (user decryption).
///                            `publicRoll` dibuka untuk semua (public decryption).
///         2. `guess()`     → input terenkripsi dari browser, dibandingkan dengan `secret`
///                            tanpa membuka keduanya. Hasil (ebool) hanya untuk pemain.
///         3. `verifyPublicRoll()` → hasil public decryption dari relayer dibawa kembali
///                            ke chain dan diverifikasi tanda tangan KMS-nya.
contract PipaFHE is ZamaEthereumConfig {
    /// @dev Rentang angka rahasia: 0..15 (upperBound wajib pangkat 2).
    uint8 public constant SECRET_RANGE = 16;
    /// @dev Rentang angka publik: 0..7 (seperti dadu 8 sisi).
    uint8 public constant PUBLIC_RANGE = 8;

    struct Round {
        euint8 secret; // hanya pemain + kontrak
        euint8 publicRoll; // publicly decryptable
        ebool lastGuessHit; // hasil tebakan terakhir, hanya pemain + kontrak
        uint8 verifiedPublicRoll; // nilai publicRoll setelah diverifikasi on-chain
        bool publicRollVerified;
        uint32 rolls;
    }

    mapping(address player => Round) private _rounds;

    event Rolled(address indexed player, bytes32 secretHandle, bytes32 publicRollHandle, uint32 rollNumber);
    event Guessed(address indexed player, bytes32 hitHandle);
    event PublicRollVerified(address indexed player, uint8 value);

    error NoRoundYet();
    error AlreadyVerified();

    /// @notice Buat angka rahasia + angka publik baru untuk pemanggil.
    function roll() external {
        Round storage r = _rounds[msg.sender];

        euint8 secret = FHE.randEuint8(SECRET_RANGE);
        FHE.allowThis(secret);
        FHE.allow(secret, msg.sender);

        euint8 publicRoll = FHE.randEuint8(PUBLIC_RANGE);
        FHE.allowThis(publicRoll);
        FHE.makePubliclyDecryptable(publicRoll);

        r.secret = secret;
        r.publicRoll = publicRoll;
        r.lastGuessHit = ebool.wrap(0);
        r.verifiedPublicRoll = 0;
        r.publicRollVerified = false;
        r.rolls += 1;

        emit Rolled(msg.sender, FHE.toBytes32(secret), FHE.toBytes32(publicRoll), r.rolls);
    }

    /// @notice Tebak angka rahasia dengan input terenkripsi dari browser.
    /// @param encryptedGuess handle input terenkripsi (dibuat relayer-sdk `createEncryptedInput().add8()`)
    /// @param inputProof bukti input dari relayer-sdk
    function guess(externalEuint8 encryptedGuess, bytes calldata inputProof) external {
        Round storage r = _rounds[msg.sender];
        if (!FHE.isInitialized(r.secret)) revert NoRoundYet();

        euint8 g = FHE.fromExternal(encryptedGuess, inputProof);
        ebool hit = FHE.eq(g, r.secret);
        FHE.allowThis(hit);
        FHE.allow(hit, msg.sender);
        r.lastGuessHit = hit;

        emit Guessed(msg.sender, FHE.toBytes32(hit));
    }

    /// @notice Bawa hasil public decryption kembali ke chain. Revert kalau bukti KMS palsu.
    /// @param abiEncodedClearValue `abiEncodedClearValues` dari `publicDecrypt` (abi.encode(uint8))
    /// @param decryptionProof `decryptionProof` dari `publicDecrypt`
    function verifyPublicRoll(bytes calldata abiEncodedClearValue, bytes calldata decryptionProof) external {
        Round storage r = _rounds[msg.sender];
        if (!FHE.isInitialized(r.publicRoll)) revert NoRoundYet();
        if (r.publicRollVerified) revert AlreadyVerified();

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(r.publicRoll);
        FHE.checkSignatures(handles, abiEncodedClearValue, decryptionProof);

        uint8 value = abi.decode(abiEncodedClearValue, (uint8));
        r.verifiedPublicRoll = value;
        r.publicRollVerified = true;

        emit PublicRollVerified(msg.sender, value);
    }

    // ---------- view ----------

    function getSecret(address player) external view returns (euint8) {
        return _rounds[player].secret;
    }

    function getPublicRoll(address player) external view returns (euint8) {
        return _rounds[player].publicRoll;
    }

    function getLastGuessHit(address player) external view returns (ebool) {
        return _rounds[player].lastGuessHit;
    }

    function getVerifiedPublicRoll(address player) external view returns (bool verified, uint8 value) {
        Round storage r = _rounds[player];
        return (r.publicRollVerified, r.verifiedPublicRoll);
    }

    function getRollCount(address player) external view returns (uint32) {
        return _rounds[player].rolls;
    }
}
