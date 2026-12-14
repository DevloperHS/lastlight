import {
  origins,
  centers,
  ports,
  nearest,
  metric,
  bearing,
  cruiseForce,
  names,
} from "./universe.js";
import { surveys } from "./surveys.js";
import { T, V, group, box, alloy, cell, gold } from "./kit.js";
import { part } from "./parts.js";
import { dock } from "./dock.js";
import { chart, navigate } from "./chart.js";
import { speak, silence } from "./voice.js";
import { cue } from "./sound.js";
const legs = [
  [
    0,
    "Guidance wheel",
    "Recover the loose wheel beside the bay. Slow down within 6 m of the marker.",
    [-13, 6, -42],
    4,
    "Recover wheel",
  ],
  [
    1,
    "Heat shield",
    "Find the folded shield above the tanks. Slow down within 6 m.",
    [-19, 10, -13],
    5,
    "Fit shield",
  ],
  [
    2,
    "Power inverter",
    "Reach the outer relay. Switch to infrared with I to see the release signal.",
    [-145, 60, -695],
    20,
    "Release inverter",
  ],
  [
    2,
    "Last berth",
    "Bring Collector 07 to the empty square. Stop within 2 m of the docking mark.",
    [-340, 110, -1510],
    11,
    "Dock collector",
  ],
  [
    0,
    "Earth receiver",
    "Link the extractor to the ground network. Stop within 7 m of the receiver.",
    [9, 1, -60],
    6,
    "Restore power",
  ],
];
const sun = centers[2],
  $ = (id) => document.getElementById(id);
