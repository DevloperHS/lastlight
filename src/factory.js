import {
  T,
  group,
  mesh,
  box,
  tube,
  batch,
  mat,
  alloy,
  dark,
  cell,
  pattern,
} from "./kit";
import { weld, skin, strut, line } from "./fabrication";
import { beforeMerge } from "./lunarContacts";

// Meter-scale fabricated plant. All pipe racks terminate in service modules.
const beam = mat(0x737578, 0.66, 0.56);
const plinth = mat(0x827e78, 0.12, 0.94);
const jacket = mat(0xe3e0d8, 0.31, 0.54);
const bronze = mat(0xa57743, 0.49, 0.52);
const graphite = mat(0x32363a, 0.36, 0.69);
let seed = 441;
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

function cladding(c) {
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++) {
      const x = i * 128,
        y = j * 256;
      c.fillStyle = "hsl(42,5%," + (65 + random() * 19) + "%)";
      c.fillRect(x, y, 128, 256);
      c.fillStyle = "#404040";
      c.fillRect(x, y, 2, 256);
      c.fillRect(x, y, 128, 2);
      for (let k = 0; k < 7; k++) {
        c.fillStyle = "#474743";
        c.fillRect(x + 6, y + 11 + k * 39, 2, 3);
        c.fillRect(x + 120, y + 11 + k * 39, 2, 3);
      }
      if (random() < 0.25) {
        c.fillStyle = "#454749";
        c.fillRect(x + 16, y + 43, 34, 5);
        c.fillStyle = "#a47741";
        c.fillRect(x + 16, y + 51, 19, 4);
      }
      for (let n = 0; n < 62; n++) {
        c.fillStyle = random() < 0.5 ? "#39302c0b" : "#fffcee10";
        c.fillRect(
          x + random() * 124,
          y + random() * 256,
          random() * 3,
          random() * 115,
        );
      }
    }
  const dust = c.createLinearGradient(0, 765, 0, 1024);
  dust.addColorStop(0, "#544f4800");
  dust.addColorStop(1, "#433f38bd");
  c.fillStyle = dust;
  c.fillRect(0, 765, 1536, 259);
  for (let i = 0; i < 29000; i++) {
    c.fillStyle = random() < 0.5 ? "#332b2235" : "#ffffef33";
    c.fillRect(random() * 1536, random() * 1024, random() * 4, random() * 2);
  }
}
jacket.map = pattern(1536, 1024, cladding);
jacket.bumpMap = jacket.map;
jacket.bumpScale = 0.012;
const mark = mat(0xeae8e0, 0.22, 0.55);
mark.map = pattern(512, 128, (c) => {
  c.fillStyle = "#323436";
  c.fillRect(0, 0, 512, 128);
  c.font = "bold 76px monospace";
  c.fillStyle = "#e0e0d8";
  c.fillText("FAB  02", 44, 92);
  c.fillStyle = "#af8041";
  c.fillRect(403, 0, 43, 128);
  c.fillRect(456, 0, 9, 128);
});

