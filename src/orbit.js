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
    wings = [],
    folds = [];
  box(o, dark, 0, 0, 0, 5, 4, 2);
  for (let i = -2; i <= 2; i++)
    box(o, i % 2 ? gold : alloy, i * 0.94, 0, 1, 0.85, 3.65, 0.36);
  for (let sign of [-1, 1]) {
    for (let j = -3; j <= 3; j++) {
      box(o, dark, 0, j * 0.47, 1.24, 4.8, 0.05, 0.14);
      box(o, alloy, sign * 2.34, j * 0.47, 1.28, 0.29, 0.25, 0.24);
    }
    const w = group(o, sign * 2.5, 0, 0);
    wings.push(w);
    let end = w;
    for (let i = 0; i < 4; i++) {
      const leaf = group(end, sign * (i === 0 ? 1 : 7.8), 0, 0);
      end = leaf;
      folds.push(leaf);
      box(leaf, cell, sign * 3.9, 0, 0.3, 7.63, 10, 0.155);
      box(leaf, alloy, 0, 0, 0.33, 0.14, 10.2, 0.23);
      box(leaf, alloy, sign * 3.9, 0, 0, 7.8, 0.28, 0.4);
    }
    const fin = group(o, 0, sign * 2, 0);
    fin.rotation.y = 1.03;
    for (let j = 0; j < 3; j++)
      box(fin, radiator, 0, sign * (1.68 + j * 3.4), 0, 5, 3.32, 0.19);
    wings.push(fin);
  }
  return (f) => {
    folds.forEach(
      (leaf, i) =>
        (leaf.rotation.y = i % 4 ? (i % 2 ? 1 : -1) * (1 - f) * 2.9 : 0),
    );
    wings.forEach((w, i) => {
      const sign = i < 2 ? 1 : -1;
      if (i % 2) w.scale.y = Math.max(0.025, f);
      else {
        w.scale.x = Math.max(0.18, f);
        w.rotation.y = sign * (1 - f) * 1.35;
        w.scale.y = 0.42 + 0.58 * f;
      }
    });
  };
}
function stage(p) {
  const o = group(p, -25, 0, -62);
  o.rotation.set(-0.19, 0.52, -0.39);
  const steel = mat(0xbcc1c7, 0.91, 0.18);
  steel.map = pattern(512, 1024, (c) => {
    for (let i = 0; i < 1024; i++) {
      c.fillStyle = "hsl(215,6%," + (81 + rand() * 15) + "%)";
      c.fillRect(0, i, 512, 1);
    }
    for (let i = 0; i < 1024; i += 46) {
      c.fillStyle = "#474953";
      c.fillRect(0, i, 512, 2);
    }
  });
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
    for (let [y, h, w] of [
      [-16, 11, 4],
      [17, 5, 2],
    ]) {
      const fin = box(o, steel, s * (3.8 + w * 0.35), y, -0.9, w, h, 0.8);
      fin.rotation.z = s * 0.33;
      box(o, dark, s * 4, y, -0.45, 0.65, h, 0.68);
    }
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
  const eject = group(o, 0, 6, 5);
  const unfold = satellite(eject);
  return (t) => {
    const u = t % 20;
    eject.position.set(u * 0.77, 6 - u * 0.39, 6 + u * 0.97);
    eject.rotation.y = u * 0.044;
    unfold(T.MathUtils.smoothstep(u, 4, 15));
    o.position.y = Math.sin(t * 0.15) * 1.35;
  };
}
export function earth(scene) {
  const env = pattern(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    [
      "#191e29",
      "#34425e",
      "#8294a8",
      "#fff8ed",
      "#3b526d",
      "#111521",
      "#090911",
      "#444452",
    ].forEach((v, i) => g.addColorStop(i / 7, v));
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "white";
    c.fillRect(160, 0, 34, 256);
    c.fillRect(392, 0, 12, 256);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentIntensity = 1.1;
  const update = stage(scene);
  const positions = [],
    links = [];
  for (let i = 0; i < 3599; i++) {
    const a = i * 0.000872664625;

    positions.push(
      V(
        26 - 4500 * Math.sin(a) - 150000 * (1 - Math.cos(a)),
        12 + 36500 * Math.sin(a) - 290000 * (1 - Math.cos(a)),
        -195 - 102000 * Math.sin(a),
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
        o.rotation.set(-0.23, 1.24, 0.31 + i * 0.000873);
      },
    );
    b.castShadow = false;
  }
  const near = group(scene, 32, 2, -86);
  near.rotation.set(-0.23, -0.18, 0.28);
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
    update(t);
    line.visible = hud;
  };
}
