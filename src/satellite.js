import {
  T,
  V,
  box,
  tube,
  mesh,
  mat,
  pattern,
  alloy,
  dark,
  radiator,
} from "./kit";
import { weld, line, strut, foil, skin } from "./fabrication";
import { contact } from "./orbitContacts";

// Separate seeded stream so assembly changes do not change the Moon's rocks.
let seed = 7051;
const random = () =>
  ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const copper = mat(0xa36e3b, 0.76, 0.34);
const graphite = mat(0x161b23, 0.54, 0.38);
const nickel = mat(0xa5a5a2, 0.76, 0.31);
const kapton = foil.clone();
kapton.color.set(0xb27834);
kapton.roughness = 0.54;
kapton.bumpScale = 0.009;

// Each four-metre bay carries 24 x 42 clipped-corner photovoltaic cells.
// The contact fingers and bus strips filter together in the distant mip levels.
export const solarBlanket = mat(0xffffff, 0.35, 0.31);
solarBlanket.envMapIntensity = 0.28;
solarBlanket.map = pattern(1152, 2016, (c) => {
  c.fillStyle = "#575b62";
  c.fillRect(0, 0, 1152, 2016);
  for (let y = 0; y < 2016; y += 48) {
    for (let x = 0; x < 1152; x += 48) {
      const hue = 218 + Math.floor(random() * 10);
      c.fillStyle = "hsl(" + hue + ", 48%, " + (10 + random() * 5) + "%)";
      c.beginPath();
      for (const [u, v] of [
        [4, 1],
        [44, 1],
        [47, 4],
        [47, 44],
        [44, 47],
        [4, 47],
        [1, 44],
        [1, 4],
      ]) {
        c.lineTo(x + u, y + v);
      }
      c.closePath();
      c.fill();
      c.fillStyle = "rgba(141,160,186,.19)";
      for (let k = 4; k < 46; k += 3) c.fillRect(x + 3, y + k, 42, 0.65);
      c.fillStyle = "#6b777f";
      for (const u of [12, 36]) c.fillRect(x + u, y, 0.95, 48);
    }
  }
  for (let y = 0; y <= 2016; y += 336) {
    c.fillStyle = "#13161d";
    c.fillRect(0, y - 5, 1152, 10);
    c.fillStyle = "#88714e";
    c.fillRect(0, y - 1, 1152, 2);
  }
  for (let x = 0; x <= 1152; x += 288) {
    c.fillStyle = "#0b0e15";
    c.fillRect(x - 4, 0, 8, 2016);
    c.fillStyle = "#8b8d89";
    c.fillRect(x - 1, 0, 2, 2016);
  }
});

function wingBay() {
  const p = new T.Group();
  box(p, solarBlanket, 0, 0, 0, 3.9, 6.69, 0.019);
  for (const side of [-1, 1]) {
    box(p, nickel, side * 1.96, 0, 0, 0.029, 6.8, 0.058);
    box(p, graphite, 0, side * 3.377, 0, 3.952, 0.073, 0.077);
    box(p, copper, 0, side * 3.35, 0.041, 3.9, 0.017, 0.009);
    for (const y of [-3.22, 0, 3.22]) {
      box(p, graphite, side * 1.906, y, 0, 0.162, 0.157, 0.075);
      tube(p, nickel, side * 1.986, y, 0, 0.047, 0.202, 0.047, 8);
      tube(p, copper, side * 1.986, y, 0, 0.052, 0.057, 0.052, 8);
    }
  }
  return weld(p);
}

function heatExchanger() {
  const p = new T.Group();
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.876;
    box(p, radiator, x, 0, 0, 0.859, 3.115, 0.046);
    for (const k of [-1, 1]) {
      tube(p, alloy, x + k * 0.27, 0, 0.022, 0.018, 3.125, 0.018, 6);
    }
    box(p, nickel, x, 0, -0.039, 0.068, 3.12, 0.036);
  }
  for (const s of [-1, 1]) {
    tube(p, nickel, s * 1.795, 0, 0, 0.047, 3.16, 0.047, 8);
    box(p, graphite, 0, s * 1.582, 0, 3.66, 0.068, 0.116);
    strut(
      p,
      nickel,
      0.031,
      [-1.79, s * 1.506, 0.047],
      [1.79, s * 1.506, 0.047],
    );
    for (const x of [-1.55, -0.4, 0.4, 1.55]) {
      box(p, nickel, x, s * 1.59, 0.014, 0.157, 0.112, 0.116);
    }
  }
  return weld(p);
}

