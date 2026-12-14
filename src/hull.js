import { T, mat, mesh, box, tube, group, pattern, basic } from "./kit";
import { weld, line, foil, strut } from "./fabrication";

// All dimensions are local metres. Leave the shared scene's random stream alone.
let seed = 309;
const sample = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pi = Math.PI;
const R = 4.5,
  pitch = 1.82,
  circumference = R * pi * 2;
const graphite = mat(0x24272a, 0.45, 0.65);
const rim = mat(0x929397, 0.78, 0.34);
const channel = mat(0x353b40, 0.62, 0.5);
const ceramic = mat(0xd3d2c8, 0.16, 0.57);
const umber = mat(0x94572f, 0.73, 0.46);
const black = mat(0x07080a, 0.12, 0.92);
const tiles = mat(0xffffff, 0.14, 0.76);
tiles.map = pattern(1024, 1024, (c) => {
  c.fillStyle = "#090a0c";
  c.fillRect(0, 0, 1024, 1024);
  for (let j = -1; j <= 36; j++)
    for (let i = -1; i <= 32; i++) {
      const x = (i + 0.5 * (j & 1)) * 32,
        y = (j * 1024) / 36;
      const v = 13 + 8 * sample() + 1.8 * Math.sin(i * 0.71 + j * 0.3);
      c.fillStyle = "hsl(211,6%," + v + "%)";
      c.beginPath();
      for (let k = 0; k < 6; k++)
        c.lineTo(
          x + 17.45 * Math.sin((pi * k) / 3),
          y + 18.2 * Math.cos((pi * k) / 3),
        );
      c.closePath();
      c.fill();
      c.strokeStyle = "#b5b4ac2e";
      c.lineWidth = 0.75;
      c.stroke();
    }
});
tiles.bumpMap = tiles.map;
tiles.bumpScale = 0.006;

export function stainless() {
  const steel = mat(0xf3f2ee, 0.83, 0.32);
  const W = 2048,
    H = 2048;
  const image = pattern(W, H, (c) => {
    c.fillStyle = "#c3c5c3";
    c.fillRect(0, 0, W, H);
    for (let ring = 0; ring < 14; ring++) {
      const h = H / 14,
        y = ring * h;
      c.fillStyle =
        "hsl(" + (30 + sample() * 18) + ",3%," + (73 + sample() * 11) + "%)";
      c.fillRect(0, y, W, h);
      // Slight brushed grain and irregular weld heat staining.
      for (let j = 0; j < 240; j++) {
        c.fillStyle = sample() > 0.55 ? "#140d070b" : "#f7faef11";
        c.fillRect(
          sample() * W - 280,
          y + sample() * h,
          80 + sample() * 800,
          1,
        );
      }
      const seam = c.createLinearGradient(0, y, 0, y + 11);
      ["#32291fbb", "#f4e9dacc", "#4f4035af", "#9666523a", "#a1877400"].forEach(
        (color, i) => seam.addColorStop([0, 0.12, 0.23, 0.55, 1][i], color),
      );
      c.fillStyle = seam;
      c.fillRect(0, y, W, 11);
      const x = sample() * W;
      c.fillStyle = "#3d352977";
      c.fillRect(x, y, 1.65, h);
      c.fillStyle = "#ffffff80";
      c.fillRect(x + 1.7, y, 0.96, h);
      for (let j = 0; j < W; j += 7) {
        c.fillStyle = sample() > 0.49 ? "#1a1e214d" : "#ffffff5a";
        c.fillRect(j, y + sample() * 2, 3, 1.65);
      }
    }
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = sample() > 0.5 ? "#ffffff10" : "#1a1a1809";
      c.fillRect(
        sample() * W,
        sample() * H,
        0.45 + sample() * 2,
        sample() ** 4 * 66,
      );
    }
  });
  steel.map = image;
  steel.bumpMap = image;
  steel.bumpScale = 0.005;
  steel.roughnessMap = image;
  steel.roughness = 0.46;
  return steel;
}

