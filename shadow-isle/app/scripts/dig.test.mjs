import test from "node:test";
import assert from "node:assert/strict";
import { createDig, DIG_TIMEOUT } from "../src/game/dig.ts";

const saved = new Map();
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: key => saved.delete(key),
};
const noop = () => {};
function fixture(key) {
  let writes = 0;
  const actions = {
    prepare: async () => {},
    submit: async () => { writes++; return "0x123"; },
    resolve: async ({ hash }) => hash,
  };
  return { actions, open: () => createDig(key, actions), writes: () => writes };
}

test("timeout during wallet request shares one submission and result", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = fixture("slow");
  const wallet = Promise.withResolvers();
  const submit = f.actions.submit;
  f.actions.submit = async () => { await wallet.promise; return submit(); };
  const dig = f.open();
  const stages = [];
  const first = dig.check(3, 4, step => stages.push(step));
  await Promise.resolve();
  t.mock.timers.tick(DIG_TIMEOUT);
  await assert.rejects(first, /45s/);
  await assert.rejects(dig.check(2, 4, noop), /Finish square/);
  const next = dig.check(3, 4, step => stages.push(step));
  wallet.resolve();
  assert.equal(await next, "0x123");
  assert.deepEqual(stages, [1, 2, 2, 3]);
  assert.equal(f.writes(), 1);
});

test("receipt or decryption failure survives reload without another write", async () => {
  const f = fixture("reload");
  const resolve = f.actions.resolve;
  f.actions.resolve = async () => { throw new Error("RPC unavailable"); };
  await assert.rejects(f.open().check(3, 4, noop), /RPC/);
  f.actions.resolve = resolve;
  const resumed = f.open();
  assert.equal(await resumed.check(3, 4, noop), "0x123");
  resumed.clear();
  assert.equal(f.open().pending(), null);
  assert.equal(f.writes(), 1);
});

test("lost wallet response never silently resubmits", async () => {
  const f = fixture("unknown");
  const submit = f.actions.submit;
  f.actions.submit = async () => { await submit(); throw new Error("network"); };
  await assert.rejects(f.open().check(3, 4, noop), /network/);
  await assert.rejects(f.open().check(3, 4, noop), /unknown/);
  f.actions.recover = async () => "0x123";
  assert.equal(await f.open().check(3, 4, noop), "0x123");
  assert.equal(f.writes(), 1);
});

test("explicit wallet rejection releases the square", async () => {
  const f = fixture("cancel");
  f.actions.submit = async () => { throw Object.assign(new Error("cancel"), { code: 4001 }); };
  const dig = f.open();
  await assert.rejects(dig.check(1, 2, noop), /cancel/);
  assert.equal(dig.pending(), null);
  assert.equal(f.open().pending(), null);
});
