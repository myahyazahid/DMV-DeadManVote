// Faucet gas DMV: Dead Men Vote (Vercel Function, gratis di Hobby plan).
// Mengirim sedikit Sepolia ETH ke burner wallet pemain supaya juri bisa main tanpa punya Sepolia ETH.
// Server ini tidak pernah memegang rahasia game, cuma bayar gas.
//
// Env (Vercel → Project → Settings → Environment Variables):
//   FAUCET_PRIVATE_KEY      wajib. Private key wallet faucet KHUSUS testnet.
//   FAUCET_RPC_URL          opsional, default RPC publik Sepolia.
//   FAUCET_CHAIN_ID         opsional, default 11155111 (Sepolia). 31337 untuk uji lokal.
//   FAUCET_AMOUNT_ETH       opsional, default 0.02 (≈ satu kasus penuh di gas price rendah).
//   FAUCET_MAX_BALANCE_ETH  opsional, default 0.005. Alamat dengan saldo ≥ ini ditolak.
//   FAUCET_PER_IP_PER_DAY   opsional, default 3.
//   FAUCET_PER_ADDR_PER_DAY opsional, default 2.
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN  opsional (Upstash free tier).
//                            Tanpa ini rate limit cuma di memori instance (best-effort).
import { createPublicClient, createWalletClient, defineChain, formatEther, http, isAddress, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const env = (k: string, d = "") => process.env[k] ?? d;
const DAY = 86_400;

function chain() {
  const id = Number(env("FAUCET_CHAIN_ID", "11155111"));
  const rpc = env("FAUCET_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com");
  return defineChain({
    id,
    name: id === 11155111 ? "Sepolia" : `chain-${id}`,
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [rpc] } },
  });
}

// ---------------------------------------------------------------- rate limit
const memory = new Map<string, { n: number; until: number }>();

/** Naikkan hitungan `key` (berlaku 1 hari) dan kembalikan nilainya. */
async function hit(key: string): Promise<number> {
  const url = env("UPSTASH_REDIS_REST_URL");
  const token = env("UPSTASH_REDIS_REST_TOKEN");
  if (url && token) {
    const r = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, DAY, "NX"],
      ]),
    });
    const body = (await r.json()) as { result: number }[];
    return Number(body[0].result);
  }
  const now = Date.now() / 1000;
  const cur = memory.get(key);
  const next = cur && cur.until > now ? { n: cur.n + 1, until: cur.until } : { n: 1, until: now + DAY };
  memory.set(key, next);
  return next.n;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
  });

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    },
  });
}

/** Status faucet (saldo), untuk dipantau. */
export async function GET() {
  const pk = env("FAUCET_PRIVATE_KEY");
  if (!pk) return json(500, { error: "the faucet is not configured" });
  const account = privateKeyToAccount((pk.startsWith("0x") ? pk : `0x${pk}`) as `0x${string}`);
  const pub = createPublicClient({ chain: chain(), transport: http() });
  const bal = await pub.getBalance({ address: account.address });
  return json(200, { address: account.address, balanceEth: formatEther(bal), amountEth: env("FAUCET_AMOUNT_ETH", "0.02") });
}

export async function POST(request: Request) {
  const pk = env("FAUCET_PRIVATE_KEY");
  if (!pk) return json(500, { error: "the faucet is not configured" });

  let address: string | undefined;
  try {
    address = ((await request.json()) as { address?: string }).address;
  } catch {
    return json(400, { error: "the request body must be JSON {address}" });
  }
  if (!address || !isAddress(address)) return json(400, { error: "invalid address" });

  const c = chain();
  const pub = createPublicClient({ chain: c, transport: http() });
  const amount = parseEther(env("FAUCET_AMOUNT_ETH", "0.02"));
  const maxBalance = parseEther(env("FAUCET_MAX_BALANCE_ETH", "0.005"));

  const bal = await pub.getBalance({ address });
  if (bal >= maxBalance) return json(429, { error: "this wallet still has enough gas", balanceEth: formatEther(bal) });

  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const perIp = Number(env("FAUCET_PER_IP_PER_DAY", "3"));
  const perAddr = Number(env("FAUCET_PER_ADDR_PER_DAY", "2"));
  if ((await hit(`faucet:ip:${ip}`)) > perIp) return json(429, { error: "daily limit for this network reached" });
  if ((await hit(`faucet:addr:${address.toLowerCase()}`)) > perAddr)
    return json(429, { error: "daily limit for this wallet reached" });

  const account = privateKeyToAccount((pk.startsWith("0x") ? pk : `0x${pk}`) as `0x${string}`);
  const faucetBal = await pub.getBalance({ address: account.address });
  if (faucetBal < amount * 2n) return json(503, { error: "the faucet is empty, please try again later" });

  const wallet = createWalletClient({ account, chain: c, transport: http() });
  const txHash = await wallet.sendTransaction({ to: address, value: amount });
  return json(200, { txHash, amountEth: formatEther(amount) });
}
