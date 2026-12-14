import {
  T,
  group,
  mesh,
  box,
  tube,
  mat,
  dark,
  ivory,
  alloy,
  gold,
  cell,
  batch,
  rand,
} from "./kit";
import { weld, skin, amber, casing, foil, line, strut } from "./fabrication";
const graphite = mat(0x404349, 0.54, 0.55);
const weathered = mat(0x968b75, 0.38, 0.6);
function truss(p, x, y, z, length, h, width) {
  const rack = group(p, x, y, z);
  const n = Math.ceil(length / 2.6);
  for (let side of [-1, 1]) {
    const v = (side * width) / 2;
    for (let j = 0; j <= 1; j++)
      box(rack, graphite, length / 2, h * j, v, length, 0.12, 0.12);
    for (let k = 0; k < n; k++)
      strut(
        rack,
        weathered,
        0.073,
        [(k * length) / n, (k % 2) * h, v],
        [((k + 1) * length) / n, (1 - (k % 2)) * h, v],
      );
  }
  for (let k = 0; k <= n; k++)
    box(rack, alloy, (k * length) / n, 0, 0, 0.11, 0.09, width);
  return rack;
}
function vessel(p, r, h, x, z) {
  const tank = group(p, x, 0, z);
  tube(tank, graphite, 0, 0.25, 0, r * 1.13, 1.1);
  tube(tank, skin, 0, h / 2, 0, r, h);
  const cap = mesh(tank, new T.SphereGeometry(r, 32, 12), alloy, 0, h, 0);
  cap.scale.y = 0.46;
  for (let i = 1; i < 6; i++)
    tube(
      tank,
      i === 4 ? amber : graphite,
      0,
      (i * h) / 6,
      0,
      r + 0.033,
      i === 4 ? 0.31 : 0.072,
    );
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * 0.39;
    line(
      tank,
      i === 0 ? amber : alloy,
      0.108,
      [dx, 0.14, r + 1],
      [dx, 0.6, r + 0.32],
      [dx, h - 0.28, r + 0.32],
      [dx, h + 0.62, r - 0.18],
      [dx, h + 0.7, 0],
    );
  }
  for (let y = 0.4; y < h; y += 0.43)
    box(tank, dark, -r - 0.19, y, 0, 0.064, 0.064, 0.68);
  for (const s of [-1, 1])
    tube(tank, alloy, -r - 0.19, h * 0.5, s * 0.335, 0.044, h);
}
export function plant(scene) {
  const p = group(scene);
  for (let j = 0; j < 3; j++) {
    const x = 21 + j * 15,
      z = -28 - j * 8,
      h = [6, 10, 7][j],
      w = 13;
    casing(p, skin, x, h * 0.5, z, w, h, 35, 0.32);
    for (let k = -16; k <= 16; k += 4) {
      box(p, graphite, x, h * 0.5, z + k, w + 0.29, h + 0.13, 0.25);
      for (let s of [-1, 1])
        strut(
          p,
          alloy,
          0.125,
          [x + s * 6.64, 0.3, z + k],
          [x + s * 6.64, h - 0.3, z + k + 3.9],
        );
    }
    for (let k = 0; k < 6; k++) {
      casing(p, graphite, x - 5 + k * 2, h + 0.39, z, 1.65, 0.57, 30, 0.08);
      for (let a = -14; a <= 14; a += 2)
        box(p, alloy, x - 5 + k * 2, h + 0.71, z + a, 1.44, 0.071, 0.09);
    }
    box(p, dark, x, h * 0.38, z + 17.52, 7, h * 0.76, 0.28);
    for (let a = 0; a < 10; a++)
      box(p, weathered, x, 0.46 + a * h * 0.069, z + 17.71, 6.6, 0.066, 0.07);
    box(p, amber, x, h * 0.8, z + 17.9, 8, 0.24, 0.39);
    for (let s of [-1, 1])
      box(p, graphite, x + s * 4, h / 2, z + 17.81, 0.39, h, 0.47);
  }
  vessel(p, 3, 9, 31, -4);
  vessel(p, 2.35, 6.1, 38, -7);
  vessel(p, 2.8, 11, -24, -47);
  vessel(p, 2.2, 8.4, -19.5, -33);
  vessel(p, 3, 7.9, -26, -36);
  vessel(p, 1.45, 6.8, -20, -43);
  truss(p, -34, 5.37, -39, 21, 1.2, 2.5);
  for (let j = 0; j < 5; j++) {
    const x = -33 + j * 4.8;
    for (let s of [-1, 1]) box(p, graphite, x, 2.6, -39 + s, 0.27, 5.7, 0.27);
  }
  for (let i = 0; i < 5; i++)
    line(
      p,
      i % 3 ? alloy : amber,
      0.16,
      [13 + i * 0.45, 0, -14],
      [13 + i * 0.45, 3, -8],
      [13 + i * 0.45, 3, -4],
      [24, 3, -4 + i * 0.48],
      [28, 3, -4 + i * 0.48],
    );
  const rig = group(p, -33, 0, -63);
  for (const s of [-1, 1])
    for (const a of [-1, 1])
      box(rig, graphite, s * 1.45, 9, a * 1.45, 0.28, 19, 0.28);
  for (let i = 0; i < 6; i++)
    for (let s of [-1, 1]) {
      strut(
        rig,
        amber,
        0.1,
        [s * 1.45, i * 3, -1.45],
        [-s * 1.45, i * 3 + 3, -1.45],
      );
      strut(
        rig,
        alloy,
        0.1,
        [s * 1.45, i * 3, -1.45],
        [s * 1.45, i * 3 + 3, 1.45],
      );
    }
  casing(rig, skin, 0, 17, 0, 5, 3, 4.8);
  truss(rig, -38, 17.7, 0, 47, 2, 2.4);
  strut(rig, alloy, 0.14, [0, 19, 0], [0, 25, 0]);
  for (const x of [-36, -20, 8])
    strut(rig, dark, 0.065, [0, 25, 0], [x, 19, 0]);
  for (const x of [-31, -30]) strut(rig, alloy, 0.052, [x, 18, 0], [x, -4, 0]);
  box(rig, amber, -30.5, -4, 0, 3, 1.5, 2.3);
  for (let i = 0; i < 12; i++) {
    const x = 8 + (i % 4) * 5,
      z = -66 - 8 * Math.floor(i / 4);
    casing(p, i % 5 ? skin : weathered, x, 1.55, z, 4.5, 3.5, 6.5, 0.12);
  }
  for (let i = 0; i < 8; i++) {
    const x = -19 + i * 0.4;
    box(p, i % 2 ? graphite : alloy, x, 1, -56, 0.26, 0.27, 38);
  }
  weld(p);
  batch(scene, new T.BoxGeometry(7, 0.13, 4), cell, 420, (o, i) => {
    o.position.set(7 + (i % 21) * 7.5, 1.48, -98 - Math.floor(i / 21) * 6);
    o.rotation.x = 0.4;
  });
  batch(scene, new T.BoxGeometry(0.32, 1.78, 0.32), alloy, 420, (o, i) =>
    o.position.set(7 + (i % 21) * 7.5, 0.61, -98 - Math.floor(i / 21) * 6),
  );
}
export function breech(rail) {
  const o = group(rail);
  casing(o, skin, 0, -5.63, 0, 8.6, 1.15, 5, 0.16);
  for (let j = -3; j <= 3; j++)
    box(o, graphite, j, -5.19, 2.5, 0.2, 1.33, 0.21);
  for (const s of [-1, 1]) {
    for (const z of [-1.2, 1.2])
      strut(o, weathered, 0.31, [s * 3.58, -5.16, z], [s * 1.56, -2.61, 0]);
    for (let k = 0; k < 3; k++)
      tube(o, alloy, s * 3.55, -4.95, k - 1, 0.14, 0.44);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const x = s * 3.38,
        z = -j * 10;
      box(o, graphite, x, -1.1, z, 1.1, 3.35, 1.83);
      box(o, skin, x, 0.08, z, 1.17, 1.32, 2);
      box(o, amber, x, -0.51, z, 1.24, 0.22, 2.13);
      for (let a = 0; a < 6; a++)
        box(o, dark, x, -1.07 - a * 0.18, z + 0.936, 0.85, 0.085, 0.11);
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 10;
        box(
          o,
          k % 3 ? alloy : graphite,
          s * 2.7 * Math.cos(a),
          2.7 * Math.sin(a),
          z + 0.22,
          0.38,
          0.83,
          1.17,
        ).rotation.z = s * a;
      }
      for (let k = 0; k < 4; k++)
        line(
          o,
          k === 2 ? amber : graphite,
          0.11,
          [x, -0.3, z + 0.8],
          [x + s * 0.68, -0.4, z + 1.3 + k * 0.32],
          [x + s * 0.75, -1.5, z + 1.83 + k * 0.32],
          [x + s * 0.63, -2.32, z + 2.1 + k * 0.32],
        );
    }
    for (let i = 0; i < 3; i++)
      box(
        o,
        i === 0 ? amber : alloy,
        s * (3.54 + i * 0.31),
        -2.35,
        -75,
        0.23,
        0.23,
        158,
      );
    truss(o, s * 3.5, -3, 2, 12, 1.6, 1.2).rotation.y = Math.PI / 2;
  }
  weld(o);
}
