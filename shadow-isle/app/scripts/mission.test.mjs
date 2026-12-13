// node --experimental-transform-types --test scripts/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Resolve the same relative TypeScript imports as the browser build.
registerHooks({
  resolve(id, context, next) {
    return next(id === "./types" && context.parentURL?.includes("/src/game/") ? "./types.ts" : id, context);
  },
});
const { mission, duelScore } = await import("../src/game/mission.ts");
const { createDemoApi } = await import("../src/game/demoApi.ts");
const { Phase } = await import("../src/game/types.ts");

async function demo() {
  const storage = {
    getItem() { return this.value; },
    setItem(_, value) { this.value = value; },
  };
  const api = createDemoApi(0, storage);
  await api.startCase();
  return { storage, api, saved: () => JSON.parse(storage.value).s };
}

test("all 27 three-round outcomes match contract scoring, including draws and the zero floor", async () => {
  for (let n = 0; n < 27; n++) {
    const { api, saved } = await demo();
    const moves = saved().npcMoves;
    const results = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)];
    const delta = Math.sign(results.reduce((sum, r) => sum + [0, 1, -1][r], 0));
    const rows = [];
    for (const [i, result] of results.entries()) {
      rows.push(await api.duel((moves[i] + result) % 3));
      assert.equal(rows[i].result, result);
      assert.equal(rows[i].finished, i === 2);
    }
    assert.equal(duelScore(rows).outcome, ["Lost", "Draw", "Won"][delta + 1]);
    assert.equal(rows[2].won, delta > 0);
    assert.equal(rows[2].evidence, Math.max(0, delta));
  }
  assert.equal(duelScore([], false).outcome, "Draw or loss");
});

test("all chapters, three interviews, optional Saloon, pending count and reload after closing", async () => {
  const { storage, api, saved } = await demo();
  const current = async () => mission(await api.readCase(), await api.readEvidence());
  assert.equal(mission(null, null).current, 0);
  assert.equal((await current()).target, "field");
  const { ev, npcMoves } = saved();
  for (const spot of new Map(ev.map(p => [p.x + "," + p.y, p])).values()) await api.dig(spot.x, spot.y);
  assert.equal(await api.readEvidence(), 3);
  for (const move of npcMoves) {
    assert.equal((await current()).target, "sheriff");
    await api.duel((move + 2) % 3);
  }
  assert.equal(await api.readEvidence(), 2);
  for (let i = 0; i < 3; i++) {
    assert.equal((await current()).target, "lab");
    await api.nightDeposit();
    assert.equal((await current()).target, "suspects");
    assert.equal((await current()).current, 2 * i + 1);
    await api.interrogate(0);
  }
  assert.match((await current()).goal, /Insider/);
  await api.accuse(saved().mole);
  assert.equal((await current()).target, "townhall");
  assert.match((await current()).optional, /Saloon/);
  assert.equal(mission(await api.readCase(), 4, true).optional, undefined);
  await api.vote(true);
  assert.equal((await current()).target, undefined);
  assert.equal((await current()).current, 1);
  await api.recordElection();
  assert.equal((await current()).current, 2);
  assert.equal((await current()).target, undefined);
  await api.reveal();
  const loaded = await createDemoApi(0, storage).readCase();
  assert.equal(loaded.phase, Phase.Revealed);
  assert.equal(mission(loaded, 4).current, 3);
});
