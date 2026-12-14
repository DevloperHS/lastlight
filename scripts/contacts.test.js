import test from "node:test";
import assert from "node:assert/strict";
import { contacts } from "../src/contacts.js";
import { T, V } from "../src/kit.js";
import { ground } from "../src/regolith.js";

const q = new T.Quaternion();
function fixture(height) {
  const scene = new T.Scene(),
    wall = new T.Group();
  scene.add(wall);
  scene.userData.colliders = height
    ? []
    : [{ object: wall, center: V(), half: V(8, 8, 0.006), label: "Panel" }];
  const world = contacts(scene, height),
    pos = V(0, 0, 4),
    vel = V();
  const step = (dt = 0.1, a = V()) => world.advance(pos, vel, q, a, dt);
  return { wall, world, pos, vel, step };
}
test("a thin panel blocks high speed flight independently of timestep", () => {
  for (const dt of [0.1, 0.02, 1 / 120]) {
    const { pos, vel, step } = fixture();
    vel.z = -200;
    let hit;
    for (let i = 0; i < Math.round(0.1 / dt); i++) hit = step(dt) ?? hit;
    assert.equal(hit.label, "Panel");
    assert.ok(Math.abs(vel.z - 56) < 1e-6);
    assert.ok(pos.z > 5 && pos.z < 6);
  }
});
test("inclined panel removes energy and deflects the craft", () => {
  const { wall, vel, step } = fixture();
  wall.rotation.y = 0.5;
  vel.z = -60;
  assert.ok(step());
  assert.ok(vel.x > 0 && vel.length() < 60);
});
test("a moving obstacle can strike a stationary drone between frames", () => {
  const { wall, vel, step } = fixture();
  step();
  wall.position.z = 10;
  assert.equal(step().speed, 100);
  assert.ok(vel.z > 100);
});
test("loop resets and invisible meshes do not create phantom hits", () => {
  const { wall, step, world } = fixture();
  step();
  wall.position.z = 200;
  assert.equal(step(), undefined);
  wall.position.z = 0;
  world.reset();
  assert.equal(step(), undefined);
  wall.visible = false;
  wall.position.z = 4;
  assert.equal(step(), undefined);
});
test("the chase camera retracts at a wall", () => {
  const { world, pos, step } = fixture();
  step();
  const eye = V(0, 0, -3);
  world.camera(pos, eye);
  assert.ok(eye.z > 0.23 && eye.z < 0.4);
});
test("no drift loss in unobstructed flight", () => {
  const { vel, pos, step } = fixture();
  vel.set(2, 1, 0);
  for (let i = 0; i < 120; i++) step(1 / 60);
  assert.ok(pos.distanceTo(V(4, 2, 4)) < 1e-8);
});
test("free fall on real terrain settles and upward thrust releases contact", () => {
  const { pos, vel, step } = fixture(ground);
  pos.set(-9, 9, 24);
  const g = V(0, -1.62, 0);
  let first;
  for (let i = 0; i < 600; i++) first = step(1 / 60, g) ?? first;
  assert.ok(first);
  assert.ok(Math.abs(pos.y - ground(pos.x, pos.z) - 0.69) < 0.015);
  assert.ok(vel.length() < 0.04);
  step(0.1, V(0, 3.38, 0));
  assert.ok(vel.y > 0.3);
});

test("retired traffic cannot block the camera, warn or hit the pilot", () => {
  const scene = new T.Scene(),
    panel = new T.Object3D(),
    gate = new T.Group();
  scene.add(panel);
  scene.userData.colliders = [
    {
      object: panel,
      gate,
      static: true,
      center: V(),
      half: V(5, 5, 0.02),
      label: "Wing",
    },
  ];
  const world = contacts(scene),
    p = V(0, 0, 5),
    v = V(0, 0, -80);
  assert.equal(world.warning(p, v).label, "Wing");
  assert.ok(world.camera(p, V(0, 0, -5)) < 5);
  gate.visible = false;
  assert.equal(world.warning(p, v), undefined);
  assert.equal(world.camera(p, V(0, 0, -5)), 10);
  assert.equal(world.advance(p, v, q, V(), 0.1), undefined);
  assert.ok(p.z < 0);
});

test("breakup uses the first contact pose and incoming velocity before rebound", () => {
  const { pos, vel, step } = fixture();
  vel.z = -200;
  const hit = step();
  assert.equal(hit.velocity.z, -200);
  assert.ok(hit.position.z < 1 && hit.position.z > 0.8);
  assert.ok(hit.normal.z > 0.99);
  assert.ok(pos.z > hit.position.z && vel.z > 0);
});
