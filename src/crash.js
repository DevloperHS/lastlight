import { V } from "./kit.js";
import { createBreakup } from "./breakup.js";

// Keep the camera on the contact point even when a fast sweep ends metres
// beyond it. The impact-time normal points back into unoccupied space.
export function crashSequence(vehicle, pilot, camera, notice) {
  let effect,
    time = -1;
  const eye = V();
  return {
    get active() {
      return time >= 0;
    },
    start(hit, world) {
      time = 0;
      const p = pilot.pos.copy(hit.position ?? pilot.pos);
      const n = hit.normal ?? V(0, 1, 0);
      eye.subVectors(camera.position, p);
      if (eye.length() < 2 || eye.length() > 18)
        eye.set(2, 2, 7).applyQuaternion(pilot.rotation);
      eye
        .addScaledVector(n, Math.max(0, 2 - eye.dot(n)))
        .setLength(9)
        .add(p);
      if (world.camera(p, eye) < 3) eye.copy(p).addScaledVector(n, 8);
      pilot.craft.visible = false;
      effect ??= createBreakup(vehicle);
      effect.start(p, hit.velocity ?? pilot.vel, n);
      notice.textContent = hit.label + "  /  " + hit.speed.toFixed(1) + " m/s";
      document.body.classList.add("wreck");
    },
    step(dt) {
      time += dt;
      if (time >= 3) {
        effect.clear();
        time = -1;
        document.body.classList.remove("wreck");
        return false;
      }
      const p = pilot.pos;
      camera.position.copy(eye).lerp(p, -0.12 * time);
      camera.lookAt(p);
      const kick = 0.035 * Math.exp(-7 * time);
      camera.rotateX(kick * Math.cos(time * 54));
      camera.rotateZ(kick * Math.sin(time * 71));
      effect.update(time);
      return true;
    },
  };
}
