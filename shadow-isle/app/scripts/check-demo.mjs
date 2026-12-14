// Run from app with node scripts/check-demo.mjs. No wallet or remote network needed.
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  // Keep this test's dependency optimizer out of the running dev server's cache.
  cacheDir: "node_modules/.vite-check-demo",
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { createDemoApi } = await server.ssrLoadModule("/src/game/demoApi.ts");
  const { Phase } = await server.ssrLoadModule("/src/game/types.ts");
  for (const support of [true, false]) {
    const memory = new Map();
    const tab = { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) };
    let api = createDemoApi(0, tab);
    await api.startCase();
    await api.dig(2, 3);
    api = createDemoApi(0, tab);
    assert.equal((await api.readCase()).digsUsed, 1);
    for (const move of [0, 1, 2]) await api.duel(move);
    assert.equal((await api.readCase()).phase, Phase.Nights);
    for (let i = 0; i < 3; i++) {
      await api.nightDeposit();
      await api.interrogate(i);
    }
    await api.announceFund();
    await api.accuse(1);
    assert.equal((await api.readCase()).phase, Phase.Finale);
    if (support) await api.acceptBribe();
    const random = Math.random;
    let tally;
    try {
      Math.random = () => (support ? 0.25 : 0.92);
      tally = await api.vote(support);
    } finally {
      Math.random = random;
    }
    assert.equal(tally.maize + tally.fatwell, 21);
    await api.recordElection();
    api = createDemoApi(0, tab);
    const result = await api.readCase();
    assert.equal(result.maizeWon, support);
    assert.equal(result.maizeVotes, tally.maize);
    assert.equal(result.fatwellVotes, tally.fatwell);
    const { file } = await api.reveal();
    assert.equal(file.evidence, await api.readEvidence());
    assert.equal((await api.readCase()).phase, Phase.Revealed);
    await api.startCase();
    const next = await api.readCase();
    assert.equal(next.caseNumber, 2);
    assert.equal(next.digsUsed, 0);
    assert.equal(next.electionRecorded, false);
    console.log("Demo OK", support ? "Maize" : "Fatwell");
  }
} finally {
  await server.close();
}
