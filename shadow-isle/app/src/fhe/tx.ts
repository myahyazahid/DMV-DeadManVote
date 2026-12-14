import { stage } from "../game/presentation";
import type { Abi, Address, Hex } from "viem";
import { sepolia } from "viem/chains";
import { publicClient, type Session } from "./session";

/** Kirim tx dari sesi (burner: langsung, MetaMask: popup), tunggu receipt. */
export async function submitTx(
  session: Session,
  address: Address,
  abi: Abi,
  functionName: string,
  args: readonly unknown[] = [],
) {
  return session.wallet.writeContract({
    account: session.account,
    address,
    abi,
    functionName,
    args,
    chain: sepolia,
  } as never);
}

export async function sendTx(...args: Parameters<typeof submitTx>) {
  const t0 = performance.now();
  stage(`Submitting ${args[3]}`);
  const hash: Hex = await submitTx(...args);
  stage("Waiting for Sepolia confirmation");
  const rc = await publicClient.waitForTransactionReceipt({ hash });
  if (rc.status !== "success") throw new Error(`transaction ${args[3]} failed (${hash})`);
  stage(`${args[3]} confirmed · block ${rc.blockNumber}`);
  return { hash, blockNumber: rc.blockNumber, gasUsed: rc.gasUsed, seconds: (performance.now() - t0) / 1000 };
}
