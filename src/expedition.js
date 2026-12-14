import { sequence } from "./sequence.js";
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
import { T, V, group, box, alloy, dark, gold, mesh, basic } from "./kit.js";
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
  o.userData.recoil = [3.2, 3.2, 3.2];
  // Compact beam terminal. The annular beacon is also the approach sight.
  box(o, dark, 0, 0, 0, 1.7, 1.7, 1.6);
  box(o, gold, 0, 0, 0.72, 1.84, 1.84, 0.24);
  const beacon = basic(0x83efff);
  beacon.color.multiplyScalar(5);
  mesh(o, new T.TorusGeometry(1.57, 0.09, 8, 64), alloy, 0, 0, 1.64);
  mesh(o, new T.TorusGeometry(1.57, 0.038, 8, 64), beacon, 0, 0, 1.74);
  for (let j = 0; j < 8; j++) {
    const rib = group(o);
    rib.rotation.z = (j * Math.PI) / 4;
    box(rib, alloy, 0, 1.05, 1.15, 0.055, 1.42, 0.065).rotation.x = 0.7;
    box(rib, beacon, 0, 1.57, 1.78, 0.19, 0.09, 0.06);
  }
  const dish = new T.Mesh(
    new T.SphereGeometry(1.65, 48, 16, 0, Math.PI * 2, 0, 1.15),
    new T.MeshStandardMaterial({
      color: 0xf4f0df,
      side: T.DoubleSide,
      roughness: 0.5,
    }),
  );
  dish.rotation.x = -Math.PI / 2;
  dish.position.z = 2.35;
  o.add(dish);
  box(o, alloy, 0, 0, 1.65, 0.12, 0.12, 1.48);
  (scene.userData.colliders ??= []).push({
    object: o,
    center: V(0, 0, 0.8),
    half: V(1.53, 1.53, 1.62),
    label: "Receiver",
  });
  return o;
}
export function expedition(scenes, pilot, travel, infrared, hooks = {}) {
  const live = !!hooks.power;
  const nodes = [],
    panel = $("objective"),
    marker = $("marker");
  const collected = new Set();
  let linked = -1,
    dockOrigin,
    dockRotation,
    tracking = false,
    film = null;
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
    $("cut").hidden = next !== "intro";
    $("voice").hidden = next === "free";

    $("diagnosis").hidden = true;
    panel.hidden = marker.hidden = next !== "fly";
    $("story").hidden = !["lost", "done"].includes(next);
    $("sync").hidden = true;
    set("mode", playing ? "Free flight" : "Adventure");
    nodes.forEach(
      (o, i) =>
        (o.visible =
          (playing && (i < 3 ? !collected.has(i) : i === index)) ||
          (i === 3 && age >= 0)),
    );
    if (live) {
      $("survey").hidden = true;
      $("course").hidden = true;
    }
    if (!review) {
      tracking = lock = reading = ready = false;
      scan = phase = pulses = miss = 0;
    }
    if (live) {
      document.querySelector("aside").hidden = true;
      if (next !== "fly") hooks.quiet?.();
    }
  }
  function title() {
    mode("title");
    set("startGame", "Play mission  ›");
    $("startGame").disabled = false;
  }
  function roll(kind, cam) {
    film = sequence(kind, pilot, cam, (end, carrying) => {
      if (hooks.flightPose) hooks.flightPose(end, carrying);
      else {
        end.position.copy(pilot.pos).add(V(2, 2, 7));
        end.quaternion.copy(pilot.rotation);
      }
    });
    hooks.flush?.();
    document.body.classList.toggle("inFilm", true);
    $("cut").hidden = false;
    set("shotName", "");
  }
  function start() {
    collected.clear();
    linked = -1;
    travel(0);
    survey?.reset();
    age = -1;
    scenes[0].scene.userData.online = false;
    diversion = -1;
    checkpoint = null;
    elapsed = count = index = heat = 0;
    hull = 100;
    review = false;
    hooks.power?.(0.12);
    for (const item of scenes) item.scene.userData.campaign = true;
    mode("intro");
    for (let i = 0; i < 3; i++) {
      build(i);
      nodes[i].visible = true;
    }
    roll("intro");
    sound("launch");
    say("launch");
  }
  function selectPort(j) {
    lock = tracking = false;
    if (state === "map") {
      mode("fly");
      review = false;
    }
    if (
      state === "fly" &&
      j >= 0 &&
      ((index < 3 && !collected.has(j)) || j === legs[index][0])
    ) {
      if (index < 3 && index !== j) begin(j);
      diversion = -1;
    } else diversion = j;
    if (state === "free") highlightPort();
  }
  function openMap(i, resume = true) {
    review = resume;
    index = i;
    mode("map");
    if (i === 1) hooks.preload?.();
    if (live) {
      chart(i, collected, resume);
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
          ((survey?.score ?? 0) +
            250 * (linked >= 0 ? 5 : age >= 0 ? 4 : count)) +
          " XP",
      );
      sound("map");
      $("plot").disabled = false;
    }
  }
  function begin(i, retry = false) {
    index = i;
    review = false;
    if (i === 1) hooks.preload?.();
    if (retry && checkpoint) {
      hooks.restore?.(checkpoint.site);
      pilot.pos.copy(checkpoint.pos);
      pilot.vel.setScalar(0);
      pilot.rotation.copy(checkpoint.rotation);
      pilot.reset();
      hull = 100;
      heat = 0;
    } else {
      checkpoint = {
        site: hooks.site?.() ?? legs[i][0],
        pos: pilot.pos.clone(),
        rotation: pilot.rotation.clone(),
      };
    }
    if (i === 3) hooks.visibleLight?.();
    if (i === 3) deploy = 1;
    build(i);
    hooks.releaseBurn?.();
    diversion = -1;
    originDistance = delta().length();

    mode("fly");
    set(
      "chapter",
      i < 3
        ? "1 EARTH   2 MOON   3 SUN"
        : i === 3
          ? "ARRAY   /   BERTH 07"
          : "RETURN   /   EARTH",
    );
    $("assist").hidden = $("interact").hidden = false;
    set("task", legs[i][1]);
    set("brief", legs[i][2]);
    set("inventory", count + " / 3 PARTS FITTED");
    if (live) $("burns").hidden = false;
    if (live) marker.classList.toggle("berth", i === 3);
  }
  function show(title, text, cta) {
    set("storyTitle", title);
    set("storyText", text);
    set("continue", cta);
  }
  function scrape(hit) {
    return Math.max(0, hit.speed - 0.35) * 16;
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
    if (film) return true;
    if (["fly", "free", "map"].includes(state)) {
      if (/^Digit[0123]$/.test(key)) {
        selectPort(Number(key.at(-1)) - 1);
        return true;
      }
      if (key === "KeyT" && state !== "map") {
        if (state === "free" && diversion < 0) diversion = nearest(world());
        tracking = !tracking;
        lock = false;
        return true;
      }
      if (key === "KeyN" && live) {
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
    if (key === "Burn" && state === "fly") {
      tracking = true;
      lock = false;
      return true;
    }
    if (linked >= 0 && state === "fly" && key === "KeyX") return true;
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
      if (fromTitle) {
        age = linked = -1;
        for (const item of scenes) {
          item.scene.userData.campaign = item.scene.userData.online = false;
          item.world = null;
        }
        if (hub) hub.root.visible = false;
        travel(0);
      } else hooks.restore?.(hooks.site());
      highlightPort();
      return true;
    }
    if (state === "free") return false;
    if (state === "title") {
      if (key === "Enter") start();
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
    if (state === "lost") {
      if (key === "Enter" || key === "KeyR") begin(index, true);
      return true;
    }
    if (state !== "fly") return true;
    if (linked >= 0 && key === "KeyM") return true;
    if (key === "KeyM") {
      openMap(index, true);
      return true;
    }
    if (key === "KeyR" && linked >= 0) {
      title();
      return true;
    }
    if (key === "KeyR") {
      begin(index, true);
      return true;
    }
    if (key === "KeyF") {
      lock = !lock;
      tracking = false;
    }
    if (key === "Enter" || key === "KeyX") capture();
    return /^(Digit[123]|KeyT|KeyF|KeyX|Enter)$/.test(key);
  }
  function steer(keys) {
    if (!live || !["fly", "free"].includes(state)) return;
    if (
      [...keys].some((k) => /^(Key[WASDBQE]|Arrow.*|Space|Control.*)$/.test(k))
    )
      lock = false;
    if ([...keys].some((k) => /^(Key[JKLZ]|Comma)$/.test(k)))
      tracking = lock = false;
    if ((!lock && !tracking) || (state === "free" && diversion < 0)) return;
    const p = world(),
      j = diversion >= 0 ? diversion : legs[index][0],
      dest = diversion >= 0 ? ports[j] : p.clone().add(delta());
    const diff = bearing(pilot, dest, p, j, diversion < 0);
    if (diversion < 0 && p.distanceTo(dest) < 32)
      pilot.aim.setFromRotationMatrix(
        new T.Matrix4().lookAt(p, target(), V(0, 1, 0)),
      );
    if (tracking && !lock) {
      // Bearing hold turns the ship only. The pilot controls each burn.
      if (
        !keys.has("KeyW") ||
        [...keys].some((k) => /^(Key[ASDB]|Space|Control.*|Shift.*)$/.test(k))
      )
        return;
      if (
        V(0, 0, -1)
          .applyQuaternion(pilot.rotation)
          .dot(diff.clone().normalize()) < 0.55 &&
        diff.length() > 5
      )
        return V();
      return cruiseForce(diff, pilot.vel, survey.boost);
    }
    return cruiseForce(diff, pilot.vel, survey.boost);
  }
  function tick(dt, cam) {
    const pWorld = world();
    if (age >= 0) {
      age += dt;
      hub.update(elapsed, age, dockOrigin, dockRotation);
    }
    if (linked >= 0) {
      linked += dt;
      hooks.power?.(0.12 + 0.88 * ease(linked / 5));
      if (state === "fly") {
        hooks.camera?.(dt);
        if (linked > 1) say("saved");
        set(
          "brief",
          linked < 5
            ? "Restoring grid   " + Math.floor((100 * linked) / 5) + "%"
            : "Shelters online. Keep flying or press R to return to the menu.",
        );
        set(
          "condition",
          1250 +
            (survey?.score ?? 0) +
            " XP   ·   " +
            Math.round(elapsed) +
            " S",
        );
        marker.hidden = true;
        $("course").hidden = true;
        if (live) survey.update(pWorld, dt, cam);
        return;
      }
    }
    if (index !== 3 || state !== "fly") hooks.camera?.(dt);
    if (live && ["fly", "free"].includes(state)) {
      survey.update(pWorld, dt, cam);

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
            (lock ? "GUIDANCE" : tracking ? "BEARING HOLD" : "MANUAL") +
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
      hooks.camera?.(dt);
    }
    if (pilot.impact) hull = Math.max(0, hull - scrape(pilot.impact));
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
    if (dist < 120 && index === 4 && age > 9) say("home");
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
          : index === 4 && age >= 0 && age < 9
            ? "Collector locked. Scroll out and right-drag to follow the current. Fly home when ready."
            : tracking
              ? "Hold W to close in. Release to coast. B brakes. Drag to steer freely."
              : dist > 400
                ? "Hold to fly toward the marker. Release to coast, or steer freely with the mouse."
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
        sound("collect");
        collected.add(index);
        count = collected.size;
        const next = [0, 1, 2].find((i) => !collected.has(i)) ?? 3;
        const part = index;
        if (part === 2) hooks.visibleLight?.();
        scenes[legs[part][0]].world = null;
        begin(next);
        if (next === 3) {
          deploy = 0;
          carrier.visible = false;
          roll("assembly", cam);
          say("dock");
        } else say(["wheelFit", "shieldFit", "inverterFit"][part]);
      } else if (index === 3) {
        dockOrigin = pilot.pos.clone();
        dockRotation = pilot.rotation.clone();
        age = 0;
        scenes[0].scene.userData.online = true;
        hub.update(elapsed, 0, dockOrigin, dockRotation);
        begin(4);
        sound("activation");
        roll("extraction", cam);
        hooks.visibleLight?.();
      } else {
        linked = 0;
        lock = tracking = reading = false;
        if (live) $("burns").hidden = true;
        set("chapter", "MISSION COMPLETE");
        set("task", "A new dawn");
        $("assist").hidden = $("interact").hidden = true;
        $("sync").hidden = true;
        sound("victory");
        roll("grid", cam);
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
    set(
      "assist",
      tracking
        ? "T   Release bearing"
        : lock
          ? "F   Release guidance"
          : "T   Aim at target",
    );
    if (live) $("assist").dataset.key = lock ? "KeyF" : "KeyT";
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
    marker.style.setProperty?.("--mx", 50 + 50 * x + "vw");
    marker.style.top = 50 - 50 * y + "%";
    marker.classList.toggle("ready", ready);
    const name = diversion >= 0 ? names[diversion] : legs[index][1];
    set(
      "range",
      (behind ? "TURN  ·  " : "") + name.toUpperCase() + "  ·  " + metric(dist),
    );
  }
  function direct(dt, cam) {
    if (!film) return;
    const shot = film(dt, cam);
    const { kind, t } = shot;
    set("shotName", shot.label);
    if (kind === "intro") {
      if (t >= 7 && t < 11.2 && announced === "launch") {
        sound("release");
        say("release");
      }
      if (t >= 11.2 && t < 16.3) say("fault");
      $("diagnosis").hidden = t < 11.2 || t > 16.8;
      if (t >= 16.3) say("orbit");
    } else if (kind === "assembly") {
      deploy = shot.deploy;
      hub.update(elapsed + t, -1);
      carrier.position.copy(pilot.pos);
      carrier.quaternion.copy(pilot.rotation);
      carrier.scale.set(
        0.24 + 0.76 * deploy,
        0.22 + 0.78 * deploy,
        0.4 + 0.6 * deploy,
      );
      carrier.visible = !hooks.nose?.() || (t > 0.5 && t < 5);
      pilot.craft.visible = deploy < 0.42;
    } else if (kind === "extraction") {
      age = t;
      hub.update(elapsed + t, age, dockOrigin, dockRotation);
      pilot.craft.visible = !hooks.nose?.() || t < 12;
      if (t >= 2.25 && t < 8.25) say("power");
      if (t >= 8.25) say("online");
    } else if (kind === "grid") {
      linked = t;
      hooks.power?.(0.12 + 0.88 * ease((t - 1.4) / 4.5));
      if (t >= 1.6) say("saved");
      age += dt;
      hub?.update(elapsed + t, age, dockOrigin, dockRotation);
    }
    if (shot.done) {
      film = null;
      if (kind === "intro") begin(0);
      document.body.classList.toggle("inFilm", false);
      $("cut").hidden = true;
      hooks.flush?.();
    }
    return shot;
  }
  return {
    begin,
    title,
    action,
    steer,
    tick,
    direct,
    destructive(hit) {
      return (
        hit.speed >= 0.65 ||
        (state === "fly" && linked < 0 && scrape(hit) >= hull)
      );
    },
    breakup() {
      lock = tracking = reading = ready = false;
      if (carrier) carrier.visible = false;
      hooks.flush?.();
      hooks.quiet?.();
      if (live) silence();
      sound("crash");
    },
    recover() {
      hooks.flush?.();
      if (state === "free") {
        const site = hooks.site?.() ?? 0;
        pilot.pos.copy(ports[site]).sub(origins[site]);
        pilot.vel.setScalar(0);
        pilot.rotation.identity();
        pilot.reset();
      } else if (linked >= 0) {
        hooks.restore?.(0);
        pilot.pos.set(9, 1, -54);
        pilot.vel.setScalar(0);
        pilot.rotation.identity();
        pilot.reset();
      } else begin(index, true);
    },
    get fitted() {
      return state === "intro"
        ? collected
        : state === "fly" && index < 4
          ? collected
          : state === "free"
            ? 0
            : -1;
    },
    get online() {
      return age >= 0;
    },
    get boost() {
      return survey?.boost;
    },
    cancel() {
      tracking = lock = false;
    },
    get paused() {
      return ["title", "lost", "map", "done"].includes(state);
    },
    get cinematic() {
      return !!film || !["fly", "free"].includes(state);
    },
    get active() {
      return state !== "free";
    },
  };
}
