import { T, V, group } from "./kit";

// Attachment frames are children of the moving assembly, independent of the
// merged draw geometry. Keep all dimensions in local metres.
export function contact(list, object, label, center, half, fixed = false) {
  list.push({ object, center, half, label, static: fixed });
}

export function stageContacts(list, body) {
  const add = (frame, label, x, y, z, w, h, d) =>
    contact(list, frame, label, V(x, y, z), V(w, h, d).multiplyScalar(0.5));

  // Tangent strips follow the hull and leave the payload mouth open between
  // the hinges. The cassette stack sits behind the lip of that opening.
  const radius = (y) =>
    4.5 *
    Math.pow(Math.max(0, 1 - Math.max(0, (y - 13.08) / 13.16) ** 2), 0.69);
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const face = group(body);
    const a = ((i + 0.5) * 2 * Math.PI) / steps;
    face.rotation.y = a;
    const top = Math.abs(a - Math.PI) > Math.PI - 1 ? 4 : 12.5;
    add(face, "Stage hull", 0, (top - 22) / 2, 3.22, 1.19, top + 22, 2.56);
    add(face, "Stage hull", 0, -21.9, 1.3, 0.62, 0.12, 2.6);
    // Incline each strip to the changing slope of the nose.
    const cuts = [12.5, 16, 19, 22, 24, 25.5, 26.24];
    for (let j = 1; j < cuts.length; j++) {
      const y = cuts[j - 1],
        end = cuts[j],
        dy = end - y;
      const r = radius(y),
        dz = radius(end) - r;
      const strip = group(face, 0, y + dy / 2, r + dz / 2);
      strip.rotation.x = Math.atan2(dz, dy);
      add(strip, "Stage nose", 0, 0, -0.3, r * 0.266, Math.hypot(dy, dz), 0.71);
    }
  }
  add(body, "Stage hull", 0, -4.75, 0, 5.8, 34.5, 5.8);
  add(body, "Payload stack", 0, 8.25, 1.5, 6.44, 8.48, 3.74);
  for (const s of [-1, 1]) {
    add(body, "Bay frame", s * 3.46, 8.25, 2.82, 0.4, 8.5, 1.66);
    const leaf = group(body, s * 3.79, 8.25, 2.45);
    leaf.rotation.y = -s * 0.4;
    for (let k = 0; k < 5; k++) {
      const a = (k + 0.5) * 0.19;
      const panel = group(
        leaf,
        s * 4.5 * Math.sin(a),
        0,
        4.5 * (1 - Math.cos(a)),
      );
      panel.rotation.y = -s * a;
      add(panel, "Bay door", 0, 0, 0.05, 0.89, 8.41, 0.18);
    }
    for (const [y, h, w] of [
      [-21.81, 11.29, 4.12],
      [14.02, 6.72, 2.16],
    ]) {
      const flap = group(body, s * (y > 0 ? 4.41 : 4.42), y, -0.33);
      flap.rotation.set(0, s * 0.19, y > 0 ? s * 0.207 : 0);
      for (let i = 0; i < 8; i++) {
        const f = (i + 0.5) / 8;
        const span = w * Math.min(1, 1.52 - f * 1.4);
        add(flap, "Stage flap", (s * span) / 2, f * h, 0.16, span, h / 8, 0.4);
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const r = i % 2 ? 2.76 : 1.03,
      a = (i * Math.PI) / 3;
    const d = i % 2 ? 2.36 : 1.21,
      h = i % 2 ? 2.14 : 1.1;
    add(
      body,
      "Engine bell",
      r * Math.sin(a),
      -22 - h / 2,
      r * Math.cos(a),
      d,
      h,
      d,
    );
  }
}

// Static array members share the exact transforms submitted to the GPU.
export function arrayContacts(list, matrix, detailed) {
  const frame = new T.Object3D();
  frame.matrixWorld.copy(matrix);
  contact(list, frame, "Solar array", V(), V(34.25, 3.4, 0.06), true);
  if (detailed) {
    contact(
      list,
      frame,
      "Satellite bus",
      V(0, 0, 0.12),
      V(2.18, 2.6, 1.28),
      true,
    );
    const tilted = new T.Object3D();
    tilted.matrixWorld
      .copy(matrix)
      .multiply(new T.Matrix4().makeRotationY(0.56));
    contact(list, tilted, "Radiator", V(), V(1.95, 12.23, 0.04), true);
  } else {
    contact(list, frame, "Radiator", V(), V(1.9, 12, 0.045), true);
  }
}
