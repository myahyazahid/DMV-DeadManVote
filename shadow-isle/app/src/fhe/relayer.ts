// Wrapper tipis relayer-sdk: enkripsi input, user decryption, public decryption.
import { createInstance, initSDK, SepoliaConfig, type FhevmInstance } from "@zama-fhe/relayer-sdk/web";
import type { Address, Hex, WalletClient } from "viem";
import { RPC_URL } from "../config";
import type { Session } from "./session";

let instancePromise: Promise<FhevmInstance> | null = null;

/** Muat WASM + buat instance Sepolia (sekali saja). Relayer cukup baca chain lewat RPC publik. */
export function getFhevm(): Promise<FhevmInstance> {
  if (!instancePromise) {
    instancePromise = (async () => {
      await initSDK();
      return createInstance({ ...SepoliaConfig, network: RPC_URL });
    })().catch((e) => {
      instancePromise = null;
      throw e;
    });
  }
  return instancePromise;
}

const toHex = (b: Uint8Array | string): Hex =>
  typeof b === "string"
    ? ((b.startsWith("0x") ? b : `0x${b}`) as Hex)
    : (`0x${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")}` as Hex);

/** Enkripsi 1 nilai uint8 untuk kontrak + user tertentu. */
export async function encryptU8(contract: Address, user: Address, value: number) {
  const enc = await (await getFhevm()).createEncryptedInput(contract, user).add8(value).encrypt();
  return { handle: toHex(enc.handles[0]), inputProof: toHex(enc.inputProof) };
}

/** Enkripsi 1 boolean. */
export async function encryptBool(contract: Address, user: Address, value: boolean) {
  const enc = await (await getFhevm()).createEncryptedInput(contract, user).addBool(value).encrypt();
  return { handle: toHex(enc.handles[0]), inputProof: toHex(enc.inputProof) };
}

/**
 * Dekripsi bisa gagal sesaat setelah tx: izin ACL butuh beberapa detik sampai ke KMS Zama.
 * Transaksinya sudah sukses, jadi cukup dekripsinya yang dicoba ulang.
 */
async function withRetry<T>(fn: () => Promise<T>, waitsMs = [2000, 4000, 8000, 12000], onRetry?: (seconds: number) => void): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= waitsMs.length) throw e;
      console.warn(`dekripsi gagal, coba lagi dalam ${waitsMs[i] / 1000} dtk`, e);
      onRetry?.(waitsMs[i] / 1000);
      await new Promise((r) => setTimeout(r, waitsMs[i]));
    }
  }
}

type DecryptKeys = { publicKey: string; privateKey: string; signature: string; start: number; days: number };
const keyCache = new Map<string, DecryptKeys>();

/**
 * User decryption. Keypair sementara + tanda tangan EIP-712 dibuat sekali per sesi per kontrak.
 * Dengan burner, tanda tangan dilakukan lokal (tanpa popup).
 */
export async function userDecrypt(session: Session, contract: Address, handles: Hex[], onRetry?: (seconds: number) => void) {
  const fhevm = await getFhevm();
  const cacheKey = `${session.address}:${contract}`.toLowerCase();
  let k = keyCache.get(cacheKey);
  if (!k) {
    const { publicKey, privateKey } = fhevm.generateKeypair();
    const start = Math.floor(Date.now() / 1000);
    const days = 1;
    const eip712 = fhevm.createEIP712(publicKey, [contract], start, days);
    const typedData = {
      account: session.account,
      domain: eip712.domain,
      types: { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
      primaryType: "UserDecryptRequestVerification",
      message: eip712.message,
    } as unknown as Parameters<WalletClient["signTypedData"]>[0];
    const signature = await session.wallet.signTypedData(typedData);
    k = { publicKey, privateKey, signature, start, days };
    keyCache.set(cacheKey, k);
  }
  const key = k;
  return withRetry(() =>
    fhevm.userDecrypt(
      handles.map((handle) => ({ handle, contractAddress: contract })),
      key.privateKey,
      key.publicKey,
      key.signature.replace(/^0x/, ""),
      [contract],
      session.address,
      key.start,
      key.days,
    ), onRetry ? [1000, 2000, 4000, 8000, 11000] : undefined, onRetry,
  );
}

/** Public decryption: siapa pun bisa, asal handle sudah makePubliclyDecryptable. */
export async function publicDecrypt(handles: Hex[]) {
  const fhevm = await getFhevm();
  return withRetry(() => fhevm.publicDecrypt(handles));
}
