import test from "node:test";
import assert from "node:assert/strict";
import { mineDone, mineNext } from "../src/game/types.ts";

test("collecting evidence updates the remaining boxes and destination", () => {
  const cs = { digsUsed: 7, duelRound: 0 };
  assert.equal(mineDone(cs, 1), false);
  assert.equal(mineNext(1), "Find 2 more boxes");
  assert.equal(mineNext(2), "Find 1 more box");
  assert.equal(mineDone(cs, 3), true);
  assert.equal(mineNext(3), "Travel to Dusty Hollow");
});

test("the last dig or starting the duel leads to Rusty even with missing evidence", () => {
  assert.equal(mineDone({ digsUsed: 11, duelRound: 0 }, 2), false);
  assert.equal(mineDone({ digsUsed: 12, duelRound: 0 }, null), true);
  assert.equal(mineDone({ digsUsed: 4, duelRound: 1 }, 1), true);
});
