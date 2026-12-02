import { test } from "node:test";
import assert from "node:assert/strict";
import { createRefreshGate } from "../src/utils/refreshGate.mjs";

const clock = (start = 0) => {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
};

test("refreshes and resolves true", async () => {
  let calls = 0;
  const gate = createRefreshGate(async () => { calls++; });

  assert.equal(await gate(), true);
  assert.equal(calls, 1);
});

test("players failing at the same time share one refresh", async () => {
  let calls = 0;
  let finish;
  const pending = new Promise((r) => { finish = r; });
  const gate = createRefreshGate(() => { calls++; return pending; });

  const both = Promise.all([gate(), gate()]);
  finish();

  assert.deepEqual(await both, [true, true]);
  assert.equal(calls, 1);
});

test("a second failure inside the cooldown does not refresh again", async () => {
  const c = clock();
  let calls = 0;
  const gate = createRefreshGate(async () => { calls++; }, { cooldownMs: 60_000, now: c.now });

  await gate();
  c.advance(59_999);

  assert.equal(await gate(), false);
  assert.equal(calls, 1);
});

test("refreshes again once the cooldown has passed", async () => {
  const c = clock();
  let calls = 0;
  const gate = createRefreshGate(async () => { calls++; }, { cooldownMs: 60_000, now: c.now });

  await gate();
  c.advance(60_000);

  assert.equal(await gate(), true);
  assert.equal(calls, 2);
});

test("a refresh that throws resolves false and still starts the cooldown", async () => {
  const c = clock();
  let calls = 0;
  const errors = [];
  const gate = createRefreshGate(
    async () => { calls++; throw new Error("admin down"); },
    { now: c.now, onError: (e) => errors.push(e.message) },
  );

  assert.equal(await gate(), false);
  assert.equal(await gate(), false);
  assert.equal(calls, 1);
  assert.deepEqual(errors, ["admin down"]);
});

test("a refresh that throws synchronously is handled the same way", async () => {
  const gate = createRefreshGate(() => { throw new Error("boom"); }, { onError: () => {} });

  assert.equal(await gate(), false);
});
