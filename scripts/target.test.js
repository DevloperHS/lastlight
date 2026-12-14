import test from "node:test";
import assert from "node:assert/strict";
import { T, V } from "../src/kit.js";
import { contacts } from "../src/contacts.js";
import { impactDamage } from "../src/damage.js";
import { cutSurface } from "../src/fracture.js";
import { targetBreakup, recoilMotion, scrapes } from "../src/target.js";

function strike() {
  const scene = new T.Scene(),
    object = new T.Group(),
    geometry = new T.BoxGeometry(12, 10, 0.12);
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial());
  object.userData.recoil = [12, 10, 0.12];
  object.add(sheet);
  scene.add(object);
  scene.userData.colliders = [
    { object, center: V(), half: V(6, 5, 0.06), label: "Panel" },
  ];
  const world = contacts(scene);
  const pos = V(2, 0, 2),
    rotation = new T.Quaternion();
  world.advance(pos, V(), rotation, V(), 0.1);
  object.position.z = 3;
  const hit = world.advance(pos, V(), rotation, V(), 0.1);
  return { scene, object, sheet, geometry, hit };
}

test("moving hardware leaves the breach on its rendered surface and recovers cleanly", () => {
  const { scene, object, sheet, geometry, hit } = strike();
  assert.equal(hit.relative.z, -30);
  assert.ok(Math.abs(hit.point.z - 3.06) < 0.003);
  const effect = targetBreakup(scene, hit, impactDamage(hit));
  assert.notEqual(sheet.geometry, geometry);
  const ray = new T.Raycaster(V(2, 0, 8), V(0, 0, -1));
  assert.equal(ray.intersectObject(sheet).length, 0);
  effect.update(0.2);
  assert.ok(object.position.z < 3);
  assert.ok(Math.abs(object.quaternion.y) > 0.01);
  effect.clear();
  assert.equal(sheet.geometry, geometry);
  assert.equal(scene.children.length, 1);
  assert.equal(sheet.children.length, 0);
  assert.equal(object.position.z, 3);
  assert.equal(object.quaternion.y, 0);
});

test("only the struck member of a shared fleet is cut", () => {
  const scene = new T.Scene(),
    g = new T.BoxGeometry(10, 10, 0.1);
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 2);
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(30, 0, 0));
  scene.add(mesh);
  const before = mesh.instanceMatrix.array.slice();
  const undo = cutSurface(scene, V(0, 0, 0.05), V(0, 0, 1), 1, V(5, 0, -2));
  assert.equal(undo.count, 1);
  assert.equal(undo.fragments[0].index, 0);
  assert.deepEqual(mesh.instanceMatrix.array.slice(16), before.slice(16));
  assert.equal(mesh.geometry, g);
  undo();
  assert.deepEqual(mesh.instanceMatrix.array, before);
  assert.equal(mesh.children.length, 0);
});

test("central impact transfers momentum without imparting spin", () => {
  const { hit } = strike();
  hit.point.set(0, 0, 0.06);
  const d = impactDamage(hit);
  const m = recoilMotion(new T.Matrix4(), [12, 10, 0.12], hit, d)(1);
  const velocity = V().setFromMatrixPosition(m);
  assert.ok(velocity.z < 0);
  assert.ok(velocity.multiplyScalar(d.mass).distanceTo(d.impulse) < 1e-8);
  assert.equal(new T.Quaternion().setFromRotationMatrix(m).w, 1);
});

test("survivable touch moves a loose part and settles without restarting", () => {
  const { scene, object, hit } = strike();
  object.name = "Shield";
  hit.relative.set(0, 0, -0.45);
  hit.velocity.copy(hit.relative);
  hit.speed = 0.45;
  hit.damage = impactDamage(hit);
  const grazes = scrapes(),
    pilot = { vel: V() };
  grazes.strike(scene, hit, pilot);
  grazes.update(0.1);
  assert.ok(object.position.z < 3);
  assert.ok(pilot.vel.z > -0.45);
  grazes.clear();
  assert.equal(object.position.z, 3);
  assert.equal(scene.children.length, 1);
});

test("severed span rotates independently and leaves the opposite wing unchanged", () => {
  const { hit, scene, object } = strike();
  const wing = new T.InstancedMesh(
    new T.BoxGeometry(4, 6, 0.1),
    new T.MeshStandardMaterial(),
    16,
  );
  for (let i = 0; i < 16; i++)
    wing.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        (i < 8 ? -1 : 1) * (4 + 4 * (i % 8)),
        0,
        0,
      ),
    );
  object.add(wing);
  hit.object.userData.bay = 9;
  hit.point.set(8, 0, 3.05);
  const before = wing.instanceMatrix.array.slice();
  const effect = targetBreakup(scene, hit, impactDamage(hit));
  effect.update(0.5);
  assert.deepEqual(
    wing.instanceMatrix.array.slice(0, 128),
    before.slice(0, 128),
  );
  assert.notDeepEqual(wing.instanceMatrix.array.slice(-16), before.slice(-16));
  effect.clear();
  assert.deepEqual(wing.instanceMatrix.array, before);
});
