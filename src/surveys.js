import { V } from "./kit.js";
import { centers, origins, nearest } from "./universe.js";
const missions = ["Earth limb", "Lunar geology", "Solar corona"];
const upgrades = ["Overdrive", "Thermal sink", "Hull repair"];
export function surveys(pilot, award) {
  const el = document.getElementById("survey"),
    complete = new Set();
  let progress = 0,
    last = -1,
    held = false;
  return {
    reset() {
      complete.clear();
      progress = 0;
      held = false;
    },
    toggle() {
      if (!el.hidden && !complete.has(last)) held = !held;
    },
    get boost() {
      return complete.has(0);
    },
    get cooling() {
      return complete.has(1);
    },
    get score() {
      return complete.size * 250;
    },
    update(world, dt, cam) {
      const i = nearest(world),
        direction = centers[i].clone().sub(world);
      if (i !== last) {
        progress = 0;
        last = i;
        held = false;
      }
      const dist = world.distanceTo(origins[i]);
      const visible = dist < [5200, 4600, 8200][i];
      el.hidden = !visible;
      if (!visible) {
        held = false;
        progress = 0;
        return;
      }
      if (complete.has(i)) {
        el.textContent =
          "✓  " + upgrades[i] + "   /   " + complete.size * 250 + " XP";
        return;
      }
      const alignment = cam.getWorldDirection(V()).dot(direction.normalize());
      const fixed = alignment > 0.92;
      if (held && fixed) progress = Math.min(1, progress + dt / 2);
      else progress = Math.max(0, progress - dt * 0.35);
      if (progress >= 1) {
        complete.add(i);
        award(i);
        progress = 0;
        held = false;
      }
      el.textContent =
        missions[i] +
        "   /   " +
        (held
          ? fixed
            ? "Scanning " + Math.floor(progress * 100) + "%"
            : "Aim at " +
              ["Earth", "Moon", "Sun"][i] +
              " · " +
              Math.round(
                (180 / Math.PI) *
                  Math.acos(Math.min(1, Math.max(-1, alignment))),
              ) +
              "°"
          : "N  Survey") +
        "  ·  " +
        upgrades[i];
    },
  };
}
