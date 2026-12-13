// Salin ABI + alamat kontrak dari contracts/ ke app/src/contracts/.
//   npm run sync            → ABI saja (alamat dari deployments/sepolia kalau ada)
//   npm run sync -- localhost
// Jalankan setelah `npm run compile` / `npm run deploy:sepolia` di contracts/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const network = process.argv[2] ?? "sepolia";
const root = new URL("../../contracts/", import.meta.url);
const out = new URL("../src/contracts/", import.meta.url);
mkdirSync(out, { recursive: true });

const names = ["PipaFHE", "GoldToken", "ShadowIsleCase"];
const addresses = {};
for (const n of names) {
  const art = JSON.parse(readFileSync(new URL(`artifacts/contracts/${n}.sol/${n}.json`, root), "utf8"));
  writeFileSync(
    new URL(`${n}.abi.ts`, out),
    `// Dibuat otomatis oleh scripts/sync-contracts.mjs. Jangan edit manual.\nexport const abi = ${JSON.stringify(art.abi, null, 2)} as const;\n`,
  );
  const dep = new URL(`deployments/${network}/${n}.json`, root);
  if (existsSync(dep)) addresses[n] = JSON.parse(readFileSync(dep, "utf8")).address;
}
const addrFile = new URL(`addresses.json`, out);
const prev = existsSync(addrFile) ? JSON.parse(readFileSync(addrFile, "utf8")) : {};
prev[network] = { ...(prev[network] ?? {}), ...addresses };
writeFileSync(addrFile, JSON.stringify(prev, null, 2) + "\n");
console.log(`ABI disalin. Alamat ${network}:`, addresses);
