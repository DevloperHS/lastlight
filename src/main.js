import { expedition } from "./expedition";
import { contacts } from "./contacts";
import { ground } from "./regolith";
import { study } from "./study";
import { optics, reflectionProbe } from "./optics";
import { direct } from "./director";
import { T, V, radiator } from "./kit";
import { sky } from "./sky";
import { earth } from "./orbit";
import { moon } from "./moon";
import { swarm } from "./swarm";
import { drone } from "./drone";
import { cockpit } from "./sound";
const audio = cockpit();
const params = new URLSearchParams(location.search),
  round = params.get("round"),
  movie = params.has("record");
const $ = (s) => document.querySelector(s);
const renderer = new T.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: !!round || params.has("study"),
});
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const canvas = renderer.domElement;
document.body.prepend(canvas);
const cam = new T.PerspectiveCamera(52, 1, 0.15, 260000),
  pilot = drone();
const surfacesReady = new Promise((resolve) => {
  T.DefaultLoadingManager.onLoad = resolve;
});
const skyLoading = sky();
const scenes = [earth, moon, swarm].map((build, i) => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xfff6e9, i === 2 ? 0.2 : 3.7);
  sun.position.set(
    ...[
      [-105, 50, 52],
      [89, 64, 57],
      [0, 0, -105],
    ][i],
  );
  if (i === 0) sun.color.set(0xffe1be);
  sun.castShadow = i !== 2;
  if (i !== 2) {
    sun.target.position.set(...(i === 0 ? [0, 0, -69] : [-16, 0, -42]));
    sun.position.add(sun.target.position);
    scene.add(sun.target);
  }
  const extent = i === 0 ? 78 : 108;
  sun.shadow.radius = 1.2;
  Object.assign(sun.shadow.camera, {
    left: -extent,
    right: extent,
    top: extent,
    bottom: -extent,
    near: 0.1,
    far: 360,
  });
  sun.shadow.mapSize.set(3072, 3072);
  sun.shadow.bias = -0.000095;
  sun.shadow.normalBias = 0.012;
  scene.add(
    sun,
    new T.HemisphereLight(0xdce8ff, 0x98a6bd, [0.135, 0.046, 0.09][i]),
  );
  return { scene, sun, update: build(scene) };
});
// Millimetre-scale self-shadowing on the moving instrument package.
const vehicle = new T.Scene(),
  localKey = new T.DirectionalLight(),
  bounce = new T.HemisphereLight(0xb7cde8, 0xb1c0d3, 0.11);
vehicle.add(pilot.craft, localKey, localKey.target, bounce);
localKey.castShadow = true;
localKey.shadow.mapSize.set(1024, 1024);
Object.assign(localKey.shadow.camera, {
  left: -1.7,
  right: 1.7,
  bottom: -1.7,
  top: 1.7,
  near: 0.1,
  far: 12,
});
localKey.shadow.normalBias = 0.0018;
localKey.shadow.bias = -0.000045;
const backdrop = await skyLoading;
await surfacesReady;
const lens = optics(renderer, movie);
for (const site of [0, 1])
  reflectionProbe(renderer, backdrop, scenes[site].scene, site);
let notice = 0;
let site = 0,
  t = 0,
  nose = false,
  ir = false,
  link = false,
  prev = performance.now(),
  drag = false;
const keys = new Set(),
  names = ["700 KM  /  TERMINATOR", "LUNAR SURFACE", "INNER SWARM"];
