import { defineConfig, loadEnv, type Plugin } from "vite";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";

function localFaucet(): Plugin {
  return {
    name: "local-faucet",
    apply: "serve",
    configureServer(server) {
      // Only the dev server reads the Vercel function's environment.
      const root = resolve(server.config.root, "..");
      const env = loadEnv(server.config.mode, root, ["FAUCET_", "UPSTASH_REDIS_REST_"]);
      Object.assign(process.env, env);
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/api/faucet") return next();
        const host = req.headers.host ?? "";
        const origin = req.headers.origin;
        const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
            (origin && origin !== "http://" + host && origin !== "https://" + host)) {
          res.writeHead(403).end('{"error":"local requests only"}');
          return;
        }
        try {
          const faucet = await import("../api/faucet.ts");
          let response: Response;
          if (req.method === "GET") response = await faucet.GET();
          else if (req.method === "POST") {
            if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
              res.writeHead(415).end('{"error":"expected application/json"}');
              return;
            }
            let body = "";
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 4096) {
                res.writeHead(413).end('{"error":"request too large"}');
                return;
              }
            }
            response = await faucet.POST(new Request("http://localhost/api/faucet", { method: "POST", body }));
          } else {
            res.writeHead(405).end('{"error":"expected GET or POST"}');
            return;
          }
          res.statusCode = response.status;
          res.end(await response.text());
        } catch {
          res.writeHead(502).end('{"error":"Check the local faucet configuration and RPC connection"}');
        }
      });
    },
  };
}

// relayer-sdk memuat WASM (tfhe, tkms) lewat import.meta.url, jadi jangan di-prebundle.
export default defineConfig({
  plugins: [react(), localFaucet()],
  optimizeDeps: { exclude: ["@zama-fhe/relayer-sdk"] },
  build: { target: "es2022" },
  worker: { format: "es" },
});