function set(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}
const ease = (x) => T.MathUtils.smootherstep(x, 0, 1);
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
function receiver(scene) {
  const o = group(scene, ...legs[4][3]);
  box(o, gold, 0, 0, 0, 2, 2, 1.8);
  for (const s of [-1, 1]) {
    box(o, alloy, s * 4, 0, 0, 6, 0.15, 0.14);
    for (let k = 0; k < 4; k++)
      box(o, cell, s * (1.85 + 1.52 * k), 0, 0.12, 1.5, 2.6, 0.09);
  }
  const dish = new T.Mesh(
    new T.SphereGeometry(1.45, 36, 12, 0, Math.PI * 2, 0, 0.95),
    new T.MeshStandardMaterial({
      color: 0xf4f0df,
      side: T.DoubleSide,
      roughness: 0.5,
    }),
  );
  dish.rotation.x = -Math.PI / 2;
  dish.position.z = 2.34;
  o.add(dish);
  box(o, alloy, 0, 0, 1.65, 0.12, 0.12, 1.48);
  (scene.userData.colliders ??= []).push({
    object: o,
    center: V(),
    half: V(1.16, 1.16, 1.4),
    label: "Receiver",
  });
  return o;
}
export function expedition(scenes, pilot, travel, infrared, hooks = {}) {
  const live = !!hooks.power;
  const nodes = [],
    panel = $("objective"),
    marker = $("marker");
  let carrier,
    hub,
    phase = 0,
    pulses = 0,
    miss = 0,
    lock = false,
    scan = 0,
    reading = false,
    ready = false,
    hull = 100,
    heat = 0,
    elapsed = 0;
  let state = "free",
    index = 0,
    count = 0,
    clock = 0,
    review = false,
    announced = "";
  let diversion = -1,
    checkpoint,
    originDistance = 0,
    age = -1,
    deploy = 0;
  const world = () =>
    pilot.pos.clone().add(hooks.origin?.() ?? origins[legs[index][0]]);
  const target = () =>
    nodes[index].position.clone().add(origins[legs[index][0]]);
  const survey = live
    ? surveys(pilot, (i) => {
        if (i === 2) hull = 100;
        sound("collect");
      })
    : null;
  function sound(name) {
    if (live) cue(name);
  }
  function say(name) {
    if (live && announced !== name) {
      announced = name;
      speak(name);
    }
  }
  function build(i) {
    if (nodes[i]) return;
    const [site, , , at] = legs[i],
      s = scenes[site];
    if (i === 3) {
      hub = dock(s.scene);
      nodes[i] = hub.root;
      carrier = hub.module.clone();
      carrier.visible = false;
      hooks.attach?.(carrier);
    } else nodes[i] = i === 4 ? receiver(s.scene) : part(s.scene, i, V(...at));
    s.world = null;
  }
  function mode(next) {
    pilot.carrying = index === 3 && next === "fly";
    if (carrier) carrier.visible = pilot.carrying;
    state = next;
    clock = 0;
    announced = "";
    const playing = next !== "free";
    document.body.classList.toggle("playing", playing);
    document.querySelector("main").hidden = ![
      "fly",
      "free",
      "lost",
      "done",
    ].includes(next);
    $("titleScreen").hidden = next !== "title";
    $("chart").hidden = !["map"].includes(next);
    $("cut").hidden = !["intro", "power", "relight"].includes(next);
    $("voice").hidden = next === "free";
    $("skip").hidden = next !== "intro";
    $("diagnosis").hidden = true;
    panel.hidden = marker.hidden = next !== "fly";
    $("story").hidden = !["lost", "done"].includes(next);
    $("sync").hidden = true;
    set("mode", playing ? "Free flight" : "Adventure");
    nodes.forEach(
      (o, i) => (o.visible = (playing && i === index) || (i === 3 && age >= 0)),
    );
    if (live) {
      $("survey").hidden = true;
      $("course").hidden = true;
    }
    if (!review) {
      lock = reading = ready = false;
      scan = phase = pulses = miss = 0;
    }
    if (live) {
      document.querySelector("aside").hidden = true;
      hooks.quiet?.();
    }
  }
  function title() {
    mode("title");
    set("startGame", "Launch mission  ›");
    $("startGame").disabled = false;
  }
  function start() {
    travel(0);
    survey?.reset();
    age = -1;
    diversion = -1;
    checkpoint = null;
    elapsed = count = index = heat = 0;
    hull = 100;
    review = false;
    hooks.power?.(0.12);
    mode("intro");
    sound("launch");
    say("launch");
  }
  function openMap(i, resume = false) {
    review = resume;
    index = i;
    mode("map");
    if (i === 1) hooks.preload?.();
    if (live) {
      chart(i, count, resume);
      if (resume)
        navigate(
          i,
          Math.max(
            0,
            Math.min(1, 1 - delta().length() / Math.max(1, originDistance)),
          ),
        );
      set(
        "mapDistance",
        names[legs[i][0]] +
          "  ·  " +
          metric(
            world().distanceTo(
              origins[legs[i][0]].clone().add(V(...legs[i][3])),
            ),
          ) +
          "  /  " +
          (survey?.score ?? 0) +
          " XP",
      );
      sound("map");
      $("plot").disabled = false;
    }
    if (!resume) say(["orbit", "moon", "shield", "dock", "online"][i]);
  }
  function begin(i, retry = false) {
    index = i;
    review = false;
    if (!i) elapsed = 0;
    if (retry && checkpoint) {
      hooks.restore?.(checkpoint.site);
      pilot.pos.copy(checkpoint.pos);
      pilot.vel.setScalar(0);
      pilot.rotation.copy(checkpoint.rotation);
      pilot.reset();
      hull = 100;
      heat = 0;
    } else {
      hooks.restore?.(hooks.site());
      checkpoint = {
        site: hooks.site?.() ?? legs[i][0],
        pos: pilot.pos.clone(),
        rotation: pilot.rotation.clone(),
      };
    }
    if (i === 3) hooks.visibleLight?.();
    if (i === 3) deploy = 0;
    build(i);
    diversion = -1;
    originDistance = delta().length();

    mode("fly");
    set("chapter", "LAST LIGHT   /   0" + (i + 1) + " OF 05");
    set("task", legs[i][1]);
    set("brief", legs[i][2]);
    set("inventory", count + " / 3 PARTS FITTED");
    if (live) marker.classList.toggle("berth", i === 3);
  }
  function show(title, text, cta) {
    set("storyTitle", title);
    set("storyText", text);
    set("continue", cta);
  }
  function fail(reason) {
    mode("lost");
    sound("fail");
    say("lost");
    show("Contact lost", reason, "Retry sector");
  }
  function delta() {
    const goal = target();
    goal.z += legs[index][4];
    return goal.sub(world());
  }
  function capture() {
    if (!ready || reading || miss > 0) return;
    if (index === 2 || index === 3) {
      if (phase < 0.32 || phase > 0.68) {
        miss = 0.75;
        heat += 8;
        sound("miss");
        return;
      }
      sound("lock");
      phase = 0;
      if (++pulses < (index === 2 ? 2 : 1)) return;
    }
    reading = true;
  }
  function highlightPort() {
    document.querySelectorAll("nav button").forEach((button, i) => {
      button.classList.toggle("active", i === diversion);
    });
  }
  function action(key) {
    if (["fly", "free", "map"].includes(state) && live) {
      if (/^Digit[0123]$/.test(key)) {
        diversion = Number(key.at(-1)) - 1;
        if (state === "free") highlightPort();
        lock = false;
        if (state === "map") {
          const selected = diversion;
          if (review) {
            mode("fly");
            review = false;
          } else begin(index);
          diversion = selected;
        }
        return true;
      }
      if (key === "KeyN") {
        survey.toggle();
        return true;
      }
      if (state === "free" && key === "KeyF") {
        if (diversion < 0) diversion = nearest(world());
        highlightPort();
        lock = !lock;
        return true;
      }
    }
    if (key === "KeyP") {
      if (state === "free") {
        title();
        return true;
      }
      if (live) silence();
      sound("stop");
      review = false;
      const fromTitle = state === "title";
      diversion = -1;
      mode("free");
      hooks.power?.(1);
      if (fromTitle) travel(0);
      else hooks.restore?.(hooks.site());
      highlightPort();
      return true;
    }
    if (state === "free") return false;
    if (state === "title") {
      if (key === "Enter") start();
      return true;
    }
    if (state === "intro") {
      if (key === "Escape" || key === "Enter") {
        sound("stop");
        openMap(0);
      }
      return true;
    }
    if (state === "map") {
      if (["Enter", "KeyM", "Escape"].includes(key)) {
        if (review) {
          mode("fly");
          review = false;
        } else if (key === "Enter") {
          sound("transfer");
          begin(index);
        }
      }
      return true;
    }
    if (state === "done") {
      if (key === "Enter") start();
      return true;
    }
    if (state === "lost") {
      if (key === "Enter" || key === "KeyR") begin(index, true);
      return true;
    }
    if (state !== "fly") return true;
    if (key === "KeyM") {
      openMap(index, true);
      return true;
    }
    if (key === "KeyR") {
      begin(index, true);
      return true;
    }
    if (key === "KeyF") lock = !lock;
    if (key === "Enter" || key === "KeyX") capture();
    return /^(Digit[123]|KeyT|KeyF|KeyX|Enter)$/.test(key);
  }
  function steer(keys) {
    if (!live || !["fly", "free"].includes(state)) return;
    if (
      [...keys].some((k) => /^(Key[WASDBQE]|Arrow.*|Space|Control.*)$/.test(k))
    )
      lock = false;
    if (!lock || (state === "free" && diversion < 0)) return;
    const p = world(),
      j = diversion >= 0 ? diversion : legs[index][0],
      dest = diversion >= 0 ? ports[j] : p.clone().add(delta());
    const diff = bearing(pilot, dest, p, j, diversion < 0);
    if (diversion < 0 && p.distanceTo(dest) < 32)
      pilot.aim.setFromRotationMatrix(
        new T.Matrix4().lookAt(p, target(), V(0, 1, 0)),
      );
    return cruiseForce(diff, pilot.vel, survey.boost);
  }
  function tick(dt, cam) {
    const pWorld = world();
    if (live && ["fly", "free"].includes(state)) {
      survey.update(pWorld, dt, cam);
      if (age >= 0) hub.update(elapsed + age, (age += dt));
      const nav =
        diversion >= 0 ? ports[diversion] : state === "fly" ? target() : null;
      $("course").hidden = !nav;
      if (nav) {
        const offset = nav.clone().sub(pWorld),
          range = offset.length(),
          speed = pilot.vel.dot(offset.normalize());
        const angle = Math.round(
          (180 / Math.PI) * cam.getWorldDirection(V()).angleTo(offset),
        );
        set(
          "course",
          (diversion >= 0
            ? names[diversion] +
              " · " +
              metric(range) +
              (state === "fly" ? "  /  0 Resume" : "")
            : "") +
            (diversion >= 0 ? "   ·   " : "") +
            (lock ? "GUIDANCE" : "MANUAL") +
            "   " +
            angle +
            "°   /   " +
            (speed >= 0 ? "+" : "") +
            speed.toFixed(0) +
            " M/S   ·   " +
            (speed > 5 && range > 200
              ? Math.max(1, Math.round(range / speed)) + " S"
              : lock
                ? "F Release"
                : "F Guide"),
        );
      }
      if (state === "free") {
        marker.hidden = !nav;
        if (nav) project(nav.clone().sub(pWorld), cam, false);
        return;
      }
    }
    if (state !== "fly") return;
    elapsed += dt;
    if (index === 3) {
      hub.update(elapsed, -1);
      deploy = Math.min(1, deploy + dt * 0.58);
      const opening = ease(deploy);
      pilot.craft.visible = opening < 0.42 && !hooks.nose?.();
      carrier.scale.set(
        0.24 + 0.76 * opening,
        0.22 + 0.78 * opening,
        0.4 + 0.6 * opening,
      );
      carrier.position.copy(pilot.pos);
      carrier.visible = !hooks.nose?.();
      carrier.quaternion.copy(pilot.rotation);
      if (carrier.visible)
        cam.position
          .copy(
            V(0, 2 + 6 * opening, 7 + 18 * opening).applyQuaternion(
              pilot.rotation,
            ),
          )
          .add(pilot.pos);
      cam.quaternion.copy(pilot.rotation);
      if (carrier.visible) cam.rotateX(-0.16 * opening);
    }
    if (pilot.impact)
      hull = Math.max(0, hull - Math.max(0, pilot.impact.speed - 1.5) * 4);
    const solar = pWorld.distanceTo(sun) < 4200;
    heat = temperature(heat, pWorld.distanceTo(sun), dt);
    if (survey?.cooling) heat = Math.max(0, heat - dt * 1.8);
    if (hull <= 0)
      return fail(
        "The impact destroyed the drone. Brake before you reach the hardware.",
      );
    if (heat >= 100 || pWorld.distanceTo(sun) <= 960.1)
      return fail(
        "The shield overheated. Stay outside the inner rings until you are ready to dock.",
      );
    const dist = delta().length(),
      speed = pilot.vel.length(),
      limit = [2, 2, 7, 1, 2][index];
    const close = dist < [6, 6, 24, 2, 7][index],
      slow = speed <= limit,
      modeOK = index !== 2 || infrared();
    ready = diversion < 0 && close && slow && modeOK;
    if (dist < 150 && index === 2) say("solar");
    if (dist < 120 && index === 4) say("home");
    if (
      live &&
      checkpoint &&
      dist < 180 &&
      dist > 100 &&
      speed < 160 &&
      checkpoint.site !== legs[index][0]
    )
      checkpoint = {
        site: hooks.site(),
        pos: pilot.pos.clone(),
        rotation: pilot.rotation.clone(),
      };
    const sync = ready && (index === 2 || index === 3) && !reading;
    $("sync").hidden = !sync;
    miss = Math.max(0, miss - dt);
    if (sync) {
      phase = (phase + dt / 4) % 1;
      $("needle").style.left = phase * 100 + "%";
      set(
        "pulse",
        miss
          ? "Missed · +8% heat"
          : phase >= 0.32 && phase <= 0.68
            ? "Signal locked"
            : "Wait for the green band",
      );
    }
    set(
      "brief",
      sync
        ? index === 3
          ? "Press X in the green band to seat the satellite in the square."
          : "Press X in the green band twice to release both catches."
        : diversion >= 0
          ? "Exploring " + names[diversion] + ". Press 0 to resume the mission."
          : dist > 400
            ? "Drag to steer. W thrusts, B brakes. F guides you. Press M to divert."
            : legs[index][2],
    );
    if (!ready) {
      reading = false;
      scan = 0;
      pulses = 0;
    }
    if (reading) scan += dt;
    if (scan >= 1.4) {
      if (index < 3) {
        count = index + 1;
        sound("collect");
        openMap(index + 1);
      } else if (index === 3) {
        mode("power");
        sound("activation");
        say("power");
        hooks.visibleLight?.();
      } else {
        mode("relight");
        sound("victory");
      }
      return;
    }
    project(
      diversion >= 0
        ? ports[diversion].clone().sub(pWorld)
        : target().sub(pWorld),
      cam,
      ready,
      diversion >= 0 ? undefined : dist,
    );
    set(
      "condition",
      "HULL " +
        Math.ceil(hull) +
        "%" +
        (solar ? "   /   HEAT " + Math.floor(heat) + "%" : ""),
    );
    $("condition").classList.toggle("hot", heat > 70 || hull < 40);
    set("assist", lock ? "F   Release guidance" : "F   Guide to target");
    $("interact").disabled = (!ready && !(close && slow && !modeOK)) || reading;
    if (live)
      $("interact").dataset.key = close && slow && !modeOK ? "KeyI" : "KeyX";
    set(
      "interact",
      reading
        ? "Linking  " + Math.floor((scan / 1.4) * 100) + "%"
        : !close
          ? "Approach target"
          : !slow
            ? "B   Brake below " + limit + " m/s"
            : !modeOK
              ? "I   Switch to infrared"
              : sync && index === 2
                ? "X   Release catch " + (pulses + 1) + "/2"
                : "X   " + legs[index][5],
    );
  }
  function project(offset, cam, ready, dist = offset.length()) {
    cam.updateMatrixWorld();
    const p = offset
        .clone()
        .add(pilot.pos)
        .applyMatrix4(cam.matrixWorldInverse),
      behind = p.z >= 0;
    const sign = Math.sign(p.x || 1);
    p.applyMatrix4(cam.projectionMatrix);
    const x = behind ? sign * 0.86 : T.MathUtils.clamp(p.x, -0.86, 0.86);
    const y = behind ? 0 : T.MathUtils.clamp(p.y, -0.48, 0.68);
    marker.style.left = 50 + 50 * x + "%";
    marker.style.top = 50 - 50 * y + "%";
    marker.classList.toggle("ready", ready);
    set("range", (behind ? "TURN  ·  " : "") + metric(dist));
  }
  function direct(dt, cam) {
    clock += dt;
    const frame = (eye, look, fov, time = elapsed + clock) => {
      cam.position.set(...eye);
      cam.lookAt(...look);
      cam.fov = fov;
      cam.updateProjectionMatrix();
      return { time };
    };
    if (state === "intro") {
      if (clock < 8) {
        set("shotName", "01   /   LIFTOFF     ·     STARSHIP");
        return { launch: true, time: clock };
      }
      if (clock >= 18) {
        openMap(0);
        return;
      }
      const s = clock - 8;
      if (announced === "launch") {
        sound("release");
        say("release");
      }
      if (s >= 4.3) {
        say("fault");
        $("diagnosis").hidden = false;
      }
      set("shotName", "02   /   SEPARATION     ·     700 KM");
      const a = ease(s / 9);
      return frame(
        [-2 + 8 * a, 4 + 5 * a, -4 - 29 * a],
        [-18 + 25 * a, 6 - 6 * a, -59],
        48 - 17 * a,
        s,
      );
    }
    if (state === "power") {
      hub.update(elapsed + clock, clock, pilot.pos, pilot.rotation);
      set(
        "shotName",
        clock < 2.3
          ? "07   /   DOCKING"
          : clock < 7.7
            ? "ARRAY   /   CHARGING"
            : "EXTRACTOR   /   ONLINE",
      );
      const u = ease(clock / 11);
      if (clock > 14) {
        age = clock;
        openMap(4);
        return;
      }
      return frame(
        [-340 + 930 * u, 118 + 325 * u, -1472 + 385 * u],
        [-340, 110, -1510 - 325 * u],
        48 + 10 * u,
      );
    }
    if (state === "relight") {
      set("shotName", "EARTH   /   GRID RESTORATION");
      hooks.power?.(0.12 + 0.88 * ease(clock / 5));
      if (clock > 1) say("saved");
      if (clock > 7) {
        mode("done");
        show(
          "A new dawn",
          "All three parts recovered. Collector 07 is docked. The shelters have power again. Flight time " +
            Math.ceil(elapsed) +
            " s.  " +
            (1250 + (survey?.score ?? 0)) +
            " XP",
          "Launch again",
        );
      }
      return frame([20 + clock * 3, 0, 20], [20, -19, -80], 56, clock);
    }
  }
  return {
    begin,
    title,
    action,
    steer,
    tick,
    direct,
    get fitted() {
      return state === "fly" && index < 4 ? count : state === "free" ? 0 : -1;
    },
    get online() {
      return age >= 0;
    },
    get boost() {
      return survey?.boost;
    },
    cancel() {
      lock = false;
    },
    get paused() {
      return ["title", "lost", "map", "done"].includes(state);
    },
    get cinematic() {
      return !["fly", "free"].includes(state);
    },
    get active() {
      return state !== "free";
    },
  };
}
