import { T, mesh } from "./kit.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One draw per recovered assembly. Build at the scale of the service bus,
// with the collector packed behind the RCS booms and the aft nozzles clear.
export function payload(craft) {
  const steel = 0xaaaead,
    ceramic = 0xe1dcc8,
    graphite = 0x191d22,
    copper = 0xb8793e,
    basalt = 0x3e3f40,
    nickel = 0x747a7f;
  const material = new T.MeshStandardMaterial({
    metalness: 0.48,
    roughness: 0.35,
    vertexColors: true,
  });
  const assemblies = [],
    pieces = [];
  const cube = new T.BoxGeometry();
  const pin = new T.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2);
  function piece(color, x, y, z, w, h, d, tilt = 0, model = cube) {
    const shape = model.clone().scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    const paint = new T.Color(color),
      n = shape.attributes.position.count;
    const colors = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) paint.toArray(colors, i * 3);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(shape);
  }
  function finish(name) {
    const geometry = mergeGeometries(pieces);
    const assembly = mesh(craft, geometry, material);
    assembly.name = name;
    assembly.visible = !assemblies.length;
    assemblies.push(assembly);
    pieces.length = 0;
  }

  // Accordion stack. Alternating hinges join the four leaves at opposite
  // ends, with clips across their outer edges to restrain them in transit.
  for (const s of [-1, 1]) {
    const x = s * 1.065;
    piece(nickel, 0.72 * s, 0.285, 0.26, 0.44, 0.054, 0.09, -0.46 * s);
    piece(steel, 0.94 * s, 0.226, 0.238, 0.075, 0.188, 0.1);
    piece(graphite, x, 0.585, 0.225, 0.765, 0.638, 0.136);
    for (let j = 0; j < 4; j++) {
      const z = 0.144 + j * 0.056;
      piece(j === 3 ? nickel : basalt, x, 0.585, z, 0.786, 0.656, 0.034);
      for (const sign of [-1, 1]) {
        piece(steel, x + 0.381 * sign, 0.585, z, 0.013, 0.66, 0.041);
        piece(
          j % 2 ? copper : steel,
          x + 0.25 * sign,
          0.585 + (j % 2 ? 0.332 : -0.332),
          z,
          0.102,
          0.029,
          0.045,
        );
      }
    }
    // Individual staggered strings, insulated margins and interconnects.
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 8; k++) {
        piece(
          [0x122543, 0x172b4f, 0x112140, 0x1b2c4b][(j * 7 + k * 3) % 4],
          x + (k - 3.5) * 0.094,
          0.585 + (j - 2.5) * 0.103,
          0.333,
          0.091,
          0.1,
          0.006,
        );
      }
    }
    for (const t of [-1, 1]) {
      piece(copper, x + t * 0.188, 0.585, 0.337, 0.005, 0.625, 0.005);
      for (const u of [-1, 1]) {
        piece(
          ceramic,
          x + t * 0.36,
          0.585 + u * 0.295,
          0.242,
          0.061,
          0.053,
          0.214,
        );
        piece(
          graphite,
          x + t * 0.36,
          0.585 + u * 0.295,
          0.352,
          0.014,
          0.014,
          0.009,
          0,
          pin,
        );
      }
    }
    // Two lower tie rods also carry the wheel and shield lugs.
    piece(nickel, s * 0.247, -0.426, 0.438, 0.047, 0.315, 0.06, -s * 0.31);
    piece(steel, s * 0.225, -0.54, 0.484, 0.036, 0.036, 0.13, 0, pin);
    piece(copper, s * 0.225, -0.54, 0.554, 0.022, 0.022, 0.017, 0, pin);
  }
  piece(graphite, 0, -0.555, 0.443, 0.47, 0.246, 0.083);
  piece(nickel, 0, -0.55, 0.496, 0.144, 0.144, 0.032, 0, pin);
  piece(graphite, 0, -0.55, 0.515, 0.119, 0.119, 0.017, 0, pin);
  finish("Collector 07 / folded photovoltaic leaves");

  // Clocked torque segments and a recessed hub echo the full-scale drive.
  piece(steel, 0, -0.55, 0.561, 0.21, 0.21, 0.081, 0, pin);
  piece(graphite, 0, -0.55, 0.605, 0.19, 0.19, 0.033, 0, pin);
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12;
    piece(
      j % 6 ? copper : ceramic,
      0.145 * Math.cos(a),
      -0.55 + 0.145 * Math.sin(a),
      0.628,
      0.07,
      0.024,
      0.024,
      a,
    );
  }
  piece(nickel, 0, -0.55, 0.638, 0.097, 0.097, 0.047, 0, pin);
  piece(graphite, 0, -0.55, 0.662, 0.072, 0.072, 0.016, 0, pin);
  piece(steel, 0, -0.55, 0.673, 0.045, 0.045, 0.012, 0, pin);
  finish("Guidance wheel / aft mount");

  for (const s of [-1, 1]) {
    piece(graphite, s * 0.513, -0.474, 0.204, 0.511, 0.327, 0.65, s * 0.104);
    for (let j = 0; j < 6; j++) {
      const dx = (j - 2.5) * 0.078;
      piece(
        j % 2 ? 0xcf9454 : 0xc18442,
        s * (0.515 + dx),
        -0.475 + 0.104 * dx,
        0.541,
        0.075,
        0.286,
        0.028,
        s * 0.104,
      );
      piece(
        steel,
        s * (0.515 + dx),
        -0.475 + 0.104 * dx,
        0.558,
        0.015,
        0.284,
        0.011,
        s * 0.104,
      );
    }
    for (const t of [-1, 1]) {
      piece(
        ceramic,
        s * (0.513 - 0.016 * t),
        -0.475 + 0.147 * t,
        0.55,
        0.52,
        0.027,
        0.061,
        s * 0.104,
      );
      piece(steel, s * (0.513 + t * 0.199), -0.471, 0.578, 0.041, 0.118, 0.047);
      piece(
        graphite,
        s * (0.513 + t * 0.199),
        -0.471,
        0.605,
        0.012,
        0.012,
        0.015,
        0,
        pin,
      );
    }
  }
  finish("Heat shield / stowed blanket cassettes");

  piece(steel, -0.024, 0.54, 0.387, 0.457, 0.274, 0.197);
  piece(copper, -0.024, 0.54, 0.49, 0.421, 0.244, 0.036);
  piece(graphite, -0.024, 0.54, 0.512, 0.34, 0.219, 0.031);
  for (let j = 0; j < 11; j++)
    piece(nickel, -0.024 + 0.029 * (j - 5), 0.54, 0.542, 0.012, 0.19, 0.046);
  for (const s of [-1, 1]) {
    piece(ceramic, -0.024 + s * 0.195, 0.54, 0.532, 0.039, 0.237, 0.059);
    piece(copper, -0.024 + s * 0.195, 0.54, 0.57, 0.024, 0.024, 0.045, 0, pin);
  }
  finish("Inverter / dorsal radiator");

  return (count) => {
    assemblies.forEach((assembly, i) => {
      assembly.visible =
        count instanceof Set ? i === 0 || count.has(i - 1) : count >= i;
    });
  };
}
