import { targetBreakup } from "./target.js";
import { V } from "./kit.js";
import { createBreakup } from "./breakup.js";

// Keep the camera on the contact point even when a fast sweep ends metres
// beyond it. The impact-time normal points back into unoccupied space.
export function crashSequence(vehicle, pilot, camera, notice) {
  let effect,
    target,
    damage,
    time = -1;
  const eye = V();
  return {
    get active() {
      return time >= 0;
    },
    start(hit, world, scene) {
      time = 0;
      damage = hit.damage;
      const p = pilot.pos.copy(hit.position ?? pilot.pos);
      if (damage) {
        target = targetBreakup(scene, hit, damage);
        pilot.vel
          .copy(hit.velocity)
          .addScaledVector(damage.impulse, -1 / (pilot.carrying ? 850 : 200));
      }
      const n = hit.normal ?? V(0, 1, 0);
      eye.subVectors(camera.position, p);
      if (eye.length() < 2 || eye.length() > 18)
        eye.set(2, 2, 7).applyQuaternion(pilot.rotation);
      eye
        .addScaledVector(n, Math.max(0, 2 - eye.dot(n)))
        .setLength(9 + Math.min(6, (damage?.radius ?? 0) * 1.4))
        .add(p);
      if (world.camera(p, eye) < 3) eye.copy(p).addScaledVector(n, 8);
      pilot.craft.visible = false;
      effect ??= createBreakup(vehicle);
      effect.start(
        p,
        pilot.vel.clone().sub(hit.surface ?? V()),
        n,
        damage?.severity,
      );
      const speed = hit.relative?.length() ?? hit.speed;
      const result = !damage
        ? ""
        : damage.kind === "rock"
          ? "Surface impact"
          : damage.radius === 0
            ? "Surface scuff"
            : damage.radius < 0.8
              ? "Local damage"
              : damage.kind === "panel"
                ? "Panel torn"
                : damage.kind === "machine"
                  ? "Structural damage"
                  : "Hull breach";
      notice.textContent = [
        hit.label,
        speed.toFixed(1) + " m/s",
        damage && Math.round(damage.angle) + "° off normal",
        result,
      ]
        .filter(Boolean)
        .join("  /  ");
      document.body.classList.add("wreck");
    },
    step(dt) {
      time += dt;
      if (time >= 3) {
        target?.clear();
        target = null;
        effect.clear();
        time = -1;
        document.body.classList.remove("wreck");
        return false;
      }
      const p = pilot.pos;
      const boom = eye.clone().sub(p);
      if (damage)
        boom.applyAxisAngle(V(0, 1, 0), 0.18 * time * damage.severity);
      camera.position.copy(p).addScaledVector(boom, 1 + 0.14 * time);
      camera.lookAt(p);
      const kick = 0.035 * Math.exp(-7 * time);
      camera.rotateX(kick * Math.cos(time * 54));
      camera.rotateZ(kick * Math.sin(time * 71));
      target?.update(time);
      effect.update(time);
      return true;
    },
  };
}
