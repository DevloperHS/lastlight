import test from "node:test";
import assert from "node:assert/strict";
import { T, V } from "../src/kit.js";
import { expedition } from "../src/expedition.js";
import { origins } from "../src/universe.js";

function startFlight(t) {
  const elements = new Map();
  function get(id) {
    if (!elements.has(id)) {
      elements.set(id, { style: {}, dataset: {}, classList: { toggle() {} } });
    }
    return elements.get(id);
  }
  globalThis.document = {
    getElementById: get,
    querySelector: get,
    querySelectorAll: () => [],
    body: get("body"),
  };
  t.after(() => {
    delete globalThis.document;
  });

  const pilot = {
    pos: V(),
    vel: V(),
    aim: new T.Quaternion(),
    rotation: new T.Quaternion(),
    craft: new T.Group(),
    reset() {},
  };
  const scenes = origins.map(() => ({ scene: new T.Scene() }));
  const camera = new T.PerspectiveCamera();
  let started = false;
  const game = expedition(
    scenes,
    pilot,
    (site) => {
      assert.equal(site, 0);
      assert.equal(started, false, "retargeting cannot reset the flight");
    },
    () => true,
    { site: () => 0, origin: () => origins[0] },
  );
  game.title();
  game.action("Enter");
  started = true;
  function assertFlying() {
    assert.equal(game.paused, false);
    assert.equal(game.cinematic, false);
    assert.equal(get("chart").hidden, true);
    assert.equal(get("objective").hidden, false);
  }
  function playScene(name, minimumSeconds) {
    const position = pilot.pos.clone();
    const velocity = pilot.vel.clone();
    assert.equal(game.cinematic, true, name + " must play");
    const skipAttempts = ["Escape", "Enter", "KeyP"];
    let frames = 0;
    while (game.cinematic && frames < 30 * 30) {
      assert.equal(game.paused, false);
      if (frames < skipAttempts.length) {
        const key = skipAttempts[frames];
        game.action(key);
        assert.equal(game.cinematic, true, key + " skipped " + name);
      }
      game.direct(1 / 30, camera);
      assert.deepEqual(pilot.pos, position, name + " displaced the ship");
      assert.deepEqual(pilot.vel, velocity, name + " changed ship velocity");
      assert.ok(camera.position.toArray().every(Number.isFinite));
      assert.ok(camera.quaternion.toArray().every(Number.isFinite));
      frames++;
    }
    assert.ok(frames >= minimumSeconds * 30 - 1, name + " ended early");
    assertFlying();
  }
  playScene("launch and separation", 16);
  return { game, get, pilot, camera, assertFlying, playScene };
}

test("Enter plays the mandatory launch and hands off to flight without a map", (t) => {
  const { game, get, camera, assertFlying } = startFlight(t);
  assertFlying();
  game.tick(1 / 30, camera);
  assertFlying();
  assert.match(get("task").textContent, /wheel/i);
});

test("the shield can be recovered first without a cut or repositioning", (t) => {
  const { game, get, pilot, camera, assertFlying } = startFlight(t);
  game.action("Digit2");
  assertFlying();
  assert.match(get("task").textContent, /shield/i);

  // Supply the lunar standoff in the Earth frame. Physics normally advances
  // the ship separately, before the mission inspects each frame.
  const standoff = origins[1].clone().add(V(-19, 10, -8));
  const velocity = V(0.3, -0.2, 0.1);
  pilot.pos.copy(standoff);
  pilot.vel.copy(velocity);
  game.tick(1 / 30, camera);
  assert.equal(get("interact").disabled, false);
  game.action("KeyX");
  for (let frame = 0; frame < 60; frame++) {
    game.tick(1 / 30, camera);
    assertFlying();
    assert.deepEqual(pilot.pos, standoff);
    assert.deepEqual(pilot.vel, velocity);
  }
  assert.match(get("inventory").textContent, /1\s*\/\s*3/);
  game.action("Digit1");
  game.tick(1 / 30, camera);
  assertFlying();
  assert.match(get("task").textContent, /wheel/i);
  assert.deepEqual(pilot.pos, standoff);
  assert.deepEqual(pilot.vel, velocity);
});
test("commissioning, extraction and grid startup return to the same flight", (t) => {
  const { game, get, pilot, camera, assertFlying, playScene } = startFlight(t);
  const run = (frames) => {
    for (let n = 0; n < frames; n++) {
      game.tick(1 / 30, camera);
      assertFlying();
    }
  };
  const finishInteraction = (name, minimumSeconds) => {
    const position = pilot.pos.clone();
    for (let i = 0; i < 60 && !game.cinematic; i++) {
      game.tick(1 / 30, camera);
      assert.deepEqual(pilot.pos, position);
    }
    playScene(name, minimumSeconds);
    run(1);
  };
  const collect = (site, point) => {
    game.action("Digit" + (site + 1));
    pilot.pos.copy(origins[site]).add(point);
    run(1);
    game.action("KeyX");
    run(46);
  };
  collect(0, V(-13, 6, -38));
  collect(1, V(-19, 10, -8));
  pilot.pos.copy(origins[2]).add(V(-145, 60, -675));
  const lock = () => {
    run(52);
    assert.equal(get("pulse").textContent, "Signal locked");
    game.action("KeyX");
  };
  lock();
  lock();
  finishInteraction("commissioning", 4);
  assert.equal(pilot.carrying, true);
  pilot.pos.copy(origins[2]).add(V(-340, 110, -1499));
  lock();
  finishInteraction("extraction", 13);
  assert.equal(game.online, true);
  assert.equal(pilot.carrying, false);
  run(400);
  pilot.pos.set(9, 1, -54);
  run(1);
  game.action("KeyX");
  finishInteraction("grid startup", 7);
  assert.equal(get("task").textContent, "A new dawn");
  assert.equal(get("story").hidden, true);
});

test("impact recovery retains fitted parts and cancels the previous burn", (t) => {
  const { game, get, pilot, camera, assertFlying } = startFlight(t);
  pilot.pos.set(-13, 6, -38);
  game.tick(1 / 30, camera);
  game.action("KeyX");
  for (let i = 0; i < 50; i++) game.tick(1 / 30, camera);
  const checkpoint = pilot.pos.clone();
  game.action("KeyF");
  pilot.pos.set(40, 0, 0);
  pilot.vel.set(0, 120, 0);
  game.breakup();
  game.recover();
  assertFlying();
  assert.equal(pilot.vel.length(), 0);
  assert.deepEqual(pilot.pos, checkpoint);
  assert.equal(game.steer(new Set()), undefined);
  assert.match(get("inventory").textContent, /1\s*\/\s*3/);
  assert.match(get("task").textContent, /shield/i);
});