// Tight seams pin each insulation blanket to its tray. Small non-coplanar
// folds catch different patches of the Earth reflection as the vehicle turns.
function blanket(p, x, y, z, w, h, finish) {
  box(p, finish, x, y, z - 0.12, w, h, 0.23);
  const g = new T.PlaneGeometry(w, h, 18, 22);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / w,
      v = pos.getY(i) / h;
    const pin = Math.min(1, (0.5 - Math.abs(u)) * 8, (0.5 - Math.abs(v)) * 8);
    const ridge = Math.sin(u * 16 + v * 9 + Math.sin(v * 7));
    pos.setZ(i, pin * (0.044 + 0.02 * ridge + 0.032 * random()));
  }
  g.computeVertexNormals();
  mesh(p, g, finish, x, y, z);
  for (const s of [-1, 1])
    box(p, nickel, x + (s * w) / 2, y, z, 0.031, h, 0.048);
}

function computer() {
  const p = new T.Group();
  box(p, graphite, 0, 0, 0, 3.95, 4.39, 1.42);
  for (const side of [-1, 1]) {
    for (const z of [-0.81, 0.81]) {
      box(p, nickel, side * 1.995, 0, z, 0.112, 4.61, 0.11);
      box(p, nickel, 0, side * 2.21, z, 3.97, 0.09, 0.114);
    }
    for (let j = 0; j < 6; j++) {
      const y = -1.92 + j * 0.755;
      strut(
        p,
        nickel,
        0.042,
        [side * 2.02, y - 0.32, -0.79],
        [side * 2.02, y + 0.32, 0.79],
      );
      box(p, skin, side * 1.913, y, 0.902, 0.216, 0.53, 0.138);
    }
    for (const s of [-1, 1]) {
      box(p, graphite, side * 2.12, s * 1.71, 0, 0.34, 0.58, 0.64);
      tube(p, alloy, side * 2.232, s * 1.71, 0, 0.125, 0.69, 0.125, 12);
      line(
        p,
        nickel,
        0.038,
        [side * 1.57, s * 1.8, 0.96],
        [side * 1.57, s * 2.38, 0.87],
        [side * 1.44, s * 2.46, 0.28],
        [side * 1.29, s * 2.35, 0.0],
      );
    }
  }
  blanket(p, -1.07, 0.59, 1.08, 1.33, 2.87, kapton);
  blanket(p, 0.695, -1.54, 1.04, 2.03, 0.96, kapton);
  const back = new T.Group();
  p.add(back);
  back.rotation.y = Math.PI;
  blanket(back, -0.2, 0, 0.97, 3.31, 3.95, kapton);
  for (let i = 0; i < 5; i++) {
    const y = i * 0.578 - 0.68;
    box(p, skin, 0.705, y, 0.907, 1.97, 0.491, 0.437);
    for (let k = 0; k < 4; k++)
      box(p, graphite, 0.96, y + 0.069 * k - 0.105, 1.134, 1.12, 0.041, 0.028);
    for (const x of [-0.065, 0.148]) {
      tube(p, nickel, x, y, 1.172, 0.076, 0.111, 0.076, 8).rotation.x =
        Math.PI / 2;
      line(
        p,
        x < 0 ? copper : graphite,
        0.032,
        [x, y, 1.21],
        [x - 0.077, y - 0.21, 1.36],
        [-0.34, y - 0.31, 1.28],
        [-0.38, y - 0.38, 0.93],
      );
    }
  }
  for (let i = 0; i < 3; i++)
    line(
      p,
      i === 1 ? copper : graphite,
      0.043,
      [-1.98, 1.89, 0.89],
      [-1.65 + i * 0.13, 1.77, 1.26],
      [-1.33 + i * 0.115, 0.79, 1.25],
      [-1.73 + i * 0.119, -1.13, 1.27],
      [-1.15, -1.49, 1.115],
    );
  box(p, skin, -1.066, -1.56, 0.974, 1.216, 0.934, 0.52);
  for (const [m, r, z] of [
    [graphite, 0.34, 1.288],
    [nickel, 0.29, 1.375],
    [graphite, 0.25, 1.444],
  ]) {
    tube(p, m, -1.066, -1.56, z, r, 0.106, r, 16).rotation.x = Math.PI / 2;
  }
  return weld(p);
}