function foot(p, x, z, w = 1.32) {
  box(p, plinth, x, -0.37, z, w * 1.23, 1.7, w * 1.23);
  box(p, beam, x, 0.51, z, w, 0.17, w);
  for (const side of [-1, 1])
    box(p, alloy, x + side * w * 0.37, 0.62, z, 0.08, 0.14, w * 0.86);
}
function rack(p, x, z, length, h, angle = 0) {
  const o = group(p, x, 0, z);
  o.rotation.y = angle;
  const n = Math.ceil(length / 5);
  for (let k = 0; k <= n; k++) {
    const dx = (length * k) / n;
    for (const s of [-1, 1]) {
      foot(o, dx, s * 0.81, 0.68);
      box(o, beam, dx, h * 0.5, s * 0.81, 0.14, h, 0.14);
      strut(o, beam, 0.048, [dx, h - 0.12, s * 0.79], [dx, 0.6, 0]);
    }
    box(o, graphite, dx, h, 0, 0.3, 0.18, 2.03);
    box(o, graphite, dx, h + 1.22, 0, 0.11, 0.1, 1.82);
  }
  for (const s of [-1, 1]) {
    box(o, beam, length * 0.5, h + 0.12, s * 0.86, length, 0.18, 0.14);
    box(o, alloy, length * 0.5, h + 1.12, s * 0.86, length, 0.08, 0.08);
    for (let i = 0; i < 2 * n; i++) {
      const q = length / (n * 2);
      strut(
        o,
        beam,
        0.05,
        [i * q, h + 0.12 + (i % 2), s * 0.86],
        [(i + 1) * q, h + 0.12 + ((i + 1) % 2), s * 0.86],
      );
    }
  }
  for (let k = 0; k < 4; k++) {
    const z = (k - 1.5) * 0.37;
    strut(
      o,
      k === 1 ? bronze : alloy,
      k === 0 ? 0.17 : 0.118,
      [0, h + 0.33, z],
      [length, h + 0.33, z],
    );
    for (let i = 0; i <= n; i++) {
      const q = (length * i) / n;
      strut(
        o,
        graphite,
        0.192,
        [q - 0.04, h + 0.33, z],
        [q + 0.04, h + 0.33, z],
      );
    }
  }
}
function vessel(p, r, h, x, z, angle) {
  const o = group(p, x, 0, z);
  o.rotation.y = angle;
  const base = 2.84;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const u = a * r * 0.74,
        v = b * r * 0.74;
      foot(o, u, v, 0.96);
      box(o, beam, u, 1.67, v, 0.25, 2.56, 0.25);
      strut(o, beam, 0.064, [u, 0.61, v], [-u, base, v]);
      strut(o, beam, 0.062, [u, 0.61, v], [u, base, -v]);
    }
  tube(o, graphite, 0, base, 0, r + 0.21, 0.38, r + 0.21, 36);
  tube(o, beam, 0, base - 0.83, 0, r * 0.87, 1.33, 0.44, 28);
  tube(o, bronze, 0, 0.98, 0, 0.39, 1.3, 0.39, 16);
  tube(o, jacket, 0, (base + h) / 2, 0, r, h - base, r, 48);
  tube(o, alloy, 0, h + 0.31, 0, 0.57, 0.68, r, 48);
  tube(o, graphite, 0, h + 0.77, 0, 0.61, 0.29, 0.61, 24);
  for (const y of [base + 0.32, h - 0.15]) {
    tube(o, beam, 0, y, 0, r + 0.052, 0.1, r + 0.052, 48);
    tube(o, alloy, 0, y + 0.1, 0, r + 0.034, 0.035, r + 0.034, 48);
  }
  // Perforated service walk, stanchions and exposed pressure lines.
  const walk = h - 1.14;
  tube(o, graphite, 0, walk, 0, r + 0.69, 0.14, r + 0.69, 40);
  for (let i = 0; i < 15; i++) {
    const a = (i * Math.PI * 2) / 15;
    const X = Math.sin(a),
      Z = Math.cos(a);
    box(
      o,
      beam,
      X * (r + 0.61),
      walk + 0.51,
      Z * (r + 0.61),
      0.045,
      1.04,
      0.045,
    );
    strut(
      o,
      beam,
      0.046,
      [X * (r + 0.6), walk, Z * (r + 0.6)],
      [X * r, walk - 0.68, Z * r],
    );
  }
  for (const y of [0.51, 1.03])
    mesh(
      o,
      new T.TorusGeometry(r + 0.61, 0.026, 5, 48),
      bronze,
      0,
      walk + y,
      0,
    ).rotation.x = Math.PI / 2;
  for (let k = -1; k <= 1; k++) {
    const dx = k * 0.33;
    line(
      o,
      k ? alloy : bronze,
      k ? 0.095 : 0.133,
      [dx, 0.4, r + 1.43],
      [dx, 1, r + 1.22],
      [dx, 1.5, r + 0.85],
      [dx, h - 0.29, r + 0.85],
      [dx, h + 0.53, r + 0.61],
      [dx, h + 0.58, r - 0.32],
      [dx, h + 0.58, 0.22],
    );
    for (let y = 2; y < walk; y += 1.8)
      tube(o, graphite, dx, y, r + 0.85, 0.158, 0.107, 0.158, 10);
  }
  for (const s of [-1, 1])
    box(
      o,
      beam,
      -r - 0.74,
      (walk + 0.22) * 0.5,
      s * 0.3,
      0.068,
      walk + 0.61,
      0.066,
    );
  for (let y = 0.6; y <= walk; y += 0.38)
    box(o, alloy, -r - 0.74, y, 0, 0.051, 0.043, 0.63);
}
function hall(p, x, z, h, span, j) {
  const s = group(p, x, 0, z);
  const half = span / 2;
  box(s, plinth, 0, -0.34, 0, 13.72, 2.3, span + 0.76);
  box(s, jacket, 0, h / 2, 0, 12.3, h, span);
  const bays = Math.floor(span / 4);
  for (const side of [-1, 1]) {
    const dx = side * 6.48;
    for (let i = 0; i <= bays; i++) {
      const dz = (i * span) / bays - half;
      box(s, graphite, dx, h / 2, dz, 0.31, h + 0.3, 0.29);
      box(s, alloy, dx + side * 0.17, h / 2, dz, 0.07, h + 0.3, 0.39);
      if (i < bays)
        strut(
          s,
          beam,
          0.094,
          [dx, i % 2 ? h - 0.11 : 0.6, dz],
          [dx, i % 2 ? 0.6 : h - 0.11, dz + span / bays],
        );
      box(s, plinth, dx, 0.3, dz, 1.09, 1.32, 0.98);
    }
    box(s, graphite, dx, h, 0, 0.52, 0.42, span + 0.45);
    box(s, beam, dx, h * 0.58, 0, 0.43, 0.18, span + 0.18);
    box(s, graphite, side * 5.43, h - 0.58, 0, 2.05, 2.37, span).rotation.z =
      side * 0.68;
  }
  // Dust locks recessed behind unequally spaced outer frames.
  const stop = half + 0.18;
  box(s, graphite, -0.72, h * 0.41, stop, 8.36, h * 0.82, 0.5);
  for (let i = 0; i < 2; i++) {
    const x = -2.53 + i * 3.63;
    box(s, beam, x, h * 0.394, stop + 0.28, 3.54, h * 0.702, 0.071);
    for (let y = 1; y < h * 0.73; y += 0.54)
      box(s, dark, x, y, stop + 0.35, 3.52, 0.051, 0.063);
    for (let k = 0; k < 3; k++)
      box(
        s,
        alloy,
        x - 1.13 + 1.13 * k,
        h * 0.41,
        stop + 0.35,
        0.069,
        h * 0.66,
        0.08,
      );
  }
  for (const x of [-4.67, 3.23]) {
    box(s, alloy, x, h * 0.42, stop + 0.39, 0.31, h * 0.83, 0.37);
    for (let y = 1; y < h * 0.8; y += 1.2)
      box(s, graphite, x, y, stop + 0.58, 0.45, 0.38, 0.24);
  }
  box(s, jacket, -0.72, h * 0.85, stop + 0.42, 8.68, 0.56, 1.2);
  box(s, j === 0 ? mark : beam, -0.72, h * 0.85, stop + 1.04, 2.16, 0.52, 0.04);
  box(s, graphite, 4.69, 2.1, stop + 0.12, 1.47, 2.64, 0.38);
  box(s, skin, 4.69, 2.11, stop + 0.32, 1.19, 2.36, 0.083);
  box(s, beam, 4.69, 3.6, stop + 0.7, 2.07, 0.16, 1.88);
  for (let k = 0; k < 4; k++)
    box(
      s,
      plinth,
      4.69,
      0.73 - k * 0.2,
      stop + 0.51 + k * 0.32,
      1.94,
      0.21,
      0.41,
    );
  box(s, graphite, 0, h + 0.18, 0, 10.76, 0.38, span - 0.25);
  for (let i = 0; i < bays; i++) {
    const dz = -half + ((i + 0.5) * span) / bays;
    for (let side of [-1, 1]) {
      const dx = side * 3.01;
      box(s, skin, dx, h + 0.48, dz, 3.86, 0.24, span / bays - 0.21);
      for (let k = 0; k < 4; k++)
        box(
          s,
          beam,
          dx - 1.59 + k * 1.06,
          h + 0.62,
          dz,
          0.06,
          0.08,
          span / bays - 0.2,
        );
    }
  }
  for (let i = -1; i <= 1; i++)
    strut(
      s,
      i === 1 ? bronze : alloy,
      0.19,
      [i * 0.57, h + 0.61, -half],
      [i * 0.57, h + 0.61, half],
    );
  box(s, jacket, 1.32, h + 1.51, -half + 5, 5.2, 2.01, 6.88);
  for (let k = 0; k < 4; k++)
    box(s, graphite, 1.32, h + 2.59, -half + 2.6 + k * 1.57, 4.72, 0.25, 0.55);
}
function gantry(p, truss) {
  const rig = group(p, -31, 0, -62);
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      foot(rig, s * 1.6, f * 1.6, 1.96);
      box(rig, beam, s * 1.6, 8.94, f * 1.6, 0.27, 17.3, 0.27);
      strut(
        rig,
        beam,
        0.2,
        [s * 1.6, 5.7, f * 1.6],
        [s * 3.29, 0.31, f * 3.29],
      );
      foot(rig, s * 3.29, f * 3.29, 1.24);
    }
  for (let j = 0; j < 5; j++) {
    const h = 0.6 + j * 3.2;
    for (let side of [-1, 1]) {
      for (let f of [-1, 1])
        strut(
          rig,
          beam,
          0.084,
          [f * 1.6, h, side * 1.6],
          [-f * 1.6, h + 3.2, side * 1.6],
        );
      strut(
        rig,
        alloy,
        0.094,
        [side * 1.6, h, -1.6],
        [side * 1.6, h + 3.2, 1.6],
      );
      box(rig, graphite, 0, h, side * 1.6, 3.6, 0.18, 0.19);
    }
  }
  tube(rig, graphite, 0, 16.75, 0, 2.81, 0.83);
  tube(rig, bronze, 0, 17.27, 0, 2.35, 0.32);
  const jib = group(rig, 0, 17.58, 0);
  jib.rotation.y = -0.27;
  truss(jib, -47, 0, 0, 58, 2.26, 2.65);
  for (let i = 0; i < 5; i++)
    box(jib, plinth, 7.94 + i * 0.68, 1.2, 0, 0.64, 3.69, 3.01);
  box(jib, skin, 4.5, 1.47, 0, 5.12, 2.8, 3.3);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1])
      strut(jib, beam, 0.134, [f * 2.11, 2.13, s * 1.29], [0, 9.1, s * 0.64]);
    for (const x of [-43, -25, 9])
      strut(jib, dark, 0.051, [0, 9.1, s * 0.64], [x, 2.26, s * 1.28]);
    strut(jib, dark, 0.044, [-39, 0.02, s * 0.85], [-39, -23.5, s * 0.85]);
  }
  box(jib, graphite, -39, 0, 0, 2.84, 0.73, 3.02);
  box(jib, bronze, -39, -23.51, 0, 2.46, 0.86, 2.24);
  for (const s of [-1, 1])
    box(jib, beam, -39 + s * 0.7, -24.52, 0, 1.14, 1.69, 2.26).rotation.z =
      -s * 0.54;
}
export function refinery(scene, truss) {
  const p = group(scene);
  hall(p, 21, -28, 7.4, 34, 0);
  hall(p, 37, -42, 11, 42, 1);
  hall(p, 53, -38, 6.75, 23, 2);
  vessel(p, 2.83, 9.72, 31, -4, -0.83);
  vessel(p, 2.06, 6.91, 39, -6, 0.22);
  vessel(p, 2.66, 12.48, -25, -48, 0.53);
  vessel(p, 2.1, 7.52, -20, -33, 0.13);
  vessel(p, 2.68, 9.63, -27, -36, -0.76);
  vessel(p, 1.41, 6.8, -20, -43, 1.12);
  rack(p, -30, -39.6, 11, 4.02);
  rack(p, -23, -39, 7.2, 3.69, Math.PI / 2);
  rack(p, 18, -5, 21, 2.71);
  rack(p, 18, -5, 7.32, 2.71, Math.PI / 2);
  rack(p, 36, -6, 16, 4.1, Math.PI / 2);
  rack(p, 19, -55, 14, 4.1);
  rack(p, 19, -43, 37, 4.1, Math.PI / 2);
  gantry(p, truss);
  for (let i = 0; i < 7; i++) {
    const z = -60 - i * 4.22;
    box(p, plinth, 12, 0.07, z, 11.9, 0.85, 4.2);
    box(p, i % 3 ? jacket : beam, 12, 2.21, z, 10.8, 3.54, 3.84);
    for (const x of [7.1, 10, 14, 17.1])
      box(p, graphite, x, 2.23, z, 0.17, 3.71, 4.03);
    box(p, graphite, 6.47, 1.89, z, 0.45, 2.12, 1.72);
  }
  beforeMerge(scene, p, "Factory");
  weld(p);
  batch(scene, new T.BoxGeometry(7, 0.13, 4), cell, 420, (o, i) => {
    o.position.set(7 + (i % 21) * 7.5, 1.48, -98 - Math.floor(i / 21) * 6);
    o.rotation.x = 0.4;
  }).userData.solid = "Solar array";
  batch(scene, new T.BoxGeometry(0.32, 1.78, 0.32), alloy, 420, (o, i) =>
    o.position.set(7 + (i % 21) * 7.5, 0.61, -98 - Math.floor(i / 21) * 6),
  ).userData.solid = "Array support";
}
