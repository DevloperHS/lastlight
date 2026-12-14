import { T, V, group, put, batch, basic } from "./kit";
import { rings, angle, orbit } from "./physics";
export function swarm(scene) {
  const layers = rings.map(([r, tilt], j) => {
    const g = group(scene, 0, 0, -3000);
    const count = 115 + j * 23;
    const objects = [];
    for (const [w, h, z] of [
      [25, 4, 0],
      [3, 13, 1],
    ]) {
      const b = batch(
        g,
        new T.BoxGeometry(w, h, 2),
        basic(0xffffff),
        count,
        (o, i) => {
          const phase = (i / count) * Math.PI * 2;
          o.position.set(...orbit(r, tilt, phase)).multiplyScalar(1190);
          o.rotation.set(0.1, 0.2, tilt + 0.27);
        },
      );
      b.castShadow = false;
      objects.push(b);
    }
    return { objects, r, tilt, count };
  });
  const tmp = new T.Object3D(),
    color = new T.Color();
  const close = group(scene);
  const black = basic(0x050505);
  for (const side of [-1, 1]) {
    const wing = put(
      close,
      new T.Mesh(new T.BoxGeometry(27, 8, 1), black),
      side * 17,
      0,
      0,
    );
  }
  put(close, new T.Mesh(new T.BoxGeometry(7, 19, 2), black));
  close.rotation.z = -0.27;
  return (t) => {
    close.position.set(-201 + 93 * (t % 20), 52 - 5 * (t % 20), -980);
    for (const { objects, r, tilt, count } of layers) {
      for (let i = 0; i < count; i++) {
        const f = angle(r, t) + (i / count) * Math.PI * 2;
        tmp.position.set(...orbit(r, tilt, f)).multiplyScalar(1190);
        tmp.rotation.set(0.1, 0.2, tilt + 0.27);
        tmp.updateMatrix();
        const inSun =
          Math.hypot(tmp.position.x, tmp.position.y) <
          (3000 - tmp.position.z) * 0.337;
        color.setScalar(
          inSun
            ? 0.00035
            : 0.065 + Math.pow(Math.abs(Math.sin(f * 7 + t + i * 2)), 100),
        );
        for (const b of objects) {
          b.setMatrixAt(i, tmp.matrix);
          b.setColorAt(i, color);
        }
      }
      for (const b of objects) {
        b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
      }
    }
  };
}
