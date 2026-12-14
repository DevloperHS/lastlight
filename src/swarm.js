import { T, V, group, put, batch, basic } from "./kit";
import { rings, angle, orbit } from "./physics";
export function swarm(scene) {
  const layers = rings.map(([r, tilt], j) => {
    const g = group(scene, 0, 0, -3000);
    const count = 179 + j * 37;
    const objects = [];
    for (const [w, h, z] of [
      [21, 3.75, 0],
      [2.36, 8.67, 1],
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
  function part(x, y, w, h, depth = 1) {
    put(close, new T.Mesh(new T.BoxGeometry(w, h, depth), black), x, y, 0);
  }
  for (const side of [-1, 1]) {
    part(19 * side, 0, 34, 0.29);
    for (let i = 0; i < 6; i++) part(side * (5.6 + i * 5.41), 0, 5.08, 7.16);
    part(0, side * 6.28, 3.6, 7.14);
    part(0, side * 10.1, 5, 0.33);
    part(side * 3.3, 3.9, 0.13, 7.3);
  }
  part(0, 0, 6.1, 6.3, 4);
  close.rotation.z = -0.31;
  return (t) => {
    close.position.set(-197 + 92 * (t % 20), 39 - 20 * (t % 20), -930);
    for (const { objects, r, tilt, count } of layers) {
      for (let i = 0; i < count; i++) {
        const f = angle(r, t) + (i / count) * Math.PI * 2;
        tmp.position.set(...orbit(r, tilt, f)).multiplyScalar(1190);
        tmp.rotation.set(
          0.11 + 0.47 * Math.sin(i * 3.81 + f),
          0.28 + 0.59 * Math.cos(f * 2 + i * 0.9),
          tilt + 0.18 + 0.22 * Math.sin(f + i * 0.36),
        );
        const size = 0.94 + 0.23 * Math.sin(i * 65.27);
        tmp.scale.setScalar(size);
        tmp.updateMatrix();
        const inSun =
          Math.hypot(tmp.position.x, tmp.position.y) <
          (3000 - tmp.position.z) * 0.337;
        color.setScalar(
          inSun
            ? 0.00035
            : 0.105 +
                3.8 *
                  Math.pow(Math.abs(Math.sin(f * 4 + t * 0.32 + i * 2)), 156),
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
