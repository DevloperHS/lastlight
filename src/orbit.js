import { stainless, skinStage } from "./hull";
import {
  weld,
  line as umbilical,
  foil,
  skin,
  amber,
  strut,
} from "./fabrication";
import {
  T,
  V,
  put,
  group,
  box,
  tube,
  mesh,
  mat,
  alloy,
  dark,
  ivory,
  gold,
  radiator,
  cell,
  batch,
  pattern,
  rand,
  basic,
} from "./kit";
function satellite(p) {
  const o = group(p),
    core = group(o),
    leaves = [],
    fins = [];
  box(core, dark, 0, 0, 0, 4.4, 4.9, 1.66);
  for (let i = -2; i <= 2; i++) {
    box(core, i % 2 ? foil : skin, i * 0.84, 0, 1, 0.77, 4.65, 0.4);
    for (let j = 0; j < 6; j++)
      box(core, dark, i * 0.84, j * 0.69 - 1.74, 1.202, 0.61, 0.048, 0.05);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      umbilical(
        core,
        i % 2 ? dark : amber,
        0.056,
        [s * 2.2, i * 0.25, 0],
        [s * 1.8, -1.66, 1.32],
        [s * 0.7, -1.95 + i * 0.11, 1.26],
      );
    let edge = group(o, s * 2.25, 0, 0);
    for (let i = 0; i < 8; i++) {
      const pivot = group(edge, i ? s * 4 : 0, 0, 0),
        plate = group(pivot);
      box(plate, cell, s * 2, 0, 0, 3.89, 6.78, 0.053);
      for (const y of [-3.42, 3.42])
        box(plate, alloy, s * 2, y, 0, 4, 0.055, 0.08);
      box(plate, alloy, 0, 0, 0, 0.09, 6.88, 0.09);
      for (const y of [-2.9, 0, 2.9]) tube(plate, gold, 0, y, 0, 0.085, 0.29);
      weld(plate);
      leaves.push({ pivot, i, s });
      edge = pivot;
    }
    let foot = group(o, 0, s * 2.42, 0);
    foot.rotation.y = 0.42;
    for (let i = 0; i < 3; i++) {
      const hinge = group(foot, 0, i ? s * 3.27 : 0, 0);
      box(hinge, radiator, 0, s * 1.63, 0, 4, 3.21, 0.074);
      for (let j = -2; j <= 2; j++)
        box(hinge, alloy, j * 0.89, s * 1.63, 0.05, 0.044, 3.21, 0.04);
      box(hinge, dark, 0, 0, 0, 4.13, 0.08, 0.124);
      fins.push({ hinge, i, s });
      foot = hinge;
    }
  }
  weld(core);
  return (f) => {
    for (const { pivot, i, s } of leaves)
      pivot.rotation.y =
        s * (1 - f) * (i === 0 ? -1.507 : i % 2 ? 3.014 : -3.014);
    for (const { hinge, i, s } of fins)
      hinge.rotation.x =
        s *
        (1 - T.MathUtils.smoothstep(f, 0.15, 0.92)) *
        (i === 0 ? -1.48 : i % 2 ? 2.96 : -2.96);
  };
}
function stage(p) {
  const o = group(p, -24, 2, -66);
  o.rotation.set(-0.24, 0.17, -0.34);
  const steel = stainless();
  skinStage(o, steel);
  tube(o, steel, 0, -9, 0, 4.5, 26);
  tube(o, steel, 0, 14, 0, 4.5, 3);
  const profile = [];
  for (let i = 0; i <= 24; i++)
    profile.push(
      new T.Vector2(
        4.5 * Math.cos((i / 24) * 1.57),
        15.5 + 10 * Math.sin((i / 24) * 1.57),
      ),
    );
  mesh(o, new T.LatheGeometry(profile, 48), steel);
  const shell = mesh(
    o,
    new T.CylinderGeometry(4.5, 4.5, 8.5, 56, 1, true, 1, 4.28),
    steel,
    0,
    8.25,
    0,
  );
  shell.material.side = T.DoubleSide;
  box(o, dark, 0, 8, 0, 7, 8, 3);
  for (let i = 0; i < 12; i++) {
    const y = 4.6 + i * 0.58;
    box(o, i % 3 ? alloy : dark, 0, y, 1.87, 6.5, 0.39, 3.5);
    for (let j = -3; j <= 3; j++) {
      box(o, j % 2 ? gold : dark, j, y, 3.67, 0.16, 0.44, 0.14);
      box(o, ivory, j + 0.16, y, 3.68, 0.08, 0.31, 0.11);
    }
  }
  for (const s of [-1, 1]) box(o, alloy, s * 3.31, 8, 3.64, 0.18, 7.8, 0.28);
  for (let s of [-1, 1]) {
    const door = group(o, s * 3.78, 8.25, 2.43);
    door.rotation.y = s * 0.58;
    box(door, steel, 0, 0, 2.1, 0.17, 8.6, 4.2);
    for (let i = -3; i <= 3; i++) box(door, alloy, 0, i, 2.1, 0.32, 0.07, 4);
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * 1.047) * 2.7,
      z = Math.cos(i * 1.047) * 2.7;
    tube(o, dark, x, -23, z, 0.59, 2.5, 1.25);
    tube(o, alloy, x, -24.2, z, 1.26, 0.11);
    const plume = basic(0x6bbcff);
    plume.transparent = true;
    plume.opacity = 0.038;
    plume.depthWrite = false;
    tube(o, plume, x, -28, z, 0.87, 7, 0.08);
  }
  const shuttles = Array.from({ length: 3 }, () => {
    const part = group(o);
    return { part, open: satellite(part) };
  });
  return (t) => {
    for (let j = 0; j < 3; j++) {
      const u = (t + 2 + j * 29) % 87,
        { part, open } = shuttles[j];
      part.visible = u < 54;
      if (!part.visible) continue;
      part.position.set(u * 2.44, 8.1 + u * 0.09, 7 + u * 0.57);
      part.rotation.set(-0.11, u * 0.019, 0.11 + u * 0.007);
      open(T.MathUtils.smootherstep(u, 5, 18));
    }
    o.position.y = Math.sin(t * 0.098) * 1.14;
    o.rotation.z = -0.39 + 0.032 * Math.sin(t * 0.056);
  };
}
export function earth(scene) {
  const env = pattern(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    [
      "#020308",
      "#040508",
      "#030509",
      "#121d2e",
      "#daae83",
      "#456589",
      "#273852",
      "#0a111d",
    ].forEach((v, i) =>
      g.addColorStop([0, 0.22, 0.42, 0.485, 0.51, 0.56, 0.76, 1][i], v),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    const light = c.createRadialGradient(376, 123, 1, 376, 123, 56);
    light.addColorStop(0, "#fff4cc");
    light.addColorStop(0.08, "#ffcfa2");
    light.addColorStop(1, "#ffaa7700");
    c.fillStyle = light;
    c.fillRect(0, 0, 512, 256);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentIntensity = 1.7;
  const update = stage(scene);
  const positions = [],
    links = [];
  for (let i = 0; i < 3599; i++) {
    const a = i * 0.000872664625;

    positions.push(
      V(
        62 - 6000 * Math.sin(a) - 56000 * (1 - Math.cos(a)),
        15 + 36300 * Math.sin(a) - 155000 * (1 - Math.cos(a)),
        -228 - 123000 * Math.sin(a),
      ),
    );
  }
  // Distant formations share geometry and draw calls.
  for (const [m, w, h, d] of [
    [cell, 69, 10, 0.36],
    [radiator, 4, 24, 2],
    [gold, 6, 5, 3],
  ]) {
    const b = batch(
      scene,
      new T.BoxGeometry(w, h, d),
      m,
      positions.length,
      (o, i) => {
        o.position.copy(positions[i]);
        o.rotation.set(-0.23, -1.03, 0.22 + i * 0.000873);
      },
    );
    b.castShadow = false;
  }
  const near = group(scene, 40, -9, -127);
  near.rotation.set(-0.21, -0.56, 0.2);
  satellite(near)(1);
  links.push(near.position, ...positions.slice(0, 140));
  const line = put(
    scene,
    new T.Line(
      new T.BufferGeometry().setFromPoints(links),
      new T.LineDashedMaterial({
        color: 0x60e6ff,
        dashSize: 3,
        gapSize: 2,
        depthTest: false,
      }),
    ),
  );
  line.computeLineDistances();
  return (t, hud) => {
    near.rotation.x = -0.21 + 0.043 * Math.sin(0.064 * t);
    update(t);
    line.visible = hud;
  };
}
