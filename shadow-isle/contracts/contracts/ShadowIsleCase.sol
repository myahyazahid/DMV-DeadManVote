// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint8, euint16, euint64, externalEbool, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {GoldToken} from "./GoldToken.sol";

/// @title ShadowIsleCase
/// @notice Satu kasus detektif per pemain. Semua rahasia (lokasi bukti, pilihan duel NPC,
///         siapa Orang Dalam, suara pemilu) dibuat acak on-chain dan disimpan terenkripsi.
///         Urutan main: startCase → dig ×≤12 → duelMove ×3 → (nightDeposit + interrogate) ×3
///         → announceFund (opsional) → accuse → acceptBribe (opsional) → castVote
///         → recordElection / revealCase.
/// @dev Tidak ada branching di ciphertext: semua keputusan rahasia pakai FHE.select.
///      Pemilik kasus = msg.sender (pemain atau burner wallet-nya).
contract ShadowIsleCase is ZamaEthereumConfig {
    // ---------------------------------------------------------------- konstanta game
    uint8 public constant GRID = 6; // Old Ruby Mine 6×6
    uint8 public constant EVIDENCE_COUNT = 3;
    uint8 public constant MAX_DIGS = 12;
    uint8 public constant DUEL_ROUNDS = 3;
    uint8 public constant NPC_COUNT = 4; // 0 Rusty, 1 Ruby, 2 Pebble, 3 Tibbs
    uint8 public constant NIGHTS = 3;
    uint16 public constant FUND_START = 50;
    uint16 public constant FUND_TARGET = 120;
    uint8 public constant CITIZENS = 20;
    uint64 public constant BRIBE_GOLD = 50;

    /// @dev Duel: 0 = Tembak, 1 = Menghindar, 2 = Isi Peluru.
    ///      Tembak > Isi Peluru, Isi Peluru > Menghindar, Menghindar > Tembak.
    ///      diff = (p + 3 - n) % 3 → 0 seri, 1 pemain menang, 2 NPC menang.
    uint8 private constant DUEL_WIN = 1;
    uint8 private constant DUEL_LOSE = 2;

    enum Phase {
        None,
        Digging,
        Nights, // setelah duel selesai
        Finale, // setelah menuduh
        Voted,
        Revealed
    }

    struct Case {
        Phase phase;
        uint32 caseNumber;
        uint8 digsUsed;
        uint8 duelRound;
        uint8 nightsDone;
        uint8 interrogations;
        bool fundAnnounced;
        bool bribeTaken;
        bool electionRecorded;
        bool maizeWon;
        uint8 maizeVotesClear;
        uint8 fatwellVotesClear;
        // Bab 1
        euint8[3] evX;
        euint8[3] evY;
        ebool[3] evFound;
        euint8 evidence;
        euint8 lastHint;
        // Bab 2
        euint8[3] npcMoves;
        euint8 playerWins;
        euint8 npcWins;
        euint8 lastDuelResult;
        ebool duelWon;
        // Bab 3
        euint8 moleIdx;
        euint16 fund;
        ebool fundOk;
        ebool lastClue;
        ebool accuseCorrect;
        // Finale
        euint8 maizeVotes;
        euint8 fatwellVotes;
    }

    /// @notice Handle ciphertext untuk panel Mata Juri.
    struct CaseView {
        Phase phase;
        uint32 caseNumber;
        uint8 digsUsed;
        uint8 duelRound;
        uint8 nightsDone;
        uint8 interrogations;
        bool fundAnnounced;
        bool bribeTaken;
        bool electionRecorded;
        bool maizeWon;
        uint8 maizeVotesClear;
        uint8 fatwellVotesClear;
        bytes32[3] evX;
        bytes32[3] evY;
        bytes32 evidence;
        bytes32 lastHint;
        bytes32[3] npcMoves;
        bytes32 lastDuelResult;
        bytes32 duelWon;
        bytes32 moleIdx;
        bytes32 fund;
        bytes32 fundOk;
        bytes32 lastClue;
        bytes32 accuseCorrect;
        bytes32 maizeVotes;
        bytes32 fatwellVotes;
    }

    GoldToken public immutable gold;
    uint32 public totalCases;
    mapping(address player => Case) private _cases;

    // ---------------------------------------------------------------- event (handle saja, tanpa nilai)
    event CaseStarted(address indexed player, uint32 caseNumber);
    event Dug(address indexed player, uint8 x, uint8 y, bytes32 hintHandle, uint8 digsLeft);
    event DuelRound(address indexed player, uint8 round, bytes32 resultHandle);
    event NightDone(address indexed player, uint8 night, bytes32 fundHandle);
    event Interrogated(address indexed player, uint8 npc, bytes32 clueHandle);
    event FundAnnounced(address indexed player, bytes32 fundOkHandle);
    event Accused(address indexed player, uint8 npc, bytes32 correctHandle);
    event BribeAccepted(address indexed player, bytes32 amountHandle);
    event VoteCast(address indexed player, bytes32 maizeHandle, bytes32 fatwellHandle);
    event ElectionRecorded(address indexed player, uint8 maizeVotes, uint8 fatwellVotes, bool maizeWon);
    event CaseRevealed(address indexed player);

    // ---------------------------------------------------------------- error
    error WrongPhase(Phase current);
    error OutOfGrid();
    error NoDigsLeft();
    error BadNpc();
    error NoNightToInterrogate();
    error AlreadyDone();

    constructor(GoldToken gold_) {
        gold = gold_;
    }

    modifier inPhase(Phase p) {
        Phase cur = _cases[msg.sender].phase;
        if (cur != p) revert WrongPhase(cur);
        _;
    }

    // ================================================================ mulai
    /// @notice Mulai kasus baru (menimpa kasus lama). Semua acak dibuat sekarang.
    function startCase() external {
        delete _cases[msg.sender];
        Case storage c = _cases[msg.sender];

        for (uint256 i = 0; i < EVIDENCE_COUNT; ++i) {
            // randEuint8() 0..255, % 6 → bias kecil (256 = 42·6 + 4), cukup untuk game.
            c.evX[i] = _keep(FHE.rem(FHE.randEuint8(), GRID));
            c.evY[i] = _keep(FHE.rem(FHE.randEuint8(), GRID));
            c.evFound[i] = _keepB(FHE.asEbool(false));
            c.npcMoves[i] = _keep(FHE.rem(FHE.randEuint8(), 3));
        }
        c.moleIdx = _keep(FHE.randEuint8(NPC_COUNT)); // 0..3, tanpa bias
        c.evidence = _keepFor(FHE.asEuint8(0), msg.sender);
        c.playerWins = _keep(FHE.asEuint8(0));
        c.npcWins = _keep(FHE.asEuint8(0));
        c.fund = FHE.asEuint16(FUND_START);
        FHE.allowThis(c.fund);

        c.phase = Phase.Digging;
        c.caseNumber = ++totalCases;
        emit CaseStarted(msg.sender, c.caseNumber);
    }

    // ================================================================ Bab 1: gali
    /// @notice Gali petak (x, y). Petunjuk terenkripsi untuk bukti terdekat yang belum ketemu:
    ///         3 ketemu, 2 panas (jarak 1), 1 hangat (jarak 2), 0 dingin. Jarak = Chebyshev.
    /// @param x kolom 0..5
    /// @param y baris 0..5
    function dig(uint8 x, uint8 y) external inPhase(Phase.Digging) {
        if (x >= GRID || y >= GRID) revert OutOfGrid();
        Case storage c = _cases[msg.sender];
        if (c.digsUsed >= MAX_DIGS) revert NoDigsLeft();

        euint8 best = FHE.asEuint8(255);
        euint8 evidence = c.evidence;
        for (uint256 i = 0; i < EVIDENCE_COUNT; ++i) {
            euint8 d = FHE.max(_absDiff(c.evX[i], x), _absDiff(c.evY[i], y));
            // bukti yang sudah ketemu diabaikan
            d = FHE.select(c.evFound[i], FHE.asEuint8(255), d);
            ebool hitNow = FHE.eq(d, 0);
            c.evFound[i] = _keepB(FHE.or(c.evFound[i], hitNow));
            evidence = FHE.add(evidence, FHE.asEuint8(hitNow));
            best = FHE.min(best, d);
        }
        c.evidence = _keepFor(evidence, msg.sender);
        euint8 hint = _keepFor(FHE.sub(3, FHE.min(best, 3)), msg.sender);
        c.lastHint = hint;
        c.digsUsed += 1;

        emit Dug(msg.sender, x, y, FHE.toBytes32(hint), MAX_DIGS - c.digsUsed);
    }

    // ================================================================ Bab 2: duel
    /// @notice Satu ronde duel melawan Sheriff Rusty. Pilihan NPC sudah terkunci sejak startCase.
    ///         Ronde pertama sekaligus mengakhiri fase gali.
    /// @param encMove pilihan terenkripsi 0 Tembak / 1 Menghindar / 2 Isi Peluru (di luar itu di-mod 3)
    /// @param inputProof bukti input relayer-sdk
    function duelMove(externalEuint8 encMove, bytes calldata inputProof) external inPhase(Phase.Digging) {
        Case storage c = _cases[msg.sender];
        uint8 round = c.duelRound;

        euint8 p = FHE.rem(FHE.fromExternal(encMove, inputProof), 3);
        euint8 diff = FHE.rem(FHE.sub(FHE.add(p, 3), c.npcMoves[round]), 3);
        c.playerWins = _keep(FHE.add(c.playerWins, FHE.asEuint8(FHE.eq(diff, DUEL_WIN))));
        c.npcWins = _keep(FHE.add(c.npcWins, FHE.asEuint8(FHE.eq(diff, DUEL_LOSE))));
        c.lastDuelResult = _keepFor(diff, msg.sender);
        c.duelRound = round + 1;

        if (c.duelRound == DUEL_ROUNDS) {
            ebool won = FHE.gt(c.playerWins, c.npcWins);
            ebool lost = FHE.gt(c.npcWins, c.playerWins);
            euint8 ev = FHE.add(c.evidence, FHE.asEuint8(won));
            ev = FHE.sub(ev, FHE.asEuint8(FHE.and(lost, FHE.gt(ev, 0)))); // kalah: -1, minimal 0
            c.evidence = _keepFor(ev, msg.sender);
            c.duelWon = _keepBFor(won, msg.sender);
            c.phase = Phase.Nights;
        }
        emit DuelRound(msg.sender, round + 1, FHE.toBytes32(diff));
    }

    // ================================================================ Bab 3: orang dalam
    /// @notice Satu malam: keempat NPC menyetor ke Dana Kampanye Jujur. Orang Dalam diam-diam mencuri.
    ///         Transaksinya identik untuk semua NPC; dari luar tidak kelihatan siapa yang mencuri.
    function nightDeposit() external inPhase(Phase.Nights) {
        Case storage c = _cases[msg.sender];
        if (c.nightsDone >= NIGHTS) revert AlreadyDone();

        euint8 mole = c.moleIdx;
        euint16 deposits = FHE.asEuint16(0);
        euint16 stolen = FHE.asEuint16(0);
        euint8 zero = FHE.asEuint8(0);
        for (uint8 i = 0; i < NPC_COUNT; ++i) {
            euint8 amt = FHE.add(FHE.randEuint8(8), 8); // 8..15
            ebool isMole = FHE.eq(mole, i);
            deposits = FHE.add(deposits, FHE.asEuint16(FHE.select(isMole, zero, amt)));
            stolen = FHE.add(stolen, FHE.asEuint16(FHE.select(isMole, amt, zero)));
        }
        // dana minimal 50 + 3·(3·8 − 15) > 0, jadi tidak underflow
        c.fund = FHE.sub(FHE.add(c.fund, deposits), stolen);
        FHE.allowThis(c.fund);
        c.nightsDone += 1;

        emit NightDone(msg.sender, c.nightsDone, FHE.toBytes32(c.fund));
    }

    /// @notice Interogasi 1 NPC per malam. Petunjuk terenkripsi "gelisah" (true) / "tenang" (false),
    ///         benar 75% (25% noise acak), hanya pemain yang bisa membaca.
    /// @param npc 0..3
    function interrogate(uint8 npc) external inPhase(Phase.Nights) {
        if (npc >= NPC_COUNT) revert BadNpc();
        Case storage c = _cases[msg.sender];
        if (c.interrogations >= c.nightsDone) revert NoNightToInterrogate();

        ebool truth = FHE.eq(c.moleIdx, npc);
        ebool lie = FHE.eq(FHE.randEuint8(4), 0);
        ebool clue = _keepBFor(FHE.xor(truth, lie), msg.sender);
        c.lastClue = clue;
        c.interrogations += 1;

        emit Interrogated(msg.sender, npc, FHE.toBytes32(clue));
    }

    /// @notice Kabar publik setelah malam ketiga: dana cukup (≥ target)? Dibuka lewat public decryption.
    function announceFund() external inPhase(Phase.Nights) {
        Case storage c = _cases[msg.sender];
        if (c.nightsDone < NIGHTS) revert WrongPhase(c.phase);
        if (c.fundAnnounced) revert AlreadyDone();

        ebool ok = FHE.ge(c.fund, FUND_TARGET);
        FHE.allowThis(ok);
        FHE.makePubliclyDecryptable(ok);
        c.fundOk = ok;
        c.fundAnnounced = true;

        emit FundAnnounced(msg.sender, FHE.toBytes32(ok));
    }

    /// @notice Tuduh satu NPC. Benar: +2 bukti. Hasil hanya bisa dibaca pemain (sampai reveal).
    /// @param npc 0..3
    function accuse(uint8 npc) external inPhase(Phase.Nights) {
        if (npc >= NPC_COUNT) revert BadNpc();
        Case storage c = _cases[msg.sender];
        if (c.nightsDone < NIGHTS) revert WrongPhase(c.phase);

        ebool correct = _keepBFor(FHE.eq(c.moleIdx, npc), msg.sender);
        c.accuseCorrect = correct;
        c.evidence = _keepFor(FHE.add(c.evidence, FHE.mul(FHE.asEuint8(correct), 2)), msg.sender);
        c.phase = Phase.Finale;

        emit Accused(msg.sender, npc, FHE.toBytes32(correct));
    }

    // ================================================================ Finale
    /// @notice Terima sogokan 50 GOLD dari anak buah Fatwell. Saldo GOLD terenkripsi.
    ///         Tidak mengikat suara: pemain tetap bebas memilih (receipt-free).
    function acceptBribe() external inPhase(Phase.Finale) {
        Case storage c = _cases[msg.sender];
        if (c.bribeTaken) revert AlreadyDone();
        c.bribeTaken = true;
        euint64 minted = gold.mint(msg.sender, BRIBE_GOLD);
        emit BribeAccepted(msg.sender, FHE.toBytes32(minted));
    }

    /// @notice Pemilu: suara pemain (terenkripsi, true = Granny Maize) + 20 warga NPC.
    ///         Peluang warga memilih Maize = (26 + 5·min(bukti,6)) / 64 ≈ 40% + 8% per bukti.
    ///         Tally langsung bisa dibuka publik; suara pemain sendiri tidak pernah dibuka.
    /// @param encChoice suara terenkripsi (ebool)
    /// @param inputProof bukti input relayer-sdk
    function castVote(externalEbool encChoice, bytes calldata inputProof) external inPhase(Phase.Finale) {
        Case storage c = _cases[msg.sender];

        ebool choice = FHE.fromExternal(encChoice, inputProof);
        euint8 maize = FHE.asEuint8(choice);
        euint8 threshold = FHE.add(FHE.mul(FHE.min(c.evidence, 6), 5), 26);
        for (uint256 i = 0; i < CITIZENS; ++i) {
            maize = FHE.add(maize, FHE.asEuint8(FHE.lt(FHE.randEuint8(64), threshold)));
        }
        euint8 fatwell = FHE.sub(CITIZENS + 1, maize);

        FHE.allowThis(maize);
        FHE.allowThis(fatwell);
        FHE.makePubliclyDecryptable(maize);
        FHE.makePubliclyDecryptable(fatwell);
        c.maizeVotes = maize;
        c.fatwellVotes = fatwell;
        c.phase = Phase.Voted;

        emit VoteCast(msg.sender, FHE.toBytes32(maize), FHE.toBytes32(fatwell));
    }

    /// @notice Catat hasil pemilu on-chain dari public decryption (bukti KMS diverifikasi).
    /// @param abiEncodedClearValues abi.encode(uint8 maize, uint8 fatwell) dari publicDecrypt
    /// @param decryptionProof bukti KMS dari publicDecrypt
    function recordElection(bytes calldata abiEncodedClearValues, bytes calldata decryptionProof) external {
        Case storage c = _cases[msg.sender];
        if (c.phase != Phase.Voted && c.phase != Phase.Revealed) revert WrongPhase(c.phase);
        if (c.electionRecorded) revert AlreadyDone();

        bytes32[] memory handles = new bytes32[](2);
        handles[0] = FHE.toBytes32(c.maizeVotes);
        handles[1] = FHE.toBytes32(c.fatwellVotes);
        FHE.checkSignatures(handles, abiEncodedClearValues, decryptionProof);

        (uint8 m, uint8 f) = abi.decode(abiEncodedClearValues, (uint8, uint8));
        c.maizeVotesClear = m;
        c.fatwellVotesClear = f;
        c.maizeWon = m > f;
        c.electionRecorded = true;

        emit ElectionRecorded(msg.sender, m, f, m > f);
    }

    /// @notice Buka semua rahasia kasus untuk diverifikasi publik (Berkas Kasus).
    function revealCase() external inPhase(Phase.Voted) {
        Case storage c = _cases[msg.sender];
        for (uint256 i = 0; i < EVIDENCE_COUNT; ++i) {
            FHE.makePubliclyDecryptable(c.evX[i]);
            FHE.makePubliclyDecryptable(c.evY[i]);
            FHE.makePubliclyDecryptable(c.npcMoves[i]);
        }
        FHE.makePubliclyDecryptable(c.moleIdx);
        FHE.makePubliclyDecryptable(c.evidence);
        FHE.makePubliclyDecryptable(c.fund);
        c.phase = Phase.Revealed;
        emit CaseRevealed(msg.sender);
    }

    // ================================================================ view
    /// @notice Semua handle + status kasus pemain (untuk HUD, Mata Juri, Berkas Kasus).
    /// @param player alamat pemain
    /// @return v ringkasan kasus
    function getCase(address player) external view returns (CaseView memory v) {
        Case storage c = _cases[player];
        v.phase = c.phase;
        v.caseNumber = c.caseNumber;
        v.digsUsed = c.digsUsed;
        v.duelRound = c.duelRound;
        v.nightsDone = c.nightsDone;
        v.interrogations = c.interrogations;
        v.fundAnnounced = c.fundAnnounced;
        v.bribeTaken = c.bribeTaken;
        v.electionRecorded = c.electionRecorded;
        v.maizeWon = c.maizeWon;
        v.maizeVotesClear = c.maizeVotesClear;
        v.fatwellVotesClear = c.fatwellVotesClear;
        for (uint256 i = 0; i < EVIDENCE_COUNT; ++i) {
            v.evX[i] = FHE.toBytes32(c.evX[i]);
            v.evY[i] = FHE.toBytes32(c.evY[i]);
            v.npcMoves[i] = FHE.toBytes32(c.npcMoves[i]);
        }
        v.evidence = FHE.toBytes32(c.evidence);
        v.lastHint = FHE.toBytes32(c.lastHint);
        v.lastDuelResult = FHE.toBytes32(c.lastDuelResult);
        v.duelWon = FHE.toBytes32(c.duelWon);
        v.moleIdx = FHE.toBytes32(c.moleIdx);
        v.fund = FHE.toBytes32(c.fund);
        v.fundOk = FHE.toBytes32(c.fundOk);
        v.lastClue = FHE.toBytes32(c.lastClue);
        v.accuseCorrect = FHE.toBytes32(c.accuseCorrect);
        v.maizeVotes = FHE.toBytes32(c.maizeVotes);
        v.fatwellVotes = FHE.toBytes32(c.fatwellVotes);
    }

    // ================================================================ internal
    function _absDiff(euint8 a, uint8 b) private returns (euint8) {
        return FHE.select(FHE.ge(a, b), FHE.sub(a, b), FHE.sub(b, a));
    }

    function _keep(euint8 v) private returns (euint8) {
        FHE.allowThis(v);
        return v;
    }

    function _keepFor(euint8 v, address who) private returns (euint8) {
        FHE.allowThis(v);
        FHE.allow(v, who);
        return v;
    }

    function _keepB(ebool v) private returns (ebool) {
        FHE.allowThis(v);
        return v;
    }

    function _keepBFor(ebool v, address who) private returns (ebool) {
        FHE.allowThis(v);
        FHE.allow(v, who);
        return v;
    }
}
