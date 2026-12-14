import { T, V, cell } from "./kit.js";

// Torn sheet with a creased lip. The front and rear faces have different
// finishes so an overturned solar blanket briefly reflects its backing.
function sheet(solar) {
  const rim = [
    [-0.53, -0.42, 0],
    [-0.04, -0.48, 0.01],
    [0.08, -0.21, 0.04],
    [0.13, -0.4, 0.07],
    [0.51, -0.08, 0.14],
    [0.37, 0.36, 0.08],
    [0.14, 0.32, 0.04],
    [0.05, 0.47, 0.01],
    [-0.49, 0.44, 0],
  ];
  const positions = [],
    colors = [],
    uvs = [];
  function vertex([x, y, z], back, shade) {
    positions.push(x, y, z - (back ? 0.036 : 0));
    colors.push(shade, shade, shade);
    uvs.push(
      ...(solar && !back
        ? [(x + 0.6) * 0.24, (y + 0.5) * 0.28]
        : [0.001, 0.001]),
    );
  }
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % rim.length];
    for (const p of [[0, 0, 0], a, b]) vertex(p, false, 1);
    for (const p of [[0, 0, 0], b, a]) vertex(p, true, solar ? 1.4 : 0.45);
    for (const [p, back] of [
      [a, 0],
      [a, 1],
      [b, 1],
      [b, 1],
      [b, 0],
      [a, 0],
    ])
      vertex(p, back, 1.8);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

export function makeWreckage(scene, hit, damage) {
  const { kind, radius, severity, energy, impulse } = damage;
  const rock = kind === "rock",
    solar = kind === "panel" && !/radiator/i.test(hit.label);
  const n = hit.normal.clone().normalize(),
    tangent = hit.relative.clone().projectOnPlane(n);
  const oblique = tangent.length() / Math.max(0.001, hit.relative.length());
  if (tangent.lengthSq() < 1e-8)
    tangent.crossVectors(n, Math.abs(n.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0));
  tangent.normalize();
  const across = V().crossVectors(n, tangent);
  const basis = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(tangent, across, n),
  );
  const root = new T.Group();
  root.position.copy(hit.point);
  scene.add(root);
  const pieces = [],
    batches = [];
  const rand = Math.random,
    tau = Math.PI * 2;
  const count = 4 + Math.ceil(16 * severity);
  const density = rock ? 2400 : kind === "machine" ? 1250 : 2700;
  function batch(geometry, amount, mode) {
    const skin = mode === "skin";
    const material = new T.MeshStandardMaterial({
      vertexColors: skin,
      roughness: rock ? 0.94 : skin ? 0.32 : 0.48,
      metalness: rock ? 0 : solar && skin ? 0.22 : 0.66,
      map: skin && solar ? cell.map : null,
      emissive: rock ? 0 : 0xff661d,
    });
    const mesh = new T.InstancedMesh(geometry, material, amount);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    root.add(mesh);
    batches.push(mesh);
    for (let i = 0; i < amount; i++) {
      const a = (tau * (i + rand())) / amount;
      const radial = tangent
        .clone()
        .multiplyScalar(Math.cos(a))
        .addScaledVector(across, Math.sin(a));
      const start = radial
        .clone()
        .multiplyScalar(Math.sqrt(rand()) * radius * 0.81)
        .addScaledVector(n, 0.012);
      const size =
        (0.45 + rand() * 0.7) *
        Math.min(radius, 3.4) *
        (skin ? 0.62 : mode === "strut" ? 0.55 : 0.12);
      const scale = skin
        ? V(size, size * (0.31 + rand() * 0.68), size * (solar ? 0.26 : 0.85))
        : mode === "strut"
          ? V(size, size * 0.062, size * 0.09)
          : V(size, size * (0.25 + rand() * 0.55), size * (0.2 + rand() * 0.6));
      // The torn edge is exaggerated for readability. Use sheet gauge
      // for mass, independent of the length of the separated sheet.
      const volume = skin
        ? scale.x * scale.y * (solar ? 0.00042 : 0.0016)
        : scale.x * scale.y * scale.z * (mode === "strut" ? 0.09 : 0.32);
      const mass = density * volume;
      // Spall ejects toward the incident side. Some sheared plates carry
      // forward through a breach. Tangential motion biases the debris fan.
      const through = !rock && severity > 0.3 && rand() < 0.4;
      const velocity = radial
        .clone()
        .multiplyScalar(0.3 + rand() * 0.7)
        .addScaledVector(tangent, oblique * (0.7 + rand()))
        .addScaledVector(n, (through ? -1 : 1) * (0.54 + rand() * 0.8))
        .multiplyScalar(
          (0.65 + rand() * 0.6) / Math.sqrt(Math.max(0.06, size)),
        );
      const spinAxis = V().crossVectors(radial, velocity).normalize();
      const initial = basis
        .clone()
        .multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a));
      const color = rock
        ? [0x978e81, 0x625e5a, 0x9c938d]
        : skin && solar
          ? [0xffffff]
          : kind === "machine"
            ? [0xb38d4f, 0xd4d6d7, 0x494853]
            : [0xd1d6df, 0xa8abb5, 0x565e66];
      mesh.setColorAt(i, new T.Color(color[i % color.length]));
      pieces.push({ mesh, i, start, scale, mass, velocity, spinAxis, initial });
    }
  }
  if (!rock) {
    batch(sheet(solar), count, "skin");
    batch(new T.BoxGeometry(), Math.ceil(count * 0.55), "strut");
  }
  batch(new T.IcosahedronGeometry(0.55, 0), count * 3, "chips");
  // The unbroken parent absorbs the remaining impulse. Budget a fraction
  // of the lost kinetic energy for ejecta, including their shared drift.
  const mass = pieces.reduce((s, p) => s + p.mass, 0);
  const drift = impulse
    .clone()
    .multiplyScalar(0.045 / Math.max(0.001, mass))
    .clampLength(0, 0.28);
  const budget = energy * (rock ? 0.024 : 0.16);
  for (const p of pieces) p.velocity.add(drift);
  const total = pieces.reduce(
    (s, p) => s + 0.5 * p.mass * p.velocity.lengthSq(),
    0,
  );
  const factor = Math.sqrt(budget / Math.max(total, 0.001));
  for (const p of pieces) {
    p.velocity.multiplyScalar(factor).clampLength(0, 22);
    p.spin = Math.min(
      25,
      (0.63 * p.velocity.length()) / Math.max(0.03, p.scale.x),
    );
  }
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion(),
    point = V();
  function update(t) {
    for (const p of pieces) {
      point.copy(p.start).addScaledVector(p.velocity, t);
      if (rock) point.y -= 0.81 * t * t;
      rotation.setFromAxisAngle(p.spinAxis, t * p.spin).multiply(p.initial);
      p.mesh.setMatrixAt(p.i, matrix.compose(point, rotation, p.scale));
    }
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.material.emissiveIntensity = severity * 0.88 * Math.exp(-5 * t);
    }
  }
  update(0);
  return {
    update,
    clear() {
      root.removeFromParent();
      for (const mesh of batches) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
