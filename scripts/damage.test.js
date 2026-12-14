import test from "node:test";
import assert from "node:assert/strict";
import { V } from "../src/kit.js";
import { impactDamage } from "../src/damage.js";

function hit(speed, slide = 0, label = "Stage hull") {
  return { label, speed, normal: V(0, 1, 0), relative: V(slide, -speed, 0) };
}

test("a direct strike transfers momentum and damage rises with speed", () => {
  const tap = impactDamage(hit(0.25));
  const strike = impactDamage(hit(8.6));
  const fast = impactDamage(hit(30));
  assert.equal(tap.radius, 0);
  assert.equal(strike.angle, 0);
  assert.ok(strike.impulse.y < 0);
  assert.ok(Math.abs(strike.radius - 1.8) < 0.05);
  assert.ok(fast.radius > strike.radius && fast.severity > strike.severity);
  assert.ok(fast.energy <= 0.5 * 200 * 30 ** 2);
});

test("a grazing strike tears less at equal speed and obeys friction limits", () => {
  const direct = impactDamage(hit(10));
  const incoming = hit(2, Math.sqrt(96));
  const graze = impactDamage(incoming);
  assert.ok(graze.angle > 78 && graze.angle < 79);
  assert.ok(graze.radius < direct.radius && graze.energy < direct.energy);
  assert.ok(graze.impulse.x > 0);
  assert.ok(graze.impulse.x <= -0.21 * graze.impulse.y + 1e-8);
  assert.equal(incoming.relative.y, -2);
  assert.equal(incoming.normal.y, 1);
  assert.equal(impactDamage(hit(0, 100)).energy, 0);
});

test("light panels fail more readily and cargo increases effective mass", () => {
  const panel = impactDamage(hit(3, 0, "Collector wing"));
  const hull = impactDamage(hit(3));
  assert.ok(panel.radius > hull.radius);
  assert.ok(panel.mass < hull.mass);
  assert.ok(impactDamage(hit(3), true).energy > hull.energy);
  assert.equal(impactDamage(hit(4, 0, "REGOLITH")).kind, "rock");
  assert.equal(impactDamage(hit(4, 0, "Rover")).kind, "machine");
});
