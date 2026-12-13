import type { Address } from "viem";
import addresses from "./contracts/addresses.json";

type Deployed = Partial<Record<"PipaFHE" | "GoldToken" | "ShadowIsleCase", Address>>;
const sepolia = ((addresses as Record<string, Deployed>).sepolia ?? {}) as Deployed;
const ZERO = "0x0000000000000000000000000000000000000000";

/** Alamat dari src/contracts/addresses.json (npm run sync), bisa ditimpa lewat .env */
export const PIPA_ADDRESS = (import.meta.env.VITE_PIPA_ADDRESS || sepolia.PipaFHE || ZERO) as Address;
export const CASE_ADDRESS = (import.meta.env.VITE_CASE_ADDRESS || sepolia.ShadowIsleCase || ZERO) as Address;
export const GOLD_ADDRESS = (import.meta.env.VITE_GOLD_ADDRESS || sepolia.GoldToken || ZERO) as Address;
/** KMSVerifier Zama di Sepolia (sama dengan ZamaConfig.sol). Dipakai untuk mengecek bukti dekripsi. */
export const KMS_VERIFIER: Address = "0xbE0E383937d564D7FF0BC3b46c51f0bF8d5C311A";
export const RPC_URL = import.meta.env.VITE_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
export const FAUCET_URL = import.meta.env.VITE_FAUCET_URL || "/api/faucet";
export const EXPLORER = "https://sepolia.etherscan.io";
export const isSet = (a: Address) => a.toLowerCase() !== ZERO;
