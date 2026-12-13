// Salin ABI PipaFHE dari artifacts Hardhat ke app/src/abi (jalankan setelah `npm run compile` di contracts/)
import { readFileSync, writeFileSync } from "node:fs";
const art = JSON.parse(
  readFileSync(new URL("../../contracts/artifacts/contracts/PipaFHE.sol/PipaFHE.json", import.meta.url), "utf8"),
);
writeFileSync(
  new URL("../src/abi/PipaFHE.ts", import.meta.url),
  `// Dibuat otomatis oleh scripts/copy-abi.mjs. Jangan edit manual.\nexport const pipaAbi = ${JSON.stringify(art.abi, null, 2)} as const;\n`,
);
console.log("ABI PipaFHE disalin.");
