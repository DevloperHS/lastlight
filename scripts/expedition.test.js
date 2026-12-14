import test from "node:test";
import assert from "node:assert/strict";
import { T, V } from "../src/kit.js";
import { expedition, guidance, temperature } from "../src/expedition.js";

test("guidance brakes to a stable standoff at both thrust limits", () => {
  for (const limit of [5, 80]) {
    const delta = V(-3, 8, -limit * 18),
      v = V();
    for (let i = 0; i < 1400; i++) {
      const a = guidance(delta, v, limit);
      assert.ok(a.length() <= limit + 1e-8);
      delta.addScaledVector(v, -1 / 60).addScaledVector(a, -0.5 / 3600);
      v.addScaledVector(a, 1 / 60);
    }
    assert.ok(delta.length() < 0.01 && v.length() < 0.01);
  }
});

test("leaving the relay cools the shield", () => {
  assert.ok(temperature(45, 1500, 1) > 45);
  assert.ok(temperature(45, 3000, 1) < 45);
  assert.equal(temperature(0, 3000, 1), 0);
});

test("impact and overheating pause play and support sector retries", () => {
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id))
      elements.set(id, { style: {}, classList: { toggle() {} } });
    return elements.get(id);
  };
  globalThis.document = {
    getElementById: get,
    querySelector: get,
    body: get("body"),
  };
  try {
    const scenes = [0, 1, 2].map(() => ({ scene: new T.Scene() }));
    const pilot = {
      pos: V(),
      vel: V(),
      rotation: new T.Quaternion(),
      reset() {},
    };
    const cam = new T.PerspectiveCamera();
    let site = 0;
    const game = expedition(
      scenes,
      pilot,
      () => assert.fail("mission legs cannot teleport"),
      () => true,
      { site: () => site, restore: (i) => (site = i) },
    );
    game.begin(0);
    pilot.pos.set(-13, 6, -38);
    game.tick(0.05, cam);
    assert.match(get("interact").textContent, /Recover wheel/);
    game.action("KeyM");
    assert.ok(game.paused);
    game.action("KeyM");
    assert.equal(game.paused, false);
    pilot.vel.set(0, 1, 3);
    pilot.impact = { speed: 40 };
    game.tick(0.05, cam);
    assert.equal(get("storyTitle").textContent, "Contact lost");
    assert.ok(game.paused);
    pilot.impact = null;
    game.action("Enter");
    assert.equal(pilot.vel.length(), 0);
    assert.equal(game.paused, false);
    assert.equal(site, 0);
    assert.equal(pilot.pos.length(), 0);
    site = 2;
    game.begin(2);
    pilot.pos.set(-340, 110, -1491);
    for (let i = 0; i < 700; i++) game.tick(0.1, cam);
    assert.equal(game.paused, true);
    assert.match(get("storyText").textContent, /overheated/);
    game.action("Enter");
    assert.equal(pilot.vel.length(), 0);
    assert.equal(game.paused, false);
    assert.equal(site, 2);
    assert.equal(pilot.pos.length(), 0);
  } finally {
    delete globalThis.document;
  }
});
