const cargo = [-2.8, 0, 2.8].flatMap((x) =>
  [-2.8, 0, 2.8].map((y) => [x, y, 0, 1.46]),
);
import { T, V } from "./kit.js";

// Local hull, outboard RCS pods and dish. All distances are metres.
const hull = [
  [0, 0, 0, 0.69],
  [0, 0, -0.51, 0.39],
  [0, 0, 0.49, 0.37],
  [-0.97, 0, 0, 0.42],
  [0.97, 0, 0, 0.42],
  [-0.33, 0.63, -0.21, 0.32],
];
const packed = hull.concat(
  [-1.26, -0.88, 0.88, 1.26].flatMap((x) =>
    [0.46, 0.748].map((y) => [x, y, 0.23, 0.205]),
  ),
);
const X = V(),
  D = V(),
  P = V(),
  N = V(),
  A = V(),
  S = V(),
  Q = new T.Quaternion();
const skin = 0.002;

function shape(c) {
  return {
    ...c,
    at: V(),
    travel: V(),
    size: V(),
    inverse: new T.Quaternion(),
    live: false,
  };
}
function sync(b, dt) {
  for (let p = b.object; p; p = p.parent)
    if (!p.visible) {
      b.live = false;
      return;
    }
  const matrix = b.object.matrixWorld;
  matrix.decompose(P, Q, S);
  b.travel.copy(b.at).negate();
  b.at.copy(b.center).applyMatrix4(matrix);
  b.travel.add(b.at);
  // A loop or site reset is a discontinuity, never a sweep across the scene.
  if (!dt || !b.live || b.travel.length() > dt * (b.maxSpeed ?? 700) + 0.8)
    b.travel.setScalar(0);
  b.size.copy(b.half).multiply(S);
  b.size.set(Math.abs(b.size.x), Math.abs(b.size.y), Math.abs(b.size.z));
  b.inverse.copy(Q).invert();
  b.extent = b.size.length() + b.travel.length();
  b.live = true;
}

// Conservative advancement against the rounded Minkowski sum of a box
// and a sphere. Work in the box's translating frame so either can hit first.
function sweep(b, start, delta, r, elapsed, span, best) {
  X.subVectors(start, b.at)
    .addScaledVector(b.travel, 1 - elapsed)
    .applyQuaternion(b.inverse);
  D.copy(delta).addScaledVector(b.travel, -span).applyQuaternion(b.inverse);
  const h = b.size;
  let f = 0;
  for (let i = 0; i < 18 && f <= best; i++) {
    P.copy(X).addScaledVector(D, f);
    N.copy(P).clamp(A.copy(h).negate(), h).sub(P).negate();
    let distance = N.length();
    if (distance > 1e-9) N.divideScalar(distance);
    else {
      const dx = h.x - Math.abs(P.x),
        dy = h.y - Math.abs(P.y),
        dz = h.z - Math.abs(P.z);
      const k = dx <= dy && dx <= dz ? "x" : dy <= dz ? "y" : "z";
      N.setScalar(0);
      N[k] = Math.sign(P[k]) || 1;
      distance = -Math.min(dx, dy, dz);
    }
    const approach = -D.dot(N),
      gap = distance - r;
    if (gap < 1e-6) {
      if (approach <= 0 && gap >= -1e-6) return;
      return {
        f,
        n: N.clone().applyQuaternion(Q.copy(b.inverse).invert()),
        depth: Math.max(0, -gap),
        body: b,
        label: b.label,
      };
    }
    if (approach <= 0) return;
    f += gap / approach;
  }
}

function terrain(height, start, d, r, best) {
  const steps = Math.max(1, Math.ceil((Math.hypot(d.x, d.z) * best) / 0.16));
  const gap = (u) =>
    start.y + u * d.y - r - height(start.x + d.x * u, start.z + d.z * u);
  for (let j = 0; j <= steps; j++) {
    let f = (best * j) / steps;
    if (gap(f) > 0) continue;
    let lo = (best * (j - 1)) / steps;
    if (j)
      for (let i = 0; i < 12; i++) {
        const m = (lo + f) / 2;
        if (gap(m) > 0) lo = m;
        else f = m;
      }
    const x = start.x + d.x * f,
      z = start.z + d.z * f,
      e = 0.06;
    const n = V(
      height(x - e, z) - height(x + e, z),
      2 * e,
      height(x, z - e) - height(x, z + e),
    ).normalize();
    return { f, n, depth: -gap(f) * n.y, label: "REGOLITH" };
  }
}

