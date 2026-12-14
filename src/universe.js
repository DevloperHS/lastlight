import { V, T } from "./kit.js";
// Origins are fixed in one inertial frame. Only the coordinate representation
// changes at a Voronoi boundary. Neither the flight path nor attitude changes.
export const origins = [V(), V(-4600, -1500, -14000), V(7000, 4300, -62000)];
export const centers = [
  V(0.255, -0.893, -0.445).setLength(3329.63),
  origins[1].clone().add(V(0, -1100, 0)),
  origins[2].clone().add(V(0, 0, -3000)),
];
export const ports = [V(0, 28, 25), V(-19, 95, 24), V(0, 90, -240)].map(
  (p, i) => p.add(origins[i]),
);
export const names = ["Earth orbit", "Lunar foundry", "Solar relay"];
export const metric = (r) =>
  r >= 1000 ? (r / 1000).toFixed(1) + " KM" : Math.round(r) + " M";
export function nearest(p) {
  let best = 0;
  for (let i = 1; i < 3; i++)
    if (p.distanceToSquared(origins[i]) < p.distanceToSquared(origins[best]))
      best = i;
  return best;
}
export function rebase(pilot, old, next) {
  if (old !== next) pilot.pos.add(origins[old]).sub(origins[next]);
}
export function power(p, boost = false) {
  const i = nearest(p),
    d = p.distanceTo(origins[i]);
  return Math.max(
    i === 2 ? 80 : 5,
    Math.min(boost ? 2700 : 1800, (d - (i === 2 ? 2450 : 55)) * 0.95),
  );
}
export function cruiseForce(delta, velocity, upgraded) {
  const distance = delta.length(),
    limit = upgraded ? 2700 : 1800;
  // Independent of the camera. Reduce closing speed before entering RCS range.
  const speed = Math.min(
    upgraded ? 5900 : 4300,
    Math.sqrt(1.35 * limit * distance),
    0.79 * distance,
  );
  return delta
    .clone()
    .setLength(speed)
    .sub(velocity)
    .multiplyScalar(4)
    .clampLength(0, limit);
}
export function contactBodies(pilot, i) {
  const p = pilot.pos.clone().add(origins[i]);
  for (let j = 0; j < 3; j++) {
    if (
      j === 1 &&
      i === 1 &&
      pilot.pos.y > -650 &&
      Math.hypot(pilot.pos.x, pilot.pos.z) < 660
    )
      continue;
    const n = p.clone().sub(centers[j]),
      dist = n.length(),
      r = [3001, 1099, 960][j];
    if (dist >= r) continue;
    n.normalize();
    pilot.pos.addScaledVector(n, r - dist);
    const speed = Math.max(0, -pilot.vel.dot(n));
    if (speed > (pilot.impact?.speed ?? 0.3))
      pilot.impact = {
        speed,
        normal: n,
        position: pilot.pos.clone(),
        velocity: pilot.vel.clone(),
        label: ["Atmosphere", "Lunar crust", "Photosphere"][j],
      };
    pilot.vel.addScaledVector(n, speed * 1.18);
  }
}
// Climb away from the landing pad and approach from above the skyline.
// A waypoint is a steering target only. Never interpolate the player position.
export function course(p, dest, site, local) {
  const start = nearest(p),
    q = p.clone().sub(origins[start]),
    d = p.distanceTo(dest);
  const far = site !== start || q.length() > (site === 2 ? 3600 : 340);
  if (start === 1 && site !== 1 && q.y < 145 && q.length() < 700)
    return origins[1].clone().add(V(-19, 220, -8));
  if (start === 0 && site !== 0 && q.length() < 320 && q.y < 150)
    return origins[0].clone().add(V(-100, 215, 15));
  if (site === 1 && far) return origins[1].clone().add(V(-19, 245, 42));
  if (site === 0 && far) return origins[0].clone().add(V(10, 110, 55));
  if (site === 2 && far) return origins[2].clone().add(V(-145, 110, 140));
  if (
    site === 1 &&
    local &&
    d > 48 &&
    q.y < 65 &&
    Math.hypot(q.x + 19, q.z + 8) > 40
  )
    return origins[1].clone().add(V(-19, 96, -8));
  if (site === 0 && local && q.z < -85 && q.y < 50) return V(10, 90, -40);
  return dest;
}
export function bearing(pilot, dest, world, site, local = true) {
  const target = course(world, dest, site, local),
    delta = target.clone().sub(world);
  if (delta.length() > 1.5)
    pilot.aim.setFromRotationMatrix(
      new T.Matrix4().lookAt(world, target, V(0, 1, 0)),
    );
  return delta;
}
