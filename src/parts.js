import {
  T,
  V,
  box,
  group,
  mesh,
  mat,
  tube,
  alloy,
  ivory,
  dark,
  gold,
  basic,
} from "./kit.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const amber = basic(0xffb530);
amber.color.multiplyScalar(3);
const copper = mat(0xc37848, 0.68, 0.35);
const insulator = mat(0xdad5bc, 0.16, 0.64);

function axial(p, m, x, y, z, r, d, n = 32) {
  tube(p, m, x, y, z, r, d, r, n).rotation.x = Math.PI / 2;
}

function cable(p, m, r, ...points) {
  const path = new T.CatmullRomCurve3(points.map((a) => V(...a)));
  mesh(p, new T.TubeGeometry(path, 20, r, 6), m);
}

function wheel(p) {
  // Motor housing behind a slotted annular flywheel and tie spokes.
  axial(p, dark, 0, 0, -0.13, 0.86, 0.23, 48);
  axial(p, alloy, 0, 0, 0.02, 0.8, 0.08, 48);
  axial(p, dark, 0, 0, 0.08, 0.74, 0.06, 48);
  axial(p, alloy, 0, 0, 0.14, 0.25, 0.18);
  axial(p, gold, 0, 0, 0.24, 0.18, 0.035, 12);
  axial(p, dark, 0, 0, 0.26, 0.088, 0.035, 12);
  for (const [r, z, w, m] of [
    [0.89, 0, 0.075, alloy],
    [0.7, 0.132, 0.042, copper],
    [0.595, 0.122, 0.032, copper],
    [0.27, 0.126, 0.023, gold],
  ]) {
    mesh(p, new T.TorusGeometry(r, w, 8, 56), m, 0, 0, z);
  }
  for (let i = 0; i < 24; i++) {
    const pivot = group(p);
    pivot.rotation.z = (i * Math.PI) / 12;
    axial(pivot, dark, 0, 0.778, 0.063, 0.018, 0.025, 6);
    if (i % 3 === 0) {
      box(pivot, alloy, 0, 0.482, 0.172, 0.083, 0.52, 0.063);
      box(pivot, dark, 0, 0.481, 0.207, 0.035, 0.26, 0.015);
      axial(pivot, ivory, 0, 0.678, 0.215, 0.021, 0.022, 6);
    }
    if (i % 6 === 0) box(pivot, alloy, 0, 0.881, 0, 0.21, 0.243, 0.243);
  }
  box(p, dark, 0, -0.81, 0.186, 0.46, 0.195, 0.144);
  box(p, amber, 0, -0.81, 0.266, 0.19, 0.032, 0.016);
  for (const x of [0.18, 0.22, 0.26])
    cable(
      p,
      copper,
      0.013,
      [x, -0.79, 0.16],
      [x + 0.28, -0.75, 0.16],
      [x + 0.43, -0.56, 0.09],
      [x + 0.46, -0.4, -0.12],
    );
}

function shield(p) {
  // Folded multilayer blankets lie between two hinge beams.
  for (let i = 0; i < 8; i++) {
    const panel = group(p, (i - 3.5) * 0.342, 0, 0.04);
    panel.rotation.y = (i % 2 ? 1 : -1) * 0.73;
    box(panel, i % 2 ? alloy : ivory, 0, 0, 0, 0.455, 1.92, 0.052);
    box(panel, gold, 0, 0, 0.041, 0.389, 1.81, 0.033);
    for (const s of [-1, 1]) {
      box(panel, alloy, s * 0.189, 0, 0.067, 0.021, 1.88, 0.031);
      for (let k = 0; k < 5; k++) {
        const seam = box(
          panel,
          copper,
          0,
          s * (0.12 + 0.158 * k),
          0.061,
          0.365,
          0.007,
          0.009,
        );
        seam.rotation.z = (i % 2 ? 1 : -1) * s * 0.24;
      }
    }
  }
  for (const s of [-1, 1]) {
    box(p, dark, 0, s * 0.964, 0, 2.97, 0.136, 0.44);
    box(p, alloy, 0, s * 0.964, 0.222, 2.97, 0.068, 0.041);
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.342;
      box(p, alloy, x, s * 0.939, 0.24, 0.1, 0.195, 0.074);
      axial(p, dark, x, s * 0.943, 0.283, 0.028, 0.024, 6);
    }
    box(p, dark, s * 0.909, 0, 0.232, 0.114, 1.84, 0.052);
    box(p, ivory, s * 0.909, 0, 0.26, 0.084, 1.84, 0.018);
    box(p, alloy, s * 0.909, 0.04, 0.29, 0.19, 0.28, 0.08);
    box(p, dark, s * 0.909, 0.04, 0.338, 0.126, 0.17, 0.021);
    box(p, amber, s * 0.909, 0.04, 0.352, 0.096, 0.035, 0.018);
  }
}

