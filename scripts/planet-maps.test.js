import { test } from "node:test";
import assert from "node:assert/strict";
import { streamMap, upgradeMap, loadImage } from "../src/planet-maps.js";

test("a stalled download cannot block the bundled planet", async () => {
  const frames = [];
  let finish;
  const task = streamMap("low", "high", x => frames.push(x),
    url => url === "low" ? Promise.resolve(url) : new Promise(r => { finish = r; }));
  await Promise.resolve();
  assert.deepEqual(frames, ["low"]);
  finish("high");
  await task;
  assert.deepEqual(frames, ["low","high"]);
});

test("late preview cannot overwrite the detailed planet", async () => {
  const frames = [];
  let finish;
  await streamMap("low", "high", x => frames.push(x),
    url => url === "high" ? Promise.resolve(url) : new Promise(r => { finish = r; }));
  finish("low");
  await Promise.resolve();
  assert.deepEqual(frames, ["high"]);
});

test("a transient outage recovers automatically with bounded retries", async () => {
  for (const successfulAttempt of [2, 3, 4]) {
    let calls = 0;
    const pauses = [];
    const result = await upgradeMap("map", async () => {
      if (++calls < successfulAttempt) throw Error("network");
      return "detail";
    }, ms => pauses.push(ms));
    assert.equal(result, successfulAttempt > 3 ? null : "detail");
    assert.equal(calls, Math.min(3, successfulAttempt));
    assert.deepEqual(pauses, [700, 2800].slice(0, calls - 1));
  }
});

test("a hanging image is cancelled on timeout", async t => {
  const previous = globalThis.Image;
  t.after(() => { globalThis.Image = previous; });
  let cancelled = false;
  globalThis.Image = class {
    removeAttribute(key) { cancelled = key === "src"; }
  };
  await assert.rejects(loadImage("stalled.jpg", 5), /timed out/);
  assert.ok(cancelled);
});