const views = [
  [
    [0, 1, 0],
    [0, 0, -80],
  ],
  [
    [-3, 10, -34],
    [-21, 7, -56],
  ],
  [
    [-9, 11, 24],
    [1.5, 6.5, -36],
  ],
  [
    [-71, 97, 30],
    [-42, 0, -73],
  ],
  [
    [0, 0, 0],
    [0, 0, -3000],
  ],
  [
    [630, -200, -310],
    [120, 40, -3000],
  ],
];
function view(i, u = 0) {
  site = Math.floor(i / 2);
  const [from, to] = views[i],
    next = views[i + 1] || views[i];
  cam.position.set(...from).lerp(V(...next[0]), u);
  cam.lookAt(V(...to).lerp(V(...next[1]), u));
  pilot.pos.copy(cam.position);
  pilot.rotation.copy(cam.quaternion);
  pilot.vel.setScalar(0);
  pilot.reset();
  scenes[site].world?.reset();
  notice = 0;
  $("#impact").textContent = "";

  $("#alt").textContent = names[site];
  document
    .querySelectorAll("nav button")
    .forEach((el, j) => el.classList.toggle("active", j === site));
}
function size(w = innerWidth, h = innerHeight) {
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  cam.fov = Math.min(
    94,
    Math.max(52, (360 / Math.PI) * Math.atan(0.62 / cam.aspect)),
  );
  cam.updateProjectionMatrix();
}
function render(dt, clean = false, mask = false) {
  const { scene, update } = scenes[site];
  if (clean || params.has("study")) update(t, link && !clean);
  if (clean) pilot.craft.visible = false;
  const front = cam.getWorldDirection(V());
  const halfDiagonal = Math.atan(
    Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(cam.aspect, 1),
  );
  const solarDirection = V(0, 0, -3000).sub(cam.position);
  const solarAngle = Math.asin(Math.min(1, 958.2 / solarDirection.length()));
  const bright =
    (site === 2
      ? front.angleTo(solarDirection) <= halfDiagonal + solarAngle
      : -front.z >= Math.cos(halfDiagonal + 0.33)) ||
    pilot.craft.visible ||
    (site === 1 && front.y < 0.42);
  lens.begin();
  renderer.clear();
  backdrop(renderer, cam, site, t, ir, bright || mask, dt);
  renderer.clearDepth();
  renderer.render(scene, cam);
  if (pilot.craft.visible) {
    const { sun } = scenes[site];
    vehicle.environment = scene.environment;
    vehicle.environmentIntensity = scene.environmentIntensity;
    bounce.intensity = site === 0 ? 0.17 : 0.082;
    localKey.color.copy(sun.color);
    localKey.intensity = sun.intensity;
    localKey.target.position.copy(pilot.pos);
    localKey.position
      .copy(sun.position)
      .sub(sun.target.position)
      .setLength(6)
      .add(pilot.pos);
    renderer.render(vehicle, cam);
  }
  lens.end(cam, site);
}
function approachFlight(name) {
  // Repeatable approaches use the ordinary flight loop and remain steerable.
  const approach = {
    stage: [0, [-24, 0, -39], [-24, 0, -66], 9],
    wing: [0, [47, -7, -92], [47, -7, -132], 15],
    rover: [1, [-14.5, 1.65, 24], [-14.5, 1.65, 0], 7],
    ground: [1, [-9, 9, 24], [-9, 6, 0], 0],
    transit: [2, [-13, -1, -830], [-13, -1, -930], 50],
  }[name];
  if (Array.isArray(approach)) {
    const [id, from, to, speed] = approach;
    t = 0;
    view(id * 2);
    cam.position.set(...from);
    cam.lookAt(V(...to));
    pilot.pos.copy(cam.position);
    pilot.rotation.copy(cam.quaternion);
    cam.getWorldDirection(pilot.vel).multiplyScalar(speed);
    pilot.assist = name !== "ground";
    pilot.reset();
  } else view(0);
}
const mission = expedition(
  scenes,
  pilot,
  (id) => {
    pilot.assist = true;
    if (ir) {
      ir = false;
      radiator.emissive.set(0);
    }
    t = 0;
    view(id * 2);
    $("#fade").style.opacity = 1;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => ($("#fade").style.opacity = 0)),
    );
  },
  () => ir,
);
function action(key) {
  if (mission.action(key)) return;
  if (mission.paused && key !== "KeyH") return;
  if (mission.active && key === "KeyU") return;
  if (key === "KeyT") approachFlight(["stage", "rover", "transit"][site]);

  if (/^Digit[1-3]$/.test(key)) {
    $("#fade").style.opacity = 1;
    setTimeout(() => {
      if (mission.active) return;
      view((Number(key.at(-1)) - 1) * 2);
      t = 0;
      $("#fade").style.opacity = 0;
    }, 190);
  }
  if (key === "KeyG" && site === 1) pilot.assist = !pilot.assist;
  if (key === "KeyR") {
    pilot.assist = true;
    view(site * 2);
  }
  if (key === "KeyU") $("main").hidden = !$("main").hidden;
  if (key === "KeyC") nose = !nose;
  if (key === "KeyH") $("aside").hidden = !$("aside").hidden;
  if (key === "KeyL") link = !link;
  if (key === "KeyI") {
    ir = !ir;
    radiator.emissive.set(ir ? 0xff6214 : 0);
  }
}
document.querySelectorAll("button").forEach(
  (el) =>
    (el.onclick = () => {
      action(el.dataset.key);
      el.blur();
    }),
);
window.onkeydown = (e) => {
  if (!e.repeat) action(e.code);
  keys.add(e.code);
  if (e.code === "Space") e.preventDefault();
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
canvas.onpointerdown = (e) => {
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup = () => (drag = false);
canvas.onpointermove = (e) => {
  if (drag && !mission.paused)
    pilot.aim.multiply(
      new T.Quaternion().setFromEuler(
        new T.Euler(-e.movementY * 0.003, -e.movementX * 0.003, 0, "YXZ"),
      ),
    );
};
const bench = params.has("benchmark");
let frameCount = 0,
  epoch = 0;
const gl = renderer.getContext();
const ext = gl.getExtension("WEBGL_debug_renderer_info");
const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "WebGL2";
// A docked webview can deliver animation callbacks very sparsely.
// Race the display callback with a paced fallback while the tab is visible.
function schedule() {
  const start = performance.now();
  let timer;
  const id = requestAnimationFrame(() => {
    clearTimeout(timer);
    tick(performance.now());
  });
  if (!document.hidden)
    timer = setTimeout(
      () => {
        cancelAnimationFrame(id);
        tick(performance.now());
      },
      Math.max(5, 15 - (start - prev)),
    );
}
function tick(now) {
  if (bench) {
    frameCount++;
    if (now - epoch > 3000) {
      $("#alt").textContent =
        Math.round((frameCount * 10000) / (now - epoch)) / 10 + " FPS · 1080p";
      $("#alt").title = gpu;
      epoch = now;
      frameCount = 0;
    }
  }
  const dt = Math.max(0, Math.min(0.1, (now - prev) * 0.001));
  prev = now;
  if (mission.paused) {
    schedule();
    return;
  }
  t += dt;
  const active = scenes[site];
  active.update(t, link);
  active.world ??= contacts(active.scene, site === 1 ? ground : null);
  const thrust = pilot.step(
    dt,
    keys,
    cam,
    nose,
    site,
    active.world,
    mission.steer(keys),
  );
  mission.tick(dt, cam);
  if (
    !mission.active &&
    site === 2 &&
    pilot.pos.distanceTo(V(0, 0, -3000)) < 963
  ) {
    view(4);
    notice = 3;
    $("#impact").textContent = "THERMAL LIMIT  /  DRONE RESET";
  }
  if (pilot.impact) {
    notice = 1.65;
    $("#impact").textContent =
      "CONTACT  /  " +
      pilot.impact.label +
      "  ·  " +
      pilot.impact.speed.toFixed(1) +
      " M/S";
  }
  if ((notice -= dt) <= 0) $("#impact").textContent = "";
  audio(
    site,
    thrust,
    (site === 0 && pilot.pos.x < -15) ||
      (site === 1 && pilot.pos.x > 12 && pilot.pos.y < 10),
    pilot.impact,
  );
  render(dt);
  $("#clock").textContent = new Date(t * 1000).toISOString().slice(11, 19);
  $("#info").textContent =
    (ir ? "IR · 325 K" : nose ? "NOSE" : "CHASE") +
    "   /   " +
    pilot.vel.length().toFixed(2) +
    " M/S" +
    (thrust ? "   RCS" : "") +
    (site === 1 ? (pilot.assist ? " · HOVER" : " · LUNAR G") : "");
  schedule();
}
$("main").hidden =
  !!round || movie || params.has("reel") || params.get("hud") === "0";
if (params.has("study")) {
  $("main").hidden = true;
  const name = params.get("study");
  size(1600, 900);
  const setup = study(name, cam, pilot, scenes);
  site = setup.site;
  t = setup.seconds;
  function show() {
    render(0, name !== "drone");
  }
  show();
} else if (round) {
  size(1280, 720);
  await backdrop.ready;
  for (let i = 0; i < 6; i++) {
    view(i);
    t = [1.1, 5, 0.085, 1.12, 0, 7.1][i];
    render(0, true);
    const body = await new Promise((r) => canvas.toBlob(r));
    await fetch(
      "/capture/" +
        round +
        "/" +
        ["1-orbit", "2-bay", "3-rail", "4-mine", "5-sun", "6-transit"][i] +
        ".png",
      { method: "POST", body },
    );
    if (i >= 4) {
      render(0, true, true);
      await fetch("/capture/" + round + "/mask" + i + ".png", {
        method: "POST",
        body: await new Promise((r) => canvas.toBlob(r)),
      });
    }
  }
  location.replace("/board?round=" + round);
} else if (params.has("reel")) {
  size(1920, 1080);
  let start;
  function play(now) {
    start ??= now;
    const seconds =
      ((now - start) * 0.001 + Number(params.get("at") || 0)) % 60;
    t = seconds % 20;
    site = Math.floor(seconds / 20);
    direct(cam, seconds);
    render(0, true);
    requestAnimationFrame(play);
  }
  requestAnimationFrame(play);
} else if (movie) {
  size(3840, 2160);
  const { record } = await import("./record");
  await record(canvas, (seconds) => {
    const s = Math.floor(seconds / 20);
    t = seconds % 20;
    site = s;
    direct(cam, seconds);
    render(0, true);
  });
} else {
  if (
    !params.has("contact") &&
    !bench &&
    !params.has("free") &&
    !params.has("hud")
  )
    mission.begin(0);
  else approachFlight(params.get("contact"));
  if (bench) size(1920, 1080);
  else {
    size();
    window.onresize = () => size();
  }
  schedule();
}
