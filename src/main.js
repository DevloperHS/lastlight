import { scrapes } from "./target.js";
import { impactDamage } from "./damage.js";
import { crashSequence } from "./crash.js";
import { payload } from "./payload.js";
import {
  origins,
  centers,
  nearest,
  rebase,
  power,
  contactBodies,
} from "./universe";
const drift = {
  advance(p, v, q, a, dt) {
    v.addScaledVector(a, dt * 0.5);
    p.addScaledVector(v, dt);
    v.addScaledVector(a, dt * 0.5);
  },
  camera(p, eye) {
    return p.distanceTo(eye);
  },
};
import { budget } from "./budget";
import { launch } from "./launch";
import { toggleVoice } from "./voice";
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
const surface = document.createElement("canvas");
document.body.prepend(surface);
const renderer = new T.WebGLRenderer({
  canvas: surface,
  antialias: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: !!round || params.has("study"),
});
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const canvas = renderer.domElement;
const cam = new T.PerspectiveCamera(52, 1, 0.15, 260000),
  pilot = drone();
const offline = !!round || movie || params.has("reel") || params.has("study");
const bench = params.has("benchmark");
const pacing = budget(renderer.getContext(), () => size(), bench);
const seamless =
  !!round ||
  (!offline && !bench && !params.has("contact") && !params.has("hud"));
const fit = seamless && !round ? payload(pilot.craft) : null;
const skyLoading = sky(offline);
const waiting = new Set();
function terrainMaps() {
  if (waiting.size) return;
  for (const name of ["diff-lite", "nor_gl-lite"]) {
    const image = new Image();
    image.src = "/" + name + ".jpg";
    waiting.add(image.decode().catch(() => {}));
  }
}
const scenes = [earth, moon, swarm].map((build, i) => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xfff6e9, i === 2 ? 0.55 : 3.7);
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
  const res = offline ? 3072 : 2048;
  sun.shadow.mapSize.set(res, res);
  sun.shadow.bias = -0.000095;
  sun.shadow.normalBias = 0.012;
  scene.add(
    sun,
    new T.HemisphereLight(0xdce8ff, 0x98a6bd, [0.135, 0.046, 0.09][i]),
  );
  scene.userData.colliders = [];
  const item = {
    scene,
    sun,
    load() {
      if (!item.update) {
        item.update = build(scene);
        if (i !== 2) reflectionProbe(renderer, backdrop, scene, i);
      }
    },
  };
  return item;
});
// Millimetre-scale self-shadowing on the moving instrument package.
const vehicle = new T.Scene(),
  localKey = new T.DirectionalLight(),
  bounce = new T.HemisphereLight(0xb7cde8, 0xb1c0d3, 0.11);
const grazes = scrapes();
const crash = crashSequence(vehicle, pilot, cam, $("#crashDetail"));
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

