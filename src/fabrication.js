import {
  T,
  V,
  pattern,
  mat,
  box,
  group,
  tube,
  mesh,
  alloy,
  dark,
  ivory,
  gold,
  basic,
  rand,
} from "./kit";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Collapse rigid subassemblies into one draw per surface finish.
export function weld(root) {
  const sets = new Map();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!sets.has(m.material)) sets.set(m.material, []);
    sets.get(m.material).push(g);
  });
  root.clear();
  for (const [m, parts] of sets) mesh(root, mergeGeometries(parts), m);
  return root;
}
export function casing(p, m, x, y, z, w, h, d, r = 0.025) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
}
export function line(p, m, r, ...points) {
  const path = new T.CatmullRomCurve3(points.map((a) => V(...a)));
  return mesh(p, new T.TubeGeometry(path, points.length * 3, r, 6), m);
}
export function strut(p, m, r, a, b) {
  const A = V(...a),
    B = V(...b),
    o = tube(
      p,
      m,
      ...A.clone().lerp(B, 0.5).toArray(),
      r,
      A.distanceTo(B),
      r,
      7,
    );
  o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize());
  return o;
}
export const foil = mat(0xc18739, 0.8, 0.39);
const wrinkles = pattern(512, 512, (c) => {
  c.fillStyle = "#888";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3400; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      l = rand() ** 3 * 78 + 2;
    c.fillStyle = "rgba(255,255,255," + rand() * 0.48 + ")";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + l * 0.4, y + l * 0.7);
    c.lineTo(x + rand() * l, y - l * 0.5);
    c.fill();
    c.strokeStyle = "#15151555";
    c.stroke();
  }
});
wrinkles.colorSpace = T.NoColorSpace;
foil.bumpMap = wrinkles;
foil.bumpScale = 0.022;
foil.roughnessMap = wrinkles;
export const skin = mat(0xc3c6c4, 0.46, 0.52);
skin.map = pattern(1024, 512, (c) => {
  c.fillStyle = "#dad9d4";
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 25000; i++) {
    c.fillStyle = rand() > 0.5 ? "#ffffff21" : "#1e1b190e";
    c.fillRect(rand() * 1024, rand() * 512, rand() * 3, rand() * 3);
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 128;
    c.fillStyle = "#757675";
    c.fillRect(x, 0, 3, 512);
    for (let y = 8; y < 512; y += 32) {
      c.fillStyle = "#373737";
      c.fillRect(x + 8, y, 4, 4);
      c.fillRect(x + 120, y, 4, 4);
    }
    if (i % 3 === 0) {
      c.fillStyle = "#202325";
      c.fillRect(x + 26, 52, 62, 9);
      c.fillRect(x + 26, 66, 38, 4);
    }
  }
  c.fillStyle = "#73767a";
  c.fillRect(0, 396, 1024, 4);
});
export const amber = mat(0xc47426, 0.36, 0.48);
const stencil = mat(0xffffff, 0.15, 0.56);
stencil.map = pattern(768, 256, (c) => {
  c.fillStyle = "#1a1c1f";
  c.fillRect(0, 0, 768, 256);
  c.fillStyle = "#e3dfd2";
  c.font = "bold 162px monospace";
  c.fillText("SV  07", 32, 182);
  c.fillStyle = "#d09034";
  c.fillRect(635, 0, 45, 256);
  c.fillRect(700, 0, 10, 256);
});
export function inspectionCraft(p) {
  const body = group(p);
  const axial = (m, x, y, z, r, h, b = r, n = 32) => {
    const a = tube(body, m, x, y, z, r, h, b, n);
    a.rotation.x = Math.PI / 2;
    return a;
  };
  axial(dark, 0, 0, 0, 0.515, 1.18, 0.515, 8).rotation.order = "XYZ";
  axial(foil, 0, 0, -0.05, 0.52, 0.92, 0.52, 8);
  for (const z of [-0.58, 0.56, 0.63])
    axial(alloy, 0, 0, z, 0.54, 0.045, 0.54, 8);
  for (let i = 0; i < 8; i++) {
    const theta = ((i + 0.5) * Math.PI) / 4;
    const frame = group(body);
    frame.rotation.z = theta;
    casing(
      frame,
      i === 1 || i === 5 ? foil : skin,
      0,
      0.486,
      0,
      0.37,
      0.06,
      1.02,
    );
    for (const z of [-0.45, 0.45])
      box(frame, dark, 0, 0.522, z, 0.29, 0.019, 0.05);
    for (const x of [-0.15, 0.15])
      box(frame, alloy, x, 0.52, 0.01, 0.014, 0.025, 1.13);
  }
  axial(dark, 0, 0, 0.67, 0.47, 0.08, 0.51, 8);
  axial(foil, 0, 0, 0.719, 0.395, 0.036, 0.395, 12);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    axial(
      alloy,
      Math.cos(a) * 0.424,
      Math.sin(a) * 0.424,
      0.727,
      0.019,
      0.054,
      0.019,
      6,
    );
  }
  for (const [z, r, l, m] of [
    [0.75, 0.29, 0.08, dark],
    [0.798, 0.256, 0.03, alloy],
    [0.82, 0.23, 0.022, dark],
    [0.835, 0.205, 0.021, alloy],
    [0.85, 0.187, 0.02, dark],
  ])
    axial(m, 0, 0, z, r, l);
  for (let i = -3; i <= 3; i++)
    box(
      body,
      alloy,
      0,
      i * 0.04,
      0.865,
      0.31 - Math.abs(i) * 0.03,
      0.008,
      0.012,
    );
  casing(body, skin, 0, 0.51, -0.06, 0.51, 0.14, 0.71);
  box(body, stencil, 0, 0.531, 0.305, 0.46, 0.145, 0.02);
  for (const s of [-1, 1]) {
    const x = s * 0.965;
    for (const y of [-0.15, 0.15])
      for (const z of [-0.32, 0.32]) {
        strut(
          body,
          alloy,
          0.023,
          [s * 0.41, y * 1.68, z],
          [x, y * 0.45, z * 0.6],
        );
        strut(body, dark, 0.018, [s * 0.45, -y, z], [x, y * 0.45, z * 0.6]);
      }
    line(
      body,
      s < 0 ? amber : dark,
      0.025,
      [s * 0.35, 0.2, 0.4],
      [s * 0.61, 0.08, 0.44],
      [s * 0.74, 0.03, 0.27],
      [x, 0, 0.29],
    );
    casing(body, skin, x, 0, 0, 0.31, 0.36, 1.12, 0.065);
    for (let i = -2; i <= 2; i++)
      casing(
        body,
        i === 0 ? amber : dark,
        x,
        0,
        i * 0.22,
        0.329,
        0.38,
        0.036,
        0.02,
      );
    for (const end of [-1, 1]) {
      axial(alloy, x, 0, end * 0.58, 0.144, 0.075);
      axial(
        dark,
        x,
        0,
        end * 0.683,
        end > 0 ? 0.118 : 0.064,
        0.15,
        end > 0 ? 0.064 : 0.118,
      );
      axial(alloy, x, 0, end * 0.764, 0.123, 0.015);
      axial(dark, x, 0, end * 0.775, 0.105, 0.01);
      tube(body, dark, x, 0.211, end * 0.3, 0.06, 0.065, 0.042);
    }
    for (let i = 0; i < 6; i++)
      box(body, alloy, x, 0.187, 0.01 + i * 0.031, 0.22, 0.016, 0.011);
    box(
      body,
      basic(s > 0 ? 0x95ebce : 0xff4922),
      x,
      0.17,
      0.548,
      0.098,
      0.026,
      0.018,
    );
    strut(body, alloy, 0.008, [s * 0.27, 0.36, -0.41], [s * 0.4, 0.86, -0.55]);
  }
  const dish = tube(body, ivory, -0.42, 0.56, -0.22, 0.205, 0.07, 0.059);
  dish.rotation.z = 0.61;
  strut(body, alloy, 0.017, [-0.24, 0.23, -0.2], [-0.43, 0.58, -0.22]);
  weld(body);
}
