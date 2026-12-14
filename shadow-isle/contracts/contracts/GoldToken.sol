// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @title GoldToken (GOLD)
/// @notice Emas di tas pelana William. Token rahasia ERC-7984: saldo tiap pemain terenkripsi.
///         Hanya kontrak kasus (`minter`) yang boleh mencetak, misalnya untuk sogokan Fatwell.
contract GoldToken is ERC7984, ZamaEthereumConfig {
    /// @notice Alamat yang boleh mint (ShadowIsleCase). Diset sekali oleh deployer.
    address public minter;
    address private immutable _deployer;

    error NotMinter();
    error MinterAlreadySet();

    constructor() ERC7984("Shadow Isle Gold", "GOLD", "") {
        _deployer = msg.sender;
    }

    /// @notice Set kontrak kasus sebagai minter. Hanya sekali, hanya oleh deployer.
    /// @param minter_ alamat ShadowIsleCase
    function setMinter(address minter_) external {
        if (msg.sender != _deployer) revert NotMinter();
        if (minter != address(0)) revert MinterAlreadySet();
        minter = minter_;
    }

    /// @notice Cetak GOLD terenkripsi ke `to`. Hanya minter.
    /// @param to penerima
    /// @param amount jumlah (plaintext; yang rahasia adalah saldo)
    /// @return minted handle jumlah yang tercetak
    function mint(address to, uint64 amount) external returns (euint64 minted) {
        if (msg.sender != minter) revert NotMinter();
        minted = _mint(to, FHE.asEuint64(amount));
        FHE.allow(minted, msg.sender);
    }

    /// @inheritdoc ERC7984
    function decimals() public view virtual override returns (uint8) {
        return 0;
    }
}
