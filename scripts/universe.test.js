import test from "node:test";
import assert from "node:assert/strict";
import { T, V } from "../src/kit.js";
import {
  centers,
  contactBodies,
  course,
  cruiseForce,
  names,
  nearest,
  origins,
  ports,
  power,
  rebase,
} from "../src/universe.js";

test("all frame changes preserve world position, velocity and attitude", () => {
  const start = V(-127.21, 987.14, -39278.64);
  const velocity = V(398, -75, -3610);
  const attitude = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 1.5);
  for (const [a, origin] of origins.entries()) {
    for (const [b, next] of origins.entries()) {
      const pilot = {
        pos: start.clone().sub(origin),
        vel: velocity.clone(),
        rotation: attitude.clone(),
      };
      rebase(pilot, a, b);
      assert.ok(pilot.pos.clone().add(next).distanceTo(start) < 1e-8);
      assert.ok(pilot.vel.equals(velocity));
      assert.ok(pilot.rotation.equals(attitude));
    }
  }
});

function flight(from, to, dt, boost) {
  const pilot = { pos: ports[from].clone().sub(origins[from]), vel: V() };
  const destination = ports[to];
  let frame = from;
  let braked = false;
  for (let t = 0; t < 60; t += dt) {
    const world = pilot.pos.clone().add(origins[frame]);
    const next = nearest(world);
    rebase(pilot, frame, next);
    frame = next;
    const aim = course(world, destination, to, false);
    const a = cruiseForce(aim.clone().sub(world), pilot.vel, boost);
    braked ||= a.dot(pilot.vel) < 0;
    // Match the two half-kicks and drift used during flight.
    pilot.vel.addScaledVector(a, dt / 2);
    pilot.pos.addScaledVector(pilot.vel, dt);
    pilot.vel.addScaledVector(a, dt / 2);
    contactBodies(pilot, frame);
    assert.equal(pilot.impact, undefined);
    const end = pilot.pos.clone().add(origins[frame]);
    assert.ok(end.distanceTo(world) <= dt * (boost ? 5900 : 4300) + 1e-7);
    if (end.distanceTo(destination) < 0.1 && pilot.vel.length() < 0.1) {
      assert.equal(frame, to);
      assert.ok(braked);
      return t + dt;
    }
  }
  assert.fail("Guidance did not settle at the destination within 60 seconds");
}

for (const [from, start] of names.entries()) {
  for (const [to, finish] of names.entries()) {
    if (from === to) continue;
    test(`continuous guidance from ${start} to ${finish}`, () => {
      for (const fps of [24, 30, 60]) {
        const normal = flight(from, to, 1 / fps, false);
        const upgraded = flight(from, to, 1 / fps, true);
        assert.ok(upgraded < normal);
      }
    });
  }
}

test("surface contacts eject the hull, preserving tangential velocity", () => {
  for (const [i, center] of centers.entries()) {
    const radius = [3001, 1099, 960][i];
    const pilot = {
      pos: center
        .clone()
        .sub(origins[i])
        .add(V(radius - 3, 0, 0)),
      vel: V(-22, 4, 1),
    };
    contactBodies(pilot, i);
    const range = pilot.pos.clone().add(origins[i]).distanceTo(center);
    assert.ok(Math.abs(range - radius) < 1e-7);
    assert.ok(Math.abs(pilot.impact.speed - 22) < 1e-8);
    assert.ok(pilot.vel.x > 0 && pilot.vel.x < 22);
    assert.equal(pilot.vel.y, 4);
    assert.equal(pilot.vel.z, 1);
  }
});

test("overdrive boosts deep-space thrust without changing fine control", () => {
  const p = origins[0].clone().lerp(origins[2], 0.5);
  assert.ok(power(p, true) > power(p, false));
  for (const port of ports) assert.equal(power(port, true), power(port, false));
  for (const boost of [true, false]) {
    const velocity = V(0, 0, -1800);
    const a = cruiseForce(V(0, 0, -25), velocity, boost);
    assert.ok(a.dot(velocity) < 0);
    assert.ok(a.length() <= power(p, boost) + 1e-8);
  }
});