function inverter(p) {
  // Two fin banks share a central insulated bus. Earthshine is negligible
  // at this site, so allow a small inspection light on the metallic faces.
  const fins = copper.clone();
  fins.emissive.set(0x693114);
  box(p, dark, 0, 0, -0.45, 7.64, 4.21, 1.31);
  for (const s of [-1, 1]) {
    box(p, alloy, 0, s * 2.14, -0.14, 8, 0.27, 2.27);
    box(p, insulator, s * 3.78, 0, -0.14, 0.26, 4.07, 2.22);
    box(p, fins, s * 2.09, 0, 0.23, 2.94, 3.64, 0.11);
    for (let i = 0; i < 21; i++) {
      const fin = box(
        p,
        fins,
        s * 2.09,
        (i - 10) * 0.17,
        0.61,
        2.84,
        0.059,
        0.761,
      );
      fin.rotation.x = 0.095;
    }
    for (const x of [0.741, 3.44]) {
      box(p, alloy, s * x, 0, 1.053, 0.158, 4.06, 0.31);
      for (let i = -3; i <= 3; i++)
        axial(p, dark, s * x, i * 0.56, 1.217, 0.052, 0.061, 6);
    }
    for (let i = 0; i < 3; i++) {
      const y = 1.44 - i * 0.29;
      axial(p, insulator, s * 0.28, y, 1.19, 0.127, 0.29, 8);
      cable(
        p,
        i === 1 ? fins : dark,
        0.068,
        [s * 0.28, y, 1.28],
        [s * 0.43, y, 1.59],
        [s * 1.26, y - 0.05, 1.57],
        [s * 2.77, y - 0.75, 1.41],
        [s * 3.76, y - 1.41, 1.27],
        [s * 3.79, y - 1.5, 0.91],
      );
    }
  }
  box(p, alloy, 0, 0, 0.67, 1.15, 3.91, 0.82);
  box(p, dark, 0, -0.49, 1.1, 0.87, 1.94, 0.24);
  for (let i = 0; i < 6; i++)
    box(p, insulator, 0, -1.24 + i * 0.21, 1.25, 0.62, 0.074, 0.13);
  box(p, amber, 0, 0.22, 1.24, 0.61, 0.14, 0.07);
}

export function part(scene, index, position) {
  const root = group(scene);
  const detail = new T.Group();
  [wheel, shield, inverter][index](detail);
  detail.updateMatrixWorld();
  const byFinish = new Map();
  detail.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.toNonIndexed().applyMatrix4(o.matrixWorld);
    if (!byFinish.has(o.material)) byFinish.set(o.material, []);
    byFinish.get(o.material).push(g);
  });
  for (const [material, pieces] of byFinish)
    mesh(root, mergeGeometries(pieces), material);
  root.position.copy(position);
  root.visible = false;
  root.userData.recoil = [
    [1.86, 1.86, 0.54],
    [3, 2.1, 0.62],
    [8, 4.6, 2.8],
  ][index];
  root.name = ["Guidance wheel", "Heat shield", "Inverter"][index];
  (scene.userData.colliders ??= []).push({
    object: root,
    label: root.name,
    center: V(0, 0, [0, 0.04, 0.16][index]),
    half: [V(0.93, 0.93, 0.27), V(1.5, 1.04, 0.31), V(4, 2.28, 1.39)][index],
  });
  return root;
}
