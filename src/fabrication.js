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
  body.name = "SV-07 • inspection bus";
  // Vehicle coordinates are metres. +Z faces the chase camera. The two
  // unobstructed aft outlets coincide with the plume origins in drone.js.
  const pi = Math.PI;
  const axial = (root, m, x, y, z, r, length, n = 20) => {
    const part = tube(root, m, x, y, z, r, length, r, n);
    part.rotation.x = pi / 2;
    return part;
  };
  const plate = (root, m, x, y, z, width, height, depth) =>
    box(root, m, x, y, z, width, height, depth);

  // Surface grain and dimensional seams are distinct. Use a private seed
  // so changing one blanket doesn't also rearrange the lunar rocks.
  let seed = 90673;
  const jitter = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const titanium = mat(0xb4b6b3, 0.71, 0.34);
  const carbon = mat(0x282b2d, 0.62, 0.45);
  const voidBlack = mat(0x070809, 0.1, 0.9);
  const porcelain = mat(0xd7d2c4, 0.19, 0.56);
  const blanket = mat(0xbc8646, 0.73, 0.37);
  const aluminium = mat(0xb2aca3, 0.77, 0.4);
  const insulation = mat(0x292828, 0.33, 0.69);
  const tape = mat(0x875128, 0.51, 0.54);
  const glass = mat(0x122536, 0.46, 0.13);
  const grain = pattern(256, 256, (c) => {
    c.fillStyle = "#bbbab9";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18500; i++) {
      c.fillStyle = jitter() > 0.5 ? "#15192115" : "#fffbef27";
      c.fillRect(
        jitter() * 256,
        jitter() * 256,
        1 + jitter() ** 6 * 20,
        0.35 + jitter(),
      );
    }
  });
  grain.colorSpace = T.NoColorSpace;
  for (const m of [titanium, porcelain, carbon]) {
    m.roughnessMap = grain;
    m.bumpMap = grain;
    m.bumpScale = 0.00075;
  }
  for (const m of [blanket, aluminium, insulation]) {
    m.bumpMap = wrinkles;
    m.bumpScale = 0.006;
    m.roughnessMap = grain;
  }

  // Stitched multilayer insulation. Displace the actual surface between
  // restrained edges so highlights shear and shift as the drone rolls.
  function quilt(root, m, x, y, z, w, h, turn = 0, pitch = 0) {
    const g = new T.PlaneGeometry(w, h, 24, 16);
    const a = g.attributes.position;
    const phase = jitter() * 6;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) / w + 0.5,
        v = a.getY(i) / h + 0.5;
      const border = Math.sin(pi * u) * Math.sin(pi * v);
      const ridge = Math.abs(
        Math.sin(phase + u * 9 + v * 4 + Math.sin(v * 7 + phase)),
      );
      const crease = 1 - Math.abs(Math.sin(u * 11 - v * 14 + phase));
      a.setZ(
        i,
        Math.sqrt(Math.max(0, border)) *
          (0.011 + 0.012 * ridge + 0.006 * crease + 0.006 * jitter()),
      );
    }
    g.computeVertexNormals();
    mesh(root, g, m, x, y, z).rotation.set(pitch, turn, 0, "YXZ");
  }

  // Faceted load-bearing frames cropped at each corner. The endcaps and
  // side walls share a profile, avoiding any rounded plastic bevels.
  function shell(root, m, z0, z1, w, h, cut) {
    const x = w / 2,
      y = h / 2;
    const outline = new T.Shape();
    outline.moveTo(x - cut, y);
    for (const [a, b] of [
      [-x + cut, y],
      [-x, y - cut],
      [-x, -y + cut],
      [-x + cut, -y],
      [x - cut, -y],
      [x, -y + cut],
      [x, y - cut],
    ]) {
      outline.lineTo(a, b);
    }
    outline.closePath();
    mesh(
      root,
      new T.ExtrudeGeometry(outline, { depth: z1 - z0, bevelEnabled: false }),
      m,
      0,
      0,
      z0,
    );
  }
  shell(body, carbon, -0.65, 0.54, 1.02, 0.73, 0.134);
  for (const z of [-0.624, -0.26, 0.375, 0.52])
    shell(body, titanium, z, z + 0.023, 1.065, 0.773, 0.149);
  shell(body, voidBlack, 0.544, 0.574, 0.989, 0.702, 0.127);
  for (const s of [-1, 1]) {
    plate(
      body,
      porcelain,
      s * 0.267,
      0.39,
      -0.075,
      0.487,
      0.023,
      0.99,
    ).rotation.z = -s * 0.017;
    for (let j = 0; j < 3; j++) {
      const z = -0.427 + j * 0.344;
      quilt(
        body,
        j === 2 ? aluminium : blanket,
        s * 0.517,
        0,
        z,
        0.329,
        0.432,
        (s * pi) / 2,
      );
      plate(body, carbon, s * 0.519, 0, z + 0.169, 0.023, 0.45, 0.014);
      const diagonal = group(body, s * 0.445, 0.307, z);
      diagonal.rotation.z = (-s * pi) / 4;
      quilt(diagonal, insulation, 0, 0.013, 0, 0.197, 0.335, 0, -pi / 2);
    }
    for (const x of [0.06, 0.335]) {
      plate(body, titanium, s * x, 0.407, -0.08, 0.014, 0.012, 1.02);
      for (let j = 0; j < 5; j++)
        tube(
          body,
          carbon,
          s * x,
          0.419,
          j * 0.213 - 0.507,
          0.009,
          0.013,
          0.009,
          6,
        );
    }
    for (let j = -1; j <= 1; j++)
      axial(body, titanium, 0.476 * s, j * 0.178, 0.578, 0.012, 0.031, 6);
    strut(
      body,
      titanium,
      0.012,
      [s * 0.372, 0.253, 0.59],
      [s * 0.372, -0.243, 0.59],
    );
    plate(body, carbon, s * 0.346, 0.0, 0.593, 0.049, 0.451, 0.054);
  }
  // Aft service bulkhead, one louvered cooler and two exposed fuel bottles.
  const cooler = group(body, -0.135, 0.006, 0.603);
  plate(cooler, carbon, 0, 0, 0, 0.367, 0.415, 0.078);
  plate(cooler, voidBlack, 0, 0, 0.04, 0.332, 0.375, 0.012);
  for (let i = 0; i < 10; i++) {
    const fin = plate(
      cooler,
      i === 0 || i === 9 ? titanium : aluminium,
      0,
      i * 0.0365 - 0.164,
      0.06,
      0.323,
      0.012,
      0.055,
    );
    fin.rotation.x = 0.32;
  }
  for (const x of [-0.174, 0.174])
    plate(cooler, titanium, x, 0, 0.048, 0.014, 0.41, 0.054);
  for (const x of [0.129, 0.252]) {
    tube(body, aluminium, x, -0.03, 0.637, 0.055, 0.349, 0.055, 16);
    for (const s of [-1, 1]) {
      mesh(
        body,
        new T.SphereGeometry(0.055, 12, 8),
        aluminium,
        x,
        s * 0.174 - 0.03,
        0.637,
      );
      tube(body, carbon, x, s * 0.105 - 0.03, 0.637, 0.059, 0.029, 0.059, 16);
      tube(body, tape, x, s * 0.215 - 0.03, 0.637, 0.025, 0.05, 0.025, 10);
    }
  }
  for (const s of [-1, 1]) {
    const y = s * 0.264;
    line(
      body,
      titanium,
      0.012,
      [0.252, y - 0.06, 0.636],
      [0.248, y, 0.68],
      [0.06, y, 0.696],
      [-0.014, y, 0.638],
      [-0.25, y, 0.594],
    );
    line(
      body,
      carbon,
      0.016,
      [-0.372, y * 0.56, 0.605],
      [-0.355, y, 0.677],
      [-0.21, y + 0.009, 0.707],
      [-0.13, y, 0.65],
      [-0.12, y * 0.73, 0.597],
    );
  }
  plate(body, porcelain, 0.037, 0.326, 0.57, 0.469, 0.115, 0.045);
  plate(body, stencil, 0.035, 0.327, 0.597, 0.303, 0.099, 0.008);
  quilt(body, aluminium, 0.03, -0.304, 0.579, 0.498, 0.082);

  // Transverse flight electronics and harnesses along the spine.
  plate(body, carbon, -0.016, 0.444, -0.19, 0.526, 0.072, 0.501);
  quilt(body, blanket, -0.016, 0.489, -0.19, 0.516, 0.49, 0, -pi / 2);
  for (const z of [-0.322, -0.03])
    plate(body, tape, -0.016, 0.516, z, 0.54, 0.008, 0.024);
  for (const s of [-1, 1]) {
    const x = s * 0.965;
    const pod = group(body, x, 0, 0);
    shell(pod, carbon, -0.486, 0.486, 0.262, 0.276, 0.058);
    for (const z of [-0.478, -0.284, 0.258, 0.463])
      shell(pod, titanium, z, z + 0.014, 0.286, 0.293, 0.061);
    quilt(
      pod,
      s < 0 ? aluminium : insulation,
      0,
      0.144,
      0,
      0.172,
      0.501,
      0,
      -pi / 2,
    );
    quilt(pod, blanket, 0.134 * s, 0, -0.009, 0.507, 0.16, (s * pi) / 2);
    for (const y of [-1, 1]) {
      for (const z of [-0.38, 0.36]) {
        strut(
          body,
          titanium,
          0.017,
          [s * 0.506, y * 0.201, z],
          [x, y * 0.078, z * 0.69],
        );
        strut(
          body,
          carbon,
          0.016,
          [s * 0.487, -y * 0.193, z],
          [x, y * 0.084, z * 0.7],
        );
        plate(body, titanium, s * 0.566, y * 0.184, z, 0.118, 0.039, 0.051);
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = j * 0.041 - 0.046;
      line(
        body,
        j === 1 ? tape : carbon,
        0.015,
        [s * 0.445, y, 0.535],
        [s * 0.617, y - 0.042, 0.528],
        [s * 0.77, y - 0.061, 0.43],
        [s * 0.825, y - 0.05, 0.246],
        [x, y, 0.187],
      );
    }
    for (const z of [-0.238, -0.191]) {
      line(
        body,
        titanium,
        0.011,
        [s * 0.477, 0.197, z],
        [s * 0.633, 0.171, z],
        [s * 0.71, 0.021, z],
        [x, 0.019, z],
      );
    }
    // Actual open cones with recessed, light-absorbing throats.
    for (const end of [-1, 1]) {
      const head = group(pod, 0, 0, end * 0.482);
      if (end < 0) head.rotation.y = pi;
      axial(head, titanium, 0, 0, 0.031, 0.107, 0.052, 12);
      axial(head, carbon, 0, 0, 0.073, 0.078, 0.066);
      axial(head, voidBlack, 0, 0, 0.113, 0.049, 0.019);
      for (const [radius, z] of [
        [0.087, 0.058],
        [0.074, 0.095],
        [0.058, 0.126],
      ]) {
        axial(head, titanium, 0, 0, z, radius, 0.009);
      }
      const profile = [
        [0.044, 0.131],
        [0.047, 0.158],
        [0.088, 0.26],
        [0.097, 0.279],
        [0.097, 0.288],
        [0.093, 0.288],
        [0.083, 0.258],
        [0.041, 0.159],
        [0.037, 0.129],
      ];
      const cone = mesh(
        head,
        new T.LatheGeometry(
          profile.map(([r, z]) => new T.Vector2(r, z)),
          28,
        ),
        carbon,
      );
      cone.rotation.x = pi / 2;
      mesh(
        head,
        new T.TorusGeometry(0.095, 0.0036, 5, 28),
        titanium,
        0,
        0,
        0.286,
      );
      for (const sign of [-1, 1]) {
        tube(head, carbon, 0, 0.161 * sign, -0.134, 0.047, 0.054, 0.044, 12);
        tube(head, titanium, 0, 0.194 * sign, -0.134, 0.044, 0.011, 0.044, 12);
        tube(head, voidBlack, 0, 0.203 * sign, -0.134, 0.031, 0.009, 0.031, 12);
      }
    }
    const beacon = basic(s > 0 ? 0x70b2a6 : 0xc44429);
    axial(pod, beacon, s * 0.077, 0.094, 0.49, 0.018, 0.014, 12);
    plate(pod, porcelain, 0, 0.14, 0.373, 0.149, 0.012, 0.132);
    strut(
      body,
      titanium,
      0.006,
      [s * 0.409, -0.208, -0.405],
      [s * 0.724, -0.562, -0.576],
    );
  }

  // Off-axis communications reflector, tensioned tripod and feed horn.
  const dish = group(body, -0.591, 0.518, -0.337);
  dish.rotation.set(-0.407, -0.685, 0.162);
  const radial = Array.from(
    { length: 19 },
    (_, i) => new T.Vector2(i * 0.014, (i * 0.014) ** 2 * 0.934),
  );
  const reflector = mesh(dish, new T.LatheGeometry(radial, 40), porcelain);
  reflector.rotation.x = pi / 2;
  porcelain.side = T.DoubleSide;
  mesh(dish, new T.TorusGeometry(0.252, 0.005, 6, 40), titanium, 0, 0, 0.059);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * pi) / 3 + 0.31;
    strut(
      dish,
      carbon,
      0.004,
      [0.237 * Math.cos(a), 0.237 * Math.sin(a), 0.055],
      [0, 0, 0.217],
    );
  }
  axial(dish, carbon, 0, 0, 0.231, 0.027, 0.064);
  axial(dish, blanket, 0, 0, 0.204, 0.035, 0.012);
  for (const z of [-0.53, -0.068])
    strut(body, titanium, 0.019, [-0.371, 0.342, z], [-0.591, 0.518, -0.337]);
  // Tracking head above the opposite shoulder. A pair of black baffles
  // shares one elevating bracket, with the optics tucked behind the lips.
  const tracker = group(body, 0.361, 0.476, 0.132);
  tracker.rotation.x = -0.28;
  plate(tracker, carbon, 0, 0, 0, 0.258, 0.151, 0.272);
  quilt(tracker, aluminium, 0, 0.076, 0, 0.24, 0.254, 0, -pi / 2);
  for (const x of [-0.061, 0.061]) {
    axial(tracker, titanium, x, 0, 0.143, 0.055, 0.023, 12);
    axial(tracker, voidBlack, x, 0, 0.183, 0.051, 0.082);
    axial(tracker, glass, x, 0, 0.226, 0.038, 0.008);
    mesh(
      tracker,
      new T.TorusGeometry(0.047, 0.006, 6, 18),
      carbon,
      x,
      0,
      0.234,
    );
  }
  for (const x of [0.282, 0.431])
    strut(body, titanium, 0.011, [x, 0.36, 0.219], [x, 0.491, 0.136]);
  strut(body, titanium, 0.005, [0.209, 0.408, -0.536], [0.32, 0.865, -0.721]);
  strut(body, carbon, 0.01, [0.209, 0.408, -0.536], [0.24, 0.531, -0.587]);
  weld(body);
}