if (seamless) backdrop.space(...centers);
const lens = optics(renderer, movie, !offline);
if (offline) {
  const ready = new Promise(
    (resolve) => (T.DefaultLoadingManager.onLoad = resolve),
  );
  scenes.forEach((s) => s.load());
  await ready;
}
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
  const scale =
    offline || bench
      ? 1
      : Math.min(1, Math.sqrt(1370000 / (w * h))) * pacing.scale;
  renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
  cam.aspect = w / h;
  cam.fov = Math.min(
    94,
    Math.max(52, (360 / Math.PI) * Math.atan(0.62 / cam.aspect)),
  );
  cam.updateProjectionMatrix();
}
function render(dt, clean = false, mask = false, blend = 0) {
  scenes[site].load();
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
  if (seamless) cam.position.add(origins[site]);
  backdrop(renderer, cam, site, t, ir, bright || mask, dt);
  if (seamless) cam.position.sub(origins[site]);
  renderer.clearDepth();
  if (!seamless) renderer.render(scene, cam);
  else {
    const world = cam.position.clone().add(origins[site]);
    for (let j = 0; j < 3; j++) {
      const distance = world.distanceTo(origins[j]);
      if (distance > [2700, 5500, 11900][j] && !(j === 2 && mission.online))
        continue;
      if (j === 1 && world.y < centers[1].y + 410) continue;
      const item = scenes[j];
      item.load();
      if (j === 1) {
        const coarse = distance > 760;
        if (item.coarse !== coarse) {
          for (const tile of item.scene.userData.lunarTiles ?? [])
            tile.sector.setIndex(coarse ? tile.simple : tile.fine);
          item.sun.shadow.autoUpdate = !coarse;
          item.coarse = coarse;
        }
      }
      if (j !== site) item.update(t, false);
      cam.position.copy(world).sub(origins[j]);
      renderer.render(item.scene, cam);
    }
    cam.position.copy(world).sub(origins[site]);
    cam.updateMatrixWorld();
  }
  if (crash.active || pilot.craft.visible || (pilot.carrying && !clean)) {
    const { sun } = scenes[site];
    vehicle.environment = seamless
      ? (scenes[0].scene.environment ?? scene.environment)
      : scene.environment;
    vehicle.environmentIntensity = seamless ? 0.26 : scene.environmentIntensity;
    bounce.intensity = seamless ? 0.31 : site === 0 ? 0.17 : 0.082;
    localKey.color.copy(sun.color);
    localKey.intensity = sun.intensity;
    localKey.target.position.copy(pilot.pos);
    localKey.position
      .copy(sun.position)
      .sub(sun.target.position)
      .setLength(6)
      .add(pilot.pos);
    if (seamless) {
      const eye = pilot.pos.clone().add(origins[site]);
      const keyDir = centers[2].clone().sub(eye).normalize();
      const local = T.MathUtils.smoothstep(pilot.pos.length(), 80, 800);
      localKey.position
        .sub(pilot.pos)
        .normalize()
        .lerp(keyDir, site === 2 ? 1 : local)
        .setLength(6)
        .add(pilot.pos);
      localKey.intensity = 3.7;
      bounce.intensity = 0.21 + 0.14 * local;
    }
    renderer.render(vehicle, cam);
  }
  lens.end(cam, site, blend);
}
function approachFlight(name) {
  // Repeatable approaches use the ordinary flight loop and remain steerable.
  const approach = {
    stage: [0, [-24, 0, -39], [-24, 0, -66], 9],
    graze: [0, [-39, 0, -49], [-18.4, 0, -66], 9],
    wing: [0, [47, -7, -92], [47, -7, -132], 15],
    rover: [1, [-14.5, 1.65, 24], [-14.5, 1.65, 0], 7],
    ground: [1, [-9, 9, 24], [-9, 6, 0], 0],
    transit: [2, [-13, -1, -830], [-13, -1, -930], 50],
  }[name];
  if (Array.isArray(approach)) {
    const [id, from, to, speed] = approach;
    t = 0;
    nose = false;
    link = false;
    size();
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
let cameraWorld = drift;
let zoom = 1,
  desired = 1,
  yaw = 0,
  pitch = 0,
  orbiting = false;
function resetView() {
  zoom = desired = 1;
  yaw = pitch = 0;
}
function adjustCamera(dt, eye = cam) {
  if (nose) return;
  zoom = T.MathUtils.damp(zoom, desired, 7, dt);
  if (zoom !== 1 || yaw || pitch) {
    const turn = new T.Quaternion().setFromEuler(
      new T.Euler(pitch, yaw, 0, "YXZ"),
    );
    const offset = eye.position.clone().sub(pilot.pos).applyQuaternion(turn);
    const initial = eye.quaternion.clone().premultiply(turn);
    eye.position.copy(pilot.pos).addScaledVector(offset, zoom);
    eye.lookAt(pilot.pos);
    eye.quaternion.slerp(initial, Math.min(1, 1 / zoom));
  }
  if (eye !== cam || !seamless) return;
  const minDistance = pilot.carrying ? 12 : 4;
  if (cameraWorld.camera(pilot.pos, eye.position) < minDistance) {
    // Test alternate shoulder positions when a wing blocks the chase camera.
    let best = eye.position.distanceTo(pilot.pos);
    for (const side of [0, 1, -1]) {
      const alt = V(side * 6, side ? 2 : 7, 3)
        .setLength(minDistance * 1.9)
        .applyQuaternion(pilot.rotation)
        .add(pilot.pos);
      const distance = cameraWorld.camera(pilot.pos, alt);
      if (distance > best) {
        best = distance;
        eye.position.copy(alt);
      }
      if (best >= minDistance) break;
    }
    eye.lookAt(pilot.pos);
  }
}
const mission = expedition(
  scenes,
  pilot,
  (id) => {
    resetView();
    pilot.assist = true;
    if (ir) {
      ir = false;
      radiator.emissive.set(0);
    }
    t = 0;
    nose = false;
    link = false;
    if (!offline) size();
    view(id * 2);
  },
  () => ir,
  {
    camera: adjustCamera,
    flush() {
      grazes.clear();
      keys.clear();
      drag = false;
      orbiting = false;
      // Hardware animated during the camera move. Interactions resume with
      // a new contact sample, never a sweep over the length of the shot.
      for (const scene of scenes) scene.world?.reset();
    },
    flightPose(end, carrying) {
      end.fov = Math.min(
        94,
        Math.max(52, (360 / Math.PI) * Math.atan(0.62 / end.aspect)),
      );
      pilot.flightPose(end, nose);
      if (carrying && !nose) {
        end.position
          .copy(V(0, 8, 25).applyQuaternion(pilot.rotation))
          .add(pilot.pos);
        end.quaternion.copy(pilot.rotation);
        end.rotateX(-0.16);
      }
      adjustCamera(0, end);
    },
    releaseBurn() {
      keys.delete("KeyW");
      keys.delete("ArrowUp");
    },
    attach: (module) => vehicle.add(module),
    nose: () => nose,
    origin: () => origins[site],
    site: () => site,
    restore(id) {
      site = id;
      size();
      nose = false;
      scenes[id].world?.reset();
    },
    preload: terrainMaps,
    power: (v) => backdrop.power?.(v),
    quiet: () => audio(site, 0, false, null, true, null),
    visibleLight: () => {
      ir = false;
      radiator.emissive.set(0);
    },
  },
);
function action(key) {
  if (crash.active) return;
  if (key === "KeyV") {
    toggleVoice();
    return;
  }
  if (mission.action(key)) {
    if (!offline && !mission.paused) schedule();
    return;
  }
  if (mission.paused && key !== "KeyH") return;
  if (mission.active && key === "KeyU") return;
  if (!seamless && key === "KeyT")
    approachFlight(["stage", "rover", "transit"][site]);

  if (key === "KeyG" && site === 1) pilot.assist = !pilot.assist;
  if (!seamless && key === "KeyR") {
    pilot.assist = true;
    view(site * 2);
  }
  if (key === "KeyU") $("main").hidden = !$("main").hidden;
  if (key === "KeyC") nose = !nose;
  if (key === "KeyH") $("aside").hidden = !$("aside").hidden;
  if (key === "Home") resetView();
  if (key === "KeyO") link = !link;
  if (key === "KeyI") {
    ir = !ir;
    radiator.emissive.set(ir ? 0xff6214 : 0);
  }
}
document.querySelectorAll("[data-hold]").forEach((el) => {
  const key = el.dataset.hold;
  el.onpointerdown = (e) => {
    e.preventDefault();
    if (crash.active) return;
    el.setPointerCapture(e.pointerId);
    if (key === "KeyW") mission.action("Burn");
    keys.add(key);
  };
  el.onlostpointercapture =
    el.onpointercancel =
    el.onpointerup =
      () => keys.delete(key);
});
document.querySelectorAll("button[data-key]").forEach(
  (el) =>
    (el.onclick = () => {
      action(el.dataset.key);
      el.blur();
    }),
);
window.onkeydown = (e) => {
  if (!e.repeat) action(e.code);
  if (!mission.cinematic && !crash.active) keys.add(e.code);
  if (e.code === "Space") e.preventDefault();
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  if (crash.active || mission.cinematic || nose) return;
  e.preventDefault();
  desired = T.MathUtils.clamp(desired * Math.exp(e.deltaY * 0.0018), 1, 3.5);
};
canvas.onpointerdown = (e) => {
  if (crash.active || mission.cinematic) return;
  orbiting = e.button === 2;
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup = () => (drag = false);
canvas.onpointermove = (e) => {
  if (drag && orbiting) {
    yaw -= e.movementX * 0.005;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.005, -1.47, 1.47);
    return;
  }
  if (drag) mission.cancel?.();
  if (drag && !mission.paused && !mission.cinematic)
    pilot.aim.multiply(
      new T.Quaternion().setFromEuler(
        new T.Euler(-e.movementY * 0.003, -e.movementX * 0.003, 0, "YXZ"),
      ),
    );
};
let pad, playStart;
const ascentCam = cam.clone();
let due = 0,
  first = true;
// A visible embedded browser can stall its animation callbacks while the
// host window is unfocused. Race a single fallback timer against the next
// display frame. Cancel the loser and share the same draw deadline.
let raf, watchdog;
function schedule() {
  clearTimeout(watchdog);
  cancelAnimationFrame(raf);
  if (document.hidden) return;
  const run = () => {
    clearTimeout(watchdog);
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    const now = performance.now();
    if (now < due - 1) {
      schedule();
      return;
    }
    const gap = 1000 / pacing.fps;
    due = Math.max(due + gap, now + gap * 0.55);
    tick(now);
  };
  raf = requestAnimationFrame(run);
  if (!mission.paused)
    watchdog = setTimeout(run, Math.max(4, due - performance.now() + 5));
}
document.addEventListener("visibilitychange", () => {
  prev = performance.now();
  due = 0;
  keys.clear();
  schedule();
  if (document.hidden) audio(site, 0, false, null, true, null);
});
function tick(now) {
  const dt = Math.max(0, Math.min(0.1, (now - prev) * 0.001));
  prev = now;
  if (mission.paused) {
    schedule();
    return;
  }
  playStart ??= performance.now();
  const measuring = pacing.begin(now);
  try {
    if (crash.active) {
      if (crash.step(dt)) {
        render(dt);
        return;
      }
      nose = false;
      resetView();
      pilot.assist = true;
      mission.recover();
    }
    if (mission.cinematic) {
      const shot = mission.direct(dt, cam);
      if (shot) {
        if (shot.launch || shot.pad > 0) {
          pad ??= launch();
          lens.begin();
          renderer.clear();
          ascentCam.aspect = cam.aspect;
          pad(renderer, ascentCam, shot.t);
          lens.end(ascentCam, 0, shot.launch ? 0 : -1);
        }
        if (!shot.launch) {
          t = shot.time ?? t + dt;
          const active = scenes[site];
          active.load();
          active.update(t, false);
          fit?.(mission.fitted);
          render(dt, false, false, shot.pad ?? 0);
        }
      }
      return;
    }
    t += dt;
    if (seamless) {
      const world = pilot.pos.clone().add(origins[site]),
        next = nearest(world);
      if (next !== site) {
        rebase(pilot, site, next);
        site = next;
        scenes[site].world?.reset();
      }
      pilot.drive = power(world, mission.boost);
      $("#alt").textContent =
        pilot.pos.length() > (site === 2 ? 4400 : 900)
          ? "DEEP SPACE"
          : names[site];
    }
    if (seamless && (keys.has("ShiftLeft") || keys.has("ShiftRight")))
      pilot.drive = mission.boost ? 2700 : 1800;
    const active = scenes[site];
    active.load();
    active.update(t, link);
    grazes.update(dt);
    active.world ??= contacts(active.scene, site === 1 ? ground : null);
    pilot.speedLimit = seamless ? (mission.boost ? 5900 : 4300) : Infinity;
    const far =
      seamless &&
      (pilot.pos.length() > [650, 2100, 6300][site] ||
        (site === 1 &&
          (pilot.pos.y < -650 ||
            Math.hypot(pilot.pos.x, pilot.pos.z) > 660 ||
            pilot.pos.y > 400)));
    if (far) active.world.reset();
    pilot.loaded = !!fit && mission.fitted !== -1;
    fit?.(mission.fitted);
    cameraWorld = far ? drift : active.world;
    const thrust = pilot.step(
      dt,
      keys,
      cam,
      nose,
      site,
      far ? drift : active.world,
      mission.steer(keys),
    );
    if (seamless) contactBodies(pilot, site);
    if (pilot.impact?.relative) {
      const hit = pilot.impact;
      hit.damage = impactDamage(hit, pilot.carrying);
    }
    if (
      !offline &&
      !bench &&
      pilot.impact &&
      mission.destructive(pilot.impact)
    ) {
      mission.breakup();
      $("#impact").textContent = "";
      notice = 0;
      crash.start(pilot.impact, cameraWorld, active.scene);
      crash.step(0);
      render(dt);
      return;
    }
    if (pilot.impact?.damage) grazes.strike(active.scene, pilot.impact, pilot);
    mission.tick(dt, cam);
    if (
      !seamless &&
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
    if ((notice -= dt) <= 0) {
      const hazard =
        seamless &&
        !mission.cinematic &&
        cameraWorld.warning?.(pilot.pos, pilot.vel, pilot.carrying ? 3.5 : 1);
      $("#impact").textContent = hazard
        ? "BRAKE  /  " +
          hazard.label +
          "  ·  " +
          Math.ceil(hazard.distance) +
          " M"
        : "";
    }
    audio(
      site,
      thrust,
      (site === 0 && pilot.pos.x < -15) ||
        (site === 1 && pilot.pos.x > 12 && pilot.pos.y < 10),
      pilot.impact,
      mission.active,
      mission.paused || mission.cinematic ? null : pilot.vel.length(),
      keys.has("KeyB"),
    );
    render(dt);
    $("#clock").textContent = new Date(t * 1000).toISOString().slice(11, 19);
    $("#info").textContent =
      (ir ? "IR · 325 K" : nose ? "NOSE" : "CHASE") +
      "   /   " +
      pilot.vel.length().toFixed(2) +
      " M/S" +
      (thrust ? "   RCS" : "") +
      (site === 1 && pilot.pos.length() < 700
        ? pilot.assist
          ? " · HOVER"
          : " · LUNAR G"
        : "");
  } finally {
    if (measuring) pacing.end();
    if (first) {
      first = false;
      document.querySelector("#profile").title =
        "First draw after input " +
        Math.round(performance.now() - playStart) +
        " ms";
    }
    schedule();
  }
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
  ) {
    mission.title();
    $("#sandbox").disabled = false;
    window.dispatchEvent(new Event("flight-ready"));
    setTimeout(() => {
      if (mission.paused && first) {
        scenes[0].load();
        render(0, true);
      }
    }, 550);
    $("#profile").textContent =
      "Launch ready " + Math.round(performance.now()) + " ms";
  } else approachFlight(params.get("contact"));
  $("#profile").hidden = !(bench || params.has("profile"));
  if (bench) size(1920, 1080);
  else {
    size();
    window.onresize = () => size();
  }
  schedule();
}
