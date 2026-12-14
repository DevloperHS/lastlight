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
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: !!round,
});
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.BasicShadowMap;
const canvas = renderer.domElement;
document.body.prepend(canvas);
const cam = new T.PerspectiveCamera(52, 1, 0.15, 260000),
  pilot = drone();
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
  Object.assign(sun.shadow.camera, {
    left: -110,
    right: 110,
    top: 110,
    bottom: -110,
    near: 0.1,
    far: 360,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00017;
  sun.shadow.normalBias = 0.045;
  scene.add(
    sun,
    new T.HemisphereLight(0xdce8ff, 0x98a6bd, [0.21, 0.095, 0.09][i]),
  );
  return { scene, update: build(scene) };
});
const backdrop = await sky();
let site = 0,
  t = 0,
  nose = false,
  ir = false,
  link = false,
  prev = performance.now(),
  drag = false;
const keys = new Set(),
  names = [
    "700 KM  /  TERMINATOR",
    "LUNAR SURFACE",
    "0.20 AU  /  HELIOCENTRIC",
  ];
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
  scenes[site].scene.add(pilot.craft);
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
  update(t, link && !clean);
  if (clean) pilot.craft.visible = false;
  const front = cam.getWorldDirection(V());
  const halfDiagonal = Math.atan(
    Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(cam.aspect, 1),
  );
  const bright =
    -front.z >= Math.cos(halfDiagonal + 0.33) ||
    pilot.craft.visible ||
    (site === 1 && front.y < 0.42);
  renderer.clear();
  backdrop(renderer, cam, site, t, ir, bright || mask, dt);
  renderer.clearDepth();
  renderer.render(scene, cam);
}
function action(key) {
  if (/^Digit[1-3]$/.test(key)) {
    $("#fade").style.opacity = 1;
    setTimeout(() => {
      view((Number(key.at(-1)) - 1) * 2);
      t = 0;
      $("#fade").style.opacity = 0;
    }, 190);
  }
  if (key === "KeyR") view(site * 2);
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
  if (drag)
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
  t += dt;
  const thrust = pilot.step(dt, keys, cam, nose, site);
  audio(
    site,
    thrust,
    (site === 0 && pilot.pos.x < -15) ||
      (site === 1 && pilot.pos.x > 12 && pilot.pos.y < 10),
  );
  render(dt);
  $("#clock").textContent = new Date(t * 1000).toISOString().slice(11, 19);
  $("#info").textContent =
    (ir ? "IR · 325 K" : nose ? "NOSE" : "CHASE") +
    "   /   " +
    pilot.vel.length().toFixed(2) +
    " M/S" +
    (thrust ? "   RCS" : "");
  schedule();
}
$("main").hidden =
  !!round || movie || params.has("reel") || params.get("hud") === "0";
if (round) {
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
  view(0);
  if (bench) size(1920, 1080);
  else {
    size();
    window.onresize = () => size();
  }
  schedule();
}
