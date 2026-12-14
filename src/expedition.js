import { T, V, box, group, alloy, dark, gold, ivory, cell } from "./kit.js";

const legs = [
  [
    0,
    "The lost recorder",
    "The swarm went silent. Recover the flight log beside the open bay.",
    [-13, 6, -42],
    "Recover log",
    "Flight log secured",
    "The last packet came from a solar relay. Collect its spare heat shield at the lunar plant.",
  ],
  [
    1,
    "A shield for the crossing",
    "Find the service pallet above the lunar tanks. Avoid the moving rover.",
    [-19, 10, -13],
    "Fit shield",
    "Shield fitted",
    "The relay is still broadcasting. Close in, copy its memory, then get clear before the shield overheats.",
  ],
  [
    2,
    "Into the light",
    "Reach the damaged relay. Use infrared to read its memory.",
    [-340, 110, -1510],
    "Copy memory",
    "Memory recovered",
    "Turn back toward the outer beacon. The shield keeps heating until you pull away.",
  ],
  [
    2,
    "Bring it home",
    "Escape the heat and send the recovered map to Earth.",
    [175, 90, -110],
    "Transmit",
    "Signal restored",
    "Earth has the map. The missing collectors are back on the network.",
  ],
];
const sun = V(0, 0, -3000);
const $ = (id) => document.getElementById(id);
const set = (id, str) => {
  if ($(id).textContent !== str) $(id).textContent = str;
};
export function guidance(delta, velocity, limit) {
  const range = delta.length();
  const desired = delta
    .clone()
    .normalize()
    .multiplyScalar(Math.min(Math.sqrt(1.25 * limit * range), range * 1.35));
  return desired.sub(velocity).multiplyScalar(4).clampLength(0, limit);
}
export function temperature(heat, range, dt) {
  return Math.max(
    0,
    heat + dt * (7.5 * (1800 / Math.max(958, range)) ** 2 - 7.7),
  );
}
function beacon(scene, index) {
  const root = group(scene, ...legs[index][3]);
  const size = [0.84, 1.25, 4, 3][index];
  root.scale.setScalar(size);
  box(root, dark, 0, 0, 0, 1.44, 1.35, 1);
  box(root, gold, 0, 0, 0.52, 1.26, 1.19, 0.09);
  for (const side of [-1, 1]) {
    box(root, alloy, side * 0.68, 0, 0.56, 0.085, 1.46, 0.1);
    box(root, ivory, 0, side * 0.64, 0.56, 1.4, 0.062, 0.08);
    if (index > 1) {
      box(root, alloy, side * 1.93, 0, 0, 2.44, 0.11, 0.12);
      for (let i = 0; i < 3; i++) {
        if (index === 2 && side === 1 && i === 2) continue;
        box(root, cell, side * (1.2 + i * 0.87), 0, 0.09, 0.84, 1.42, 0.035);
      }
    }
  }
  for (let i = 0; i < 6; i++)
    box(root, alloy, 0, i * 0.11 - 0.28, 0.6, 0.85, 0.046, 0.1);
  box(root, alloy, -0.47, 1.01, 0, 0.034, 0.9, 0.035);
  const lamp = new T.MeshBasicMaterial({ color: 0xffab54 });
  box(root, lamp, 0, 0.47, 0.605, 0.38, 0.065, 0.04);
  const solid = (x, w) =>
    (scene.userData.colliders ??= []).push({
      object: root,
      center: V(x, 0, 0),
      half: V(w, 0.7, x ? 0.09 : 0.63),
      label: "Beacon",
    });
  solid(0, 0.72);
  if (index > 1) {
    solid(-2.06, 1.3);
    solid(index === 2 ? 1.63 : 2.06, index === 2 ? 0.87 : 1.3);
  }
  if (index === 3) root.rotation.y = Math.PI;
  root.visible = false;
  return root;
}
export function expedition(scenes, pilot, travel, infrared) {
  const nodes = legs.map(([id], i) => beacon(scenes[id].scene, i));
  let pulses = 0,
    phase = 0,
    miss = 0,
    ready = false;
  let index = 0,
    state = "free",
    lock = false,
    heat = 0,
    hull = 100,
    scan = 0,
    reading = false,
    elapsed = 0;
  const marker = $("marker"),
    panel = $("objective"),
    dialog = $("story");
  function switchMode(next) {
    state = next;
    const active = next !== "free";
    document.body.classList.toggle("playing", active);
    panel.hidden = marker.hidden = next !== "fly";
    dialog.hidden = next === "free" || next === "fly";
    set("mode", active ? "Free flight" : "Adventure");
    nodes.forEach((node, i) => (node.visible = active && i === index));
    lock = reading = ready = false;
    scan = phase = pulses = miss = 0;
    $("sync").hidden = true;
  }
  function begin(i, retry = false) {
    index = i;
    document.querySelector("main").hidden = false;
    if (!i) elapsed = 0;
    if (i !== 3 || retry) {
      heat = 0;
      hull = 100;
      travel(legs[i][0]);
    }
    switchMode("fly");
    set("chapter", "LAST LIGHT   /   0" + (i + 1) + " OF 04");
    set("task", legs[i][1]);
    set("brief", legs[i][2]);
  }
  function show(title, text, cta) {
    set("storyTitle", title);
    set("storyText", text);
    set("continue", cta);
  }
  function fail(reason) {
    switchMode("lost");
    show("Contact lost", reason, "Retry sector");
  }
  function delta() {
    const p = nodes[index].position.clone();
    // Standoff on the accessible side of each equipment rack.
    p.z += [4, 5, 19, -16][index];
    return p.sub(pilot.pos);
  }
  function capture() {
    if (!ready || reading || miss > 0) return;
    if (index === 2) {
      if (phase < 0.32 || phase > 0.68) {
        miss = 0.8;
        heat += 8;
        return;
      }
      pulses++;
      phase = 0;
      if (pulses < 2) return;
    }
    reading = true;
  }
  function action(key) {
    if (key === "KeyM") {
      if (state === "free") begin(0);
      else {
        switchMode("free");
        travel(legs[index][0]);
      }
      return true;
    }
    if (state === "free") return false;
    if (key === "KeyR") {
      begin(index === 3 ? 2 : index, true);
      return true;
    }
    if (key === "Enter") {
      if (state === "lost") begin(index === 3 ? 2 : index, true);
      else if (state === "done") begin(0);
      else if (state === "next") begin(index + 1);
      else capture();
      return true;
    }
    if (key === "KeyF" && state === "fly") lock = !lock;
    if (key === "KeyX" && state === "fly") capture();
    return /^(Digit[123]|KeyT|KeyF|KeyX)$/.test(key);
  }
  function steer(keys) {
    if (state !== "fly") return;
    if ([...keys].some((k) => /^(Key[WASDB]|Arrow.*|Space|Control.*)$/.test(k)))
      lock = false;
    if (!lock) return;
    const d = delta();
    const look = nodes[index].position;
    pilot.aim.setFromRotationMatrix(
      new T.Matrix4().lookAt(pilot.pos, look, V(0, 1, 0)),
    );
    return guidance(d, pilot.vel, index < 2 ? 5 : 80);
  }
  function tick(dt, cam) {
    if (state !== "fly") return;
    elapsed += dt;
    if (pilot.impact)
      hull = Math.max(0, hull - Math.max(0, pilot.impact.speed - 1.5) * 4);
    if (index >= 2) heat = temperature(heat, pilot.pos.distanceTo(sun), dt);
    if (hull <= 0)
      return fail(
        "The impact destroyed the drone. Brake before you reach the hardware.",
      );
    if (heat >= 100 || pilot.pos.distanceTo(sun) < 960)
      return fail(
        "The shield overheated. Transfer the memory and leave the inner orbit quickly.",
      );
    const d = delta(),
      dist = d.length(),
      speed = pilot.vel.length(),
      limit = index < 2 ? 2 : 7;
    const close = dist < (index < 2 ? 6 : 32),
      slow = speed <= limit,
      mode = index !== 2 || infrared();
    ready = close && slow && mode;
    const sync = ready && index === 2 && !reading;
    $("sync").hidden = !sync;
    miss = Math.max(0, miss - dt);
    if (sync) {
      phase = (phase + dt / 4) % 1;
      $("needle").style.left = phase * 100 + "%";
      set(
        "pulse",
        miss
          ? "Missed pulse · +8% heat"
          : phase >= 0.32 && phase <= 0.68
            ? "Signal locked"
            : "Wait for the green band",
      );
    }
    set(
      "brief",
      sync
        ? "Press X in the green band twice to recover both packets."
        : legs[index][2],
    );
    if (!ready) {
      reading = false;
      scan = 0;
      pulses = 0;
    }
    if (reading) scan += dt;
    if (scan >= 2) {
      switchMode(index === 3 ? "done" : "next");
      show(
        legs[index][5],
        legs[index][6] +
          (index === 3 ? "   Flight time " + Math.ceil(elapsed) + " s." : ""),
        ["Transfer to Moon", "Enter solar orbit", "Start return", "Fly again"][
          index
        ],
      );
      return;
    }
    cam.updateMatrixWorld();
    const projected = nodes[index].position.clone().project(cam);
    const behind = projected.z > 1;
    const x = behind
      ? Math.sign(projected.x || 1) * -0.92
      : T.MathUtils.clamp(projected.x, -0.89, 0.89);
    const y = behind ? 0 : T.MathUtils.clamp(projected.y, -0.68, 0.72);
    marker.style.left = 50 + 50 * x + "%";
    marker.style.top = 50 - 50 * y + "%";
    marker.classList.toggle("ready", ready);
    set("range", (behind ? "BEHIND  ·  " : "") + Math.round(dist) + " M");
    set(
      "condition",
      (heat > 70 ? "HOT  ·  HULL " : "HULL ") +
        Math.ceil(hull) +
        "%" +
        (index >= 2 ? "   /   HEAT " + Math.floor(heat) + "%" : ""),
    );
    $("condition").classList.toggle("hot", heat > 70 || hull < 40);
    set("assist", lock ? "F   Release guidance" : "F   Guide to target");
    $("interact").disabled = !ready || reading;
    set(
      "interact",
      reading
        ? "Linking  " + Math.floor(scan * 50) + "%"
        : !close
          ? "Approach target"
          : !slow
            ? "B   Brake below " + limit + " m/s"
            : !mode
              ? "I   Switch to infrared"
              : sync
                ? "X   Capture packet " + (pulses + 1) + "/2"
                : "X   " + legs[index][4],
    );
  }
  return {
    begin,
    action,
    steer,
    tick,
    get paused() {
      return !["free", "fly"].includes(state);
    },
    get active() {
      return state !== "free";
    },
    cancel() {
      lock = false;
    },
  };
}
