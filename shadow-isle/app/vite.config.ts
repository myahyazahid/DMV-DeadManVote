import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// relayer-sdk memuat WASM (tfhe, tkms) lewat import.meta.url, jadi jangan di-prebundle.
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ["@zama-fhe/relayer-sdk"] },
  build: { target: "es2022" },
  worker: { format: "es" },
});
