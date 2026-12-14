import { T, V } from "./kit.js";
import { cutSurface } from "./fracture.js";
import { makeWreckage } from "./wreckage.js";

// Angular impulse about the target's centre of mass in the principal axes
// of a box. The visual replay runs in the pre-impact frame of the target.
export function recoilMotion(matrix, dimensions, hit, damage) {
  const centre = V(),
    rotation = new T.Quaternion(),
    scale = V();
  matrix.decompose(centre, rotation, scale);
  const [x, y, z] = dimensions.map((d, i) => d * scale.getComponent(i));
  const spin = hit.point
    .clone()
    .sub(centre)
    .cross(damage.impulse)
    .applyQuaternion(rotation.clone().invert())
    .divide(V(y * y + z * z, x * x + z * z, x * x + y * y))
    .multiplyScalar(12 / damage.mass)
    .applyQuaternion(rotation);
  const velocity = damage.impulse.clone().divideScalar(damage.mass);
  if (hit.label === "Rover") {
    velocity.y = 0;
    spin.x = spin.z = 0;
  }
  const axis = spin.clone().normalize(),
    pose = new T.Matrix4();
  return (t) => {
    const delta = new T.Quaternion().setFromAxisAngle(axis, spin.length() * t);
    return pose.compose(
      centre.clone().addScaledVector(velocity, t),
      delta.multiply(rotation),
      scale,
    );
  };
}

export function recoilRoot(hit) {
  for (let node = hit.object; node; node = node.parent)
    if (node.userData.recoil) return node;
}

function recoil(hit, damage, cut) {
  const root = recoilRoot(hit);
  if (root) {
    const base = root.matrixWorld.clone(),
      inverse = root.parent.matrixWorld.clone().invert();
    const motion = recoilMotion(base, root.userData.recoil, hit, damage);
    const pose = new T.Matrix4();
    return (t) =>
      pose
        .multiplyMatrices(inverse, motion(t))
        .decompose(root.position, root.quaternion, root.scale);
  }
  // Individual members of an instanced swarm have independent trajectories.
  const slot = hit.object?.userData.instance;
  if (!slot) return;
  const fragment = cut.fragments.find(
    (f) => f.source === slot.mesh && f.index === slot.index,
  );
  const mesh = fragment?.mesh ?? slot.mesh,
    index = fragment ? 0 : slot.index;
  const base = new T.Matrix4(),
    local = mesh.matrixWorld.clone().invert();
  mesh.getMatrixAt(index, base);
  const motion = recoilMotion(
    base.premultiply(mesh.matrixWorld),
    [68, 24, 4],
    hit,
    damage,
  );
  return (t) => {
    mesh.setMatrixAt(index, motion(t).premultiply(local));
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export function targetBreakup(scene, hit, damage) {
  const { radius, kind } = damage;
  const root = recoilRoot(hit);
  const cut = cutSurface(
    root ?? scene,
    hit.point,
    hit.normal,
    kind === "rock" ? 0 : radius,
    hit.relative,
  );
  const move = recoil(hit, damage, cut);
  const separate = severWing(root, hit, damage, cut);
  const pieces = radius > 0 ? makeWreckage(scene, hit, damage) : null;
  return {
    update(t) {
      move?.(t);
      separate?.(t);
      pieces?.update(t);
    },
    clear() {
      move?.(0);
      separate?.(0);
      pieces?.clear();
      cut();
    },
  };
}

// Survivable scrapes keep flight running. Loose equipment reacts to the
// impulse, then its station keeping settles it back to its assigned pose.
// The actual transform is sampled by the contact solver on each frame.
export function scrapes() {
  const events = [];
  function strike(scene, hit, pilot) {
    const damage = hit.damage;
    const root = recoilRoot(hit);
    const dynamic = root && (root.name || hit.label === "Receiver");
    if (dynamic) {
      pilot.vel
        .copy(hit.velocity)
        .addScaledVector(damage.impulse, -1 / (pilot.carrying ? 850 : 200));
    }
    if (events.some((e) => e.object === hit.object)) return;
    const motion = dynamic ? recoil(hit, damage, { fragments: [] }) : null;
    const pieces = damage.radius > 0 ? makeWreckage(scene, hit, damage) : null;
    if (!motion && !pieces) return;
    events.push({ object: hit.object, motion, pieces, age: 0 });
  }
  function update(dt) {
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i];
      e.age += dt;
      if (e.age >= 2.5) {
        e.motion?.(0);
        e.pieces?.clear();
        events.splice(i, 1);
      } else {
        e.motion?.(e.age * Math.exp(-2.8 * e.age));
        e.pieces?.update(e.age);
      }
    }
  }
  return { strike, update, clear: () => update(Infinity) };
}
// Articulated wings are built from eight bays on each side. Once the
// spar fails, the outer span has its own centre of mass and angular rate.
export function severWing(root, hit, damage, cut) {
  const bay = hit.object?.userData.bay;
  if (bay == null || !root || damage.radius < 2) return;
  const end = bay < 8 ? 8 : 16;
  const outer = bay + 1;
  if (outer === end) return;
  const bindings = [];
  const origin = V(),
    axis = V(0, 0, 1);
  for (const source of root.children) {
    if (!source.isInstancedMesh || source.count !== 16) continue;
    for (let index = outer; index < end; index++) {
      const replacement = cut.fragments.find(
        (part) => part.source === source && part.index === index,
      );
      const mesh = replacement?.mesh ?? source,
        slot = replacement ? 0 : index;
      const pose = new T.Matrix4();
      mesh.getMatrixAt(slot, pose);
      bindings.push({ mesh, slot, pose });
      origin.add(V().setFromMatrixPosition(pose));
    }
  }
  if (!bindings.length) return;
  origin.divideScalar(bindings.length);
  const local = root.matrixWorld.clone().invert();
  const direction = damage.impulse.clone().transformDirection(local);
  const arm = hit.point.clone().applyMatrix4(local).sub(origin);
  const omega = arm.cross(direction);
  if (omega.lengthSq() > 1e-8) axis.copy(omega).normalize();
  const mass = (end - outer) * 38;
  const speed = Math.sqrt((2 * damage.energy * 0.06) / mass);
  const rate = (speed * omega.length() * 6) / ((end - outer) ** 2 * 16 + 45);
  const centre = V(),
    rotation = new T.Matrix4(),
    offset = new T.Matrix4();
  return (t) => {
    rotation.makeRotationAxis(axis, rate * t);
    centre
      .copy(origin)
      .applyMatrix4(rotation)
      .negate()
      .add(origin)
      .addScaledVector(direction, speed * t);
    rotation.setPosition(centre);
    for (const { mesh, slot, pose } of bindings) {
      mesh.setMatrixAt(slot, offset.multiplyMatrices(rotation, pose));
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
