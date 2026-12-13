import type { Abi, Address, Hex } from "viem";
import { sepolia } from "viem/chains";
import { publicClient, type Session } from "./session";

/** Kirim tx dari sesi (burner: langsung, MetaMask: popup), tunggu receipt. */
export async function sendTx(
  session: Session,
  address: Address,
  abi: Abi,
  functionName: string,
  args: readonly unknown[] = [],
) {
  const t0 = performance.now();
  const hash: Hex = await session.wallet.writeContract({
    account: session.account,
    address,
    abi,
    functionName,
    args,
    chain: sepolia,
  } as never);
  const rc = await publicClient.waitForTransactionReceipt({ hash });
  if (rc.status !== "success") throw new Error(`transaction ${functionName} failed (${hash})`);
  return { hash, blockNumber: rc.blockNumber, gasUsed: rc.gasUsed, seconds: (performance.now() - t0) / 1000 };
}