// Every vehicle shares the same rigid meshes. Only its articulation matrices
// change. One instanced draw per material covers both sides of every hinge.
let models;
function repeat(parent, template, n) {
  return template.children.map(({ geometry, material }) => {
    const instance = new T.InstancedMesh(geometry, material, n);
    instance.castShadow = instance.receiveShadow = true;
    instance.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(instance);
    return instance;
  });
}
export function satellite(parent, colliders = []) {
  parent.userData.recoil = [68, 24, 2.5];
  models ??= { core: computer(), panel: wingBay(), fin: heatExchanger() };
  parent.add(models.core.clone());
  const wings = repeat(parent, models.panel, 16);
  const fins = repeat(parent, models.fin, 6);
  contact(
    colliders,
    parent,
    "Satellite bus",
    V(0, 0, 0.13),
    V(2.1, 2.32, 1.16),
  );
  // Each panel has a rigid frame that receives the same matrix as the
  // rendered instance, so even partially folded arrays move with their hinges.
  const frames = Array.from({ length: 22 }, (_, i) => {
    const frame = new T.Object3D();
    if (i < 16) frame.userData.bay = i;
    frame.matrixAutoUpdate = false;
    parent.add(frame);
    if (i < 16) contact(colliders, frame, "Solar wing", V(), V(2, 3.41, 0.056));
    else contact(colliders, frame, "Radiator", V(), V(1.845, 1.645, 0.068));
    return frame;
  });
  const orientation = new T.Matrix4(),
    skew = new T.Matrix4();
  const anchor = V(),
    half = V(),
    center = V();
  function attach(parts, index) {
    orientation.setPosition(center.copy(anchor).add(half));
    parts.forEach((m) => m.setMatrixAt(index, orientation));
    const frame = frames[(parts === wings ? 0 : 16) + index];
    frame.matrix.copy(orientation);
    frame.matrixWorldNeedsUpdate = true;
    anchor.addScaledVector(half, 2);
  }
  let previous;
  return (f) => {
    if (previous === f) return;
    previous = f;
    const lift = T.MathUtils.smootherstep(f, 0.23, 0.96);
    for (const s of [-1, 1]) {
      anchor.set(s * 2.24, 0, 0);
      for (let i = 0; i < 8; i++) {
        // Adjacent panels fold in opposite directions in matched pairs.
        const start = Math.floor(i / 2) * 0.081;
        const open = T.MathUtils.smoothstep(f, start, start + 0.757);
        orientation.makeRotationY(s * (i % 2 ? 1 : -1) * 1.536 * (1 - open));
        half.set(2 * s, 0, 0).applyMatrix4(orientation);
        attach(wings, (s > 0 ? 8 : 0) + i);
      }
      anchor.set(0, s * 2.37, 0);
      skew.makeRotationY(lift * 0.475);
      for (let i = 0; i < 3; i++) {
        orientation
          .makeRotationX(s * (i % 2 ? -1 : 1) * 1.51 * (1 - lift))
          .premultiply(skew);
        half.set(0, s * 1.645, 0).applyMatrix4(orientation);
        attach(fins, (s > 0 ? 3 : 0) + i);
      }
    }
    for (const m of [...wings, ...fins]) {
      m.instanceMatrix.needsUpdate = true;
      m.boundingBox = null;
      m.computeBoundingSphere();
    }
  };
}
