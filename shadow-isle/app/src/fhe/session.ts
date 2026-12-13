// Session key: burner wallet di localStorage. Semua aksi game ditandatangani burner,
// jadi tidak ada popup wallet setelah "Mulai Kasus". MetaMask tetap ada sebagai cadangan.
import {
  createPublicClient,
  createWalletClient,
  custom,
  formatEther,
  http,
  type Account,
  type Address,
  type PublicClient,
  type WalletClient,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { FAUCET_URL, RPC_URL } from "../config";

declare global {
  interface Window {
    ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
  }
}

export type Session = {
  mode: "burner" | "metamask";
  address: Address;
  /** Account lokal (burner) atau alamat (MetaMask, ditandatangani lewat popup) */
  account: Account | Address;
  wallet: WalletClient;
};

const BURNER_KEY = "shadowisle.burner.v1";

export const publicClient: PublicClient = createPublicClient({ chain: sepolia, transport: http(RPC_URL) });

/** Ambil burner dari localStorage, atau buat baru. */
export function getBurnerSession(): Session {
  let pk = localStorage.getItem(BURNER_KEY) as `0x${string}` | null;
  if (!pk) {
    pk = generatePrivateKey();
    localStorage.setItem(BURNER_KEY, pk);
  }
  const account = privateKeyToAccount(pk);
  const wallet = createWalletClient({ account, chain: sepolia, transport: http(RPC_URL) });
  return { mode: "burner", address: account.address, account, wallet };
}

/** Buang burner (mulai sebagai pemain baru). Saldo sisa di burner lama hilang. */
export function forgetBurner() {
  localStorage.removeItem(BURNER_KEY);
}

/** Pakai MetaMask sendiri (popup tiap transaksi & tanda tangan). */
export async function getMetaMaskSession(): Promise<Session> {
  if (!window.ethereum) throw new Error("MetaMask tidak ditemukan");
  const wallet = createWalletClient({ chain: sepolia, transport: custom(window.ethereum) });
  const [address] = await wallet.requestAddresses();
  try {
    await wallet.switchChain({ id: sepolia.id });
  } catch {
    await wallet.addChain({ chain: sepolia });
  }
  return { mode: "metamask", address, account: address, wallet };
}

export async function balanceOf(address: Address) {
  return publicClient.getBalance({ address });
}

export const fmtEth = (wei: bigint) => Number(formatEther(wei)).toFixed(4);

/**
 * Pastikan burner punya gas. Kalau saldo < minWei, minta ke faucet lalu tunggu sampai masuk.
 * @returns hash tx faucet, atau null kalau saldo sudah cukup
 */
export async function ensureGas(address: Address, minWei: bigint, onStatus?: (s: string) => void) {
  const bal = await balanceOf(address);
  if (bal >= minWei) return null;
  onStatus?.("asking the faucet for gas");
  const res = await fetch(FAUCET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address }),
  });
  const body = (await res.json().catch(() => ({}))) as { txHash?: `0x${string}`; error?: string };
  if (!res.ok || !body.txHash) throw new Error(`faucet: ${body.error ?? res.statusText}`);
  onStatus?.("waiting for the gas to arrive");
  await publicClient.waitForTransactionReceipt({ hash: body.txHash });
  return body.txHash;
}