export function contacts(scene, height) {
  const fixed = [],
    moving = [],
    near = [];
  scene.updateMatrixWorld(true);
  for (const c of scene.userData.colliders ?? []) {
    const b = shape(c);
    if (c.static) {
      sync(b, 0);
      fixed.push(b);
    } else moving.push(b);
  }
  function candidates(pos, reach) {
    near.length = 0;
    for (const group of [fixed, moving])
      for (const b of group) {
        if (
          b.live &&
          b.at.distanceToSquared(pos) < (reach + b.extent) ** 2 &&
          b.gate?.visible !== false
        )
          near.push(b);
      }
  }
  let valid = false;
  function trace(start, d, r, elapsed, span) {
    let hit = height ? terrain(height, start, d, r, 1) : undefined;
    for (const b of near) {
      const next = sweep(b, start, d, r, elapsed, span, hit?.f ?? 1);
      if (next) hit = next;
    }
    return hit;
  }
  return {
    reset() {
      valid = false;
    },
    advance(pos, vel, rotation, accel, dt, carrying = false, loaded = false) {
      scene.updateMatrixWorld();
      for (const b of moving) sync(b, valid ? dt : 0);
      valid = true;
      if (dt <= 0) return;
      const parts = (carrying ? cargo : loaded ? packed : hull).map(
        ([x, y, z, r]) => ({
          offset: V(x, y, z).applyQuaternion(rotation),
          r,
        }),
      );
      vel.addScaledVector(accel, dt * 0.5);
      let elapsed = 0,
        impact,
        support;
      for (let bounce = 0; bounce < 8 && elapsed < 1; bounce++) {
        const span = 1 - elapsed,
          d = vel.clone().multiplyScalar(dt * span);
        candidates(pos, (carrying ? 5.6 : loaded ? 1.8 : 1.5) + d.length());
        let hit;
        for (const { offset, r } of parts) {
          const next = trace(pos.clone().add(offset), d, r, elapsed, span);
          if (
            next &&
            (!hit ||
              next.f < hit.f ||
              (next.f === hit.f && next.depth > hit.depth))
          )
            hit = { ...next, offset, r };
        }
        if (!hit) {
          pos.add(d);
          break;
        }
        const { f, n, depth, body } = hit;
        pos
          .addScaledVector(d, f)
          .addScaledVector(n, depth + (body ? skin : 0.00001));
        elapsed += span * f;
        const surface = body ? body.travel.clone().divideScalar(dt) : V();
        const relative = vel.clone().sub(surface);
        const speed = -relative.dot(n);
        if (speed <= 0) continue;
        const tangent = relative.clone().addScaledVector(n, speed);
        const restitution = speed < 0.65 ? 0 : body ? 0.28 : 0.12;
        const friction = body ? 0.21 : 0.56;
        tangent.multiplyScalar(
          Math.max(
            0,
            1 -
              (friction * (1 + restitution) * speed) /
                Math.max(1e-9, tangent.length()),
          ),
        );
        vel
          .copy(surface)
          .add(tangent)
          .addScaledVector(n, speed * restitution);
        if (!body && speed < 0.65 && n.y > 0.85) support = n;
        if (!impact || speed > impact.speed) {
          // Move the impact point into the rendered (end-of-step) target
          // frame. At orbital speeds even half a frame can be several metres.
          const position = pos
            .clone()
            .addScaledVector(surface, (1 - elapsed) * dt);
          impact = {
            object: body?.object,
            point: position.clone().add(hit.offset).addScaledVector(n, -hit.r),
            relative,
            surface,
            speed,
            normal: n.clone(),
            position,
            velocity: relative.clone().add(surface),
            label: hit.label,
            torque: hit.offset.cross(n),
          };
        }
      }
      vel.addScaledVector(accel, dt * 0.5);
      if (
        support &&
        vel.length() < 0.14 &&
        accel.dot(support) < 0 &&
        Math.hypot(accel.x, accel.z) < 0.01
      )
        vel.setScalar(0);
      return impact;
    },
    warning(pos, velocity, radius = 1) {
      const path = velocity.clone().multiplyScalar(1.75).clampLength(0, 160);
      if (path.length() < 2) return;
      candidates(pos, path.length() + radius);
      const hit = trace(pos, path, radius, 1, 0);
      if (hit && path.dot(hit.n) < -0.5)
        return { label: hit.label, distance: path.length() * hit.f };
    },
    camera(pos, eye) {
      const d = eye.clone().sub(pos);
      candidates(pos, d.length() + 0.3);
      const hit = trace(pos, d, 0.24, 1, 0);
      if (hit) eye.copy(pos).addScaledVector(d, Math.max(0, hit.f - 0.005));
      return eye.distanceTo(pos);
    },
  };
}