// A tangent ogive fairing seated on cylindrical barrel courses.
function radius(y) {
  const z = Math.max(0, (y - 13.08) / 13.16);
  return R * Math.pow(Math.max(0, 1 - z * z), 0.69);
}
function buildCourse(parent, material, y0, y1, a0, a1, offset = 0) {
  const nx = Math.max(12, Math.ceil((a1 - a0) * 29));
  const ny = Math.max(2, Math.ceil((y1 - y0) / 0.165));
  const vertices = [],
    uv = [],
    indices = [];
  const tiled = material === tiles;
  for (let j = 0; j <= ny; j++) {
    const f = j / ny;
    const y = y0 + (y1 - y0) * (y1 > 25 ? Math.sin(f * pi * 0.5) : f);
    const base = radius(y);
    for (let i = 0; i <= nx; i++) {
      const t = i / nx,
        a = a0 + (a1 - a0) * t;
      const course = (y + 22) / pitch;
      const weldOffset = Math.abs(course - Math.round(course));
      // Oil-canning of sheet between bulkheads breaks up mirror-straight reflections.
      const ripple =
        0.011 *
          Math.sin(6 * a + 0.73 * y) *
          Math.sin(1.64 * y + Math.cos(8 * a)) +
        0.0054 * Math.sin(13 * a + 0.91 * y) * Math.cos(3 * y + 2 * a) +
        0.0029 * Math.sin(8.73 * y + 5 * a) * Math.sin(22 * a + 0.63 * y) +
        0.0014 * Math.sin(a * 33 + 3.4 * y) -
        0.0058 * Math.exp(-125 * weldOffset * weldOffset);
      const r = base + (offset + (tiled ? 0 : ripple)) * Math.min(1, base);
      vertices.push(r * Math.sin(a), y, r * Math.cos(a));
      // Use a common circumferential coordinate instead of stretching every part to fit.
      uv.push(
        tiled ? (a * R) / 9.6 : a / (2 * pi),
        (y + 22) / (tiled ? 9.6 : pitch * 14),
      );
      if (i < nx && j < ny) {
        const k = j * (nx + 1) + i;
        indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(parent, g, material);
}

function fairingFlap(p, s, y, h, w, steel) {
  const wing = group(p, s * (y > 0 ? 4.41 : 4.42), y, -0.33);
  wing.rotation.y = s * 0.19;
  wing.rotation.z = y > 0 ? s * 0.207 : 0;
  // Swept edges in the local fold plane, with a short straight shoulder.
  const corners = [
    [0, 0.01],
    [0.84, 0.044],
    [1, 0.108],
    [1, 0.31],
    [0.95, 0.406],
    [0.14, 0.983],
    [0, 1],
  ];
  const poly = new T.Shape();
  for (let i = 0; i < corners.length; i++) {
    const [x, b] = corners[i];
    if (!i) poly.moveTo(s * w * x, b * h);
    else poly.lineTo(s * w * x, b * h);
  }
  poly.closePath();
  const g = new T.ExtrudeGeometry(poly, {
    depth: 0.32,
    bevelThickness: 0.022,
    bevelSize: 0.023,
    bevelSegments: 1,
  });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      uv.getX(i) / (s > 0 ? 9.6 : circumference),
      uv.getY(i) / (s > 0 ? 9.6 : 14 * pitch),
    );
  mesh(wing, g, s > 0 ? tiles : steel);
  for (let i = 0; i < corners.length - 1; i++) {
    const [x, b] = corners[i],
      [x2, b2] = corners[i + 1];
    strut(
      wing,
      channel,
      0.047,
      [s * x * w, b * h, 0.31],
      [s * x2 * w, b2 * h, 0.31],
    );
  }
  for (let j = 0; j < 6; j++) {
    const a = (j + 0.5) / 6;
    tube(wing, channel, 0, h * a, 0.08, 0.244, h * 0.158, 0.244, 14);
    tube(wing, rim, 0, h * a, 0.08, 0.248, 0.042, 0.248, 14);
    if (s < 0)
      box(
        wing,
        channel,
        s * w * 0.5 * Math.min(0.98, 1.49 - 1.36 * a),
        a * h,
        0.349,
        w * Math.min(0.98, 1.49 - 1.36 * a),
        0.018,
        0.013,
      );
  }
}

function bay(parent, steel) {
  const port = group(parent, 0, 8.25, 0);
  box(port, black, 0, 0, -0.63, 7.58, 8.52, 3.86);
  // Recessed cassette edges with thin exposed foil and datum stops.
  for (let i = 0; i < 12; i++) {
    const y = -3.62 + i * 0.637;
    box(port, channel, 0, y, 1.74, 6.44, 0.479, 2.89);
    box(port, i % 4 === 0 ? foil : rim, 0, y + 0.15, 3.23, 6.41, 0.092, 0.08);
    for (const x of [-2.71, -1.44, 1.44, 2.71]) {
      box(port, graphite, x, y, 3.285, 0.344, 0.441, 0.087);
      box(port, ceramic, x, y + 0.031, 3.354, 0.148, 0.267, 0.085);
    }
    for (let n = 0; n < 5; n++)
      box(
        port,
        n === 2 ? umber : rim,
        (n - 2) * 0.391,
        y,
        3.282,
        0.28,
        0.22,
        0.11,
      );
  }
  for (const s of [-1, 1]) {
    box(port, rim, s * 3.39, 0, 2.84, 0.16, 8.41, 1.5);
    box(port, ceramic, s * 3.45, 0, 3.63, 0.23, 8.4, 0.083);
    for (let n = 0; n < 4; n++) {
      tube(
        port,
        graphite,
        s * 3.79,
        -3.18 + n * 2.12,
        2.44,
        0.185,
        1.82,
        0.185,
        14,
      );
      tube(port, rim, s * 3.79, -3.18 + n * 2.12, 2.44, 0.195, 0.26, 0.195, 14);
    }
    const leaf = group(port, s * 3.79, 0, 2.45);
    leaf.rotation.y = -s * 0.4;
    // Curved leaves retain the tank cross-section when the doors open.
    const w = 4.18;
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) * 0.095;
      const x = s * (R * Math.sin(a)),
        z = R * (1 - Math.cos(a));
      const panel = box(
        leaf,
        k === 0 ? rim : steel,
        x,
        0,
        z,
        0.442,
        8.41,
        0.092,
      );
      panel.rotation.y = -s * a;
    }
    for (let j = 0; j <= 6; j++) {
      const y = -4.1 + j * 1.366;
      line(
        leaf,
        rim,
        0.054,
        ...Array.from({ length: 6 }, (_, i) => {
          const a = i * 0.19;
          return [
            s * w * Math.sin(a) * 1.082,
            y,
            R * (1 - Math.cos(a)) + 0.095,
          ];
        }),
      );
    }
    for (const y of [-3.84, 3.84]) {
      strut(port, channel, 0.093, [s * 3.43, y, 2.46], [s * 4.22, y, 3.03]);
      strut(port, rim, 0.052, [s * 4.22, y, 3.03], [s * 5.18, y, 3.39]);
    }
  }
}

export function skinStage(o, steel) {
  const shell = group(o);
  buildCourse(shell, steel, -22, 4, -pi, pi);
  buildCourse(shell, steel, 4, 12.5, 1, 2 * pi - 1);
  buildCourse(shell, steel, 12.5, 26.24, -pi, pi);
  // Tile field continues up the nose. At the open bay its edge follows the cutout.
  for (const [bottom, top, start] of [
    [-22, 4, 0.69],
    [4, 12.5, 1.01],
    [12.5, 26.24, 0.69],
  ]) {
    buildCourse(shell, tiles, bottom, top, start, 3.83, 0.037);
  }
  tube(shell, graphite, 0, 4, 0, 4.515, 0.14, 4.515, 96);
  tube(shell, channel, 0, 12.5, 0, 4.515, 0.12, 4.515, 96);
  for (let i = 0; i < 14; i++) {
    // Weld beads only over exposed stainless steel.
    const hoop = new T.TorusGeometry(
      R + 0.003,
      0.018,
      4,
      112,
      pi * 2 - 3.83 + 0.69,
    );
    const bead = mesh(shell, hoop, rim, 0, -22 + (i + 1) * pitch, 0);
    bead.rotation.x = pi * 0.5;
    bead.rotation.z = pi * 0.5 - 0.69;
  }
  for (const side of [-1, 1]) {
    fairingFlap(shell, side, -21.81, 11.29, 4.12, steel);
    fairingFlap(shell, side, 14.02, 6.72, 2.16, steel);
  }
  const raceway = group(shell);
  raceway.rotation.y = -0.83;
  box(raceway, channel, 0, -9, 4.503, 0.56, 25.6, 0.123);
  for (const x of [-0.18, 0.02, 0.179]) {
    tube(
      raceway,
      rim,
      x,
      -9,
      4.583,
      x === -0.18 ? 0.087 : 0.055,
      25.2,
      x === -0.18 ? 0.087 : 0.055,
      10,
    );
  }
  for (let j = 0; j < 19; j++)
    box(raceway, graphite, 0, -21.15 + j * 1.35, 4.67, 0.54, 0.072, 0.044);
  for (const [angle, y, s] of [
    [-0.21, -17.02, 0.39],
    [0.173, -5.82, 0.268],
    [-0.475, 1.84, 0.283],
    [-0.48, 13.034, 0.417],
  ]) {
    const patch = group(shell, 0, y, 0);
    patch.rotation.y = angle;
    for (const [r, z, m] of [
      [s, R, channel],
      [s * 0.91, R + 0.013, rim],
      [s * 0.73, R + 0.023, graphite],
    ]) {
      tube(patch, m, 0, 0, z, r, 0.059, r, 24).rotation.x = pi / 2;
    }
    box(patch, rim, 0, 0, R + 0.055, s * 0.92, 0.044, 0.022);
  }
  // Open skirt and deep, unlit bell interiors. Thin blue exhaust fades into vacuum.
  tube(shell, black, 0, -21.9, 0, 4.46, 0.05, 4.46, 72);
  for (let j = 0; j < 48; j++) {
    const f = group(shell);
    f.rotation.y = (j * pi) / 24;
    box(f, channel, 0, -21.6, 4.475, 0.054, 0.74, 0.112);
  }
  const lining = mat(0x14181d, 0.61, 0.64);
  lining.side = T.DoubleSide;
  const plume = basic(0x6998ce);
  plume.transparent = true;
  plume.depthWrite = false;
  plume.opacity = 0.028;
  for (let j = 0; j < 6; j++) {
    const r = j % 2 ? 2.76 : 1.03;
    const x = Math.sin((j * pi) / 3) * r,
      z = Math.cos((j * pi) / 3) * r;
    const lip = j % 2 ? 1.26 : 0.626;
    const end = j % 2 ? -24.14 : -23.1;
    const path = [
      new T.Vector2(lip, end),
      new T.Vector2(0.89 * lip, end + 0.65),
      new T.Vector2(0.57 * lip, -22.1),
      new T.Vector2(0.5 * lip, -21.88),
    ];
    mesh(shell, new T.LatheGeometry(path, 32), lining, x, 0, z);
    mesh(
      shell,
      new T.TorusGeometry(lip, 0.033, 6, 32),
      rim,
      x,
      end,
      z,
    ).rotation.x = pi / 2;
    if (j % 2) {
      const exhaust = mesh(
        o,
        new T.CylinderGeometry(0.7, 0, 5, 18, 1, true),
        plume,
        x,
        end - 2.5,
        z,
      );
      exhaust.castShadow = exhaust.receiveShadow = false;
    }
  }
  bay(shell, steel);
  weld(shell);
}
