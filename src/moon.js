import {
  T,
  V,
  put,
  group,
  box,
  tube,
  mesh,
  mat,
  alloy,
  dark,
  ivory,
  gold,
  cell,
  batch,
  rand,
  basic,
} from "./kit";
import { coils, payload, energized, slope } from "./physics";
function height(x, z) {
  const d = Math.hypot((x + 86) * 0.87, z + 83);
  const pit = d < 44 ? -Math.floor((44 - d) / 7) * 3.6 : 0;
  const f = Math.min(1, Math.max(0, (Math.hypot(x, z) - 142) / 185));
  return (
    pit +
    Math.min(1, Math.abs(x) / 105) *
      f *
      (41 +
        17 * Math.sin(x * 0.03 + z * 0.043) +
        12 * Math.cos(z * 0.057) +
        6 * Math.cos(x * 0.099 - z * 0.06) +
        rand() * 5) +
    rand() * 0.28 -
    0.22
  );
}
export function moon(scene) {
  const floor = new T.PlaneGeometry(1250, 1250, 720, 720);
  floor.rotateX(-Math.PI / 2);
  const pos = floor.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  floor.computeVertexNormals();
  const soil = mat(0xaaa8a6, 0, 0.99);
  const map = new T.TextureLoader().load("/moon.jpg");
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(8, 16);
  soil.map = map;
  soil.bumpMap = map;
  soil.bumpScale = 0.28;
  mesh(scene, floor, soil).castShadow = false;
  batch(scene, new T.DodecahedronGeometry(), mat(0x6e6a68, 0), 4800, (o) => {
    const x = rand() * 320 - 160,
      z = rand() * 245 - 190,
      r = rand() ** 6 * 0.78 + 0.07;
    o.position.set(x, height(x, z), z);
    o.scale.set(r, r * 0.61, r * 0.78);
    o.rotation.y = x;
  });
  const rail = group(scene, 0, 6, 0);
  rail.rotation.x = slope;
  for (const s of [-1, 1]) {
    box(rail, alloy, 2 * s, -2, -1000, 1.2, 1.2, 2005);
    for (let i = 0; i < 4; i++)
      box(
        rail,
        i % 2 ? gold : dark,
        s * 2.67,
        -2.44 + i * 0.27,
        -1000,
        0.18,
        0.19,
        2004,
      );
  }
  batch(scene, new T.BoxGeometry(3, 1, 2), dark, 101, (o, i) => {
    o.scale.y = 5 + 20 * i * Math.sin(slope);
    o.position.set(0, o.scale.y / 2 - 1, -i * 20);
  });
  batch(
    rail,
    new T.TorusGeometry(2.6, 0.42, 8, 32),
    alloy,
    201,
    (o, i) => (o.position.z = -coils[i]),
  );
  batch(
    rail,
    new T.TorusGeometry(2.61, 0.43, 6, 32),
    gold,
    201,
    (o, i) => (o.position.z = 0.18 - coils[i]),
  );
  const pulse = batch(
    rail,
    new T.TorusGeometry(2.13, 0.105, 6, 32),
    basic(0xffffff),
    201,
    (o, i) => (o.position.z = -coils[i]),
  );
  for (const s of [-1, 1]) {
    batch(rail, new T.BoxGeometry(0.64, 1.5, 0.95), dark, 201, (o, i) =>
      o.position.set(2.67 * s, -0.15, -coils[i]),
    );
    batch(rail, new T.BoxGeometry(0.7, 0.47, 1.12), gold, 201, (o, i) =>
      o.position.set(2.67 * s, -0.15, -coils[i]),
    );
    for (let j = 0; j < 4; j++)
      batch(
        rail,
        new T.TorusGeometry(2.66, 0.09, 5, 28),
        dark,
        201,
        (o, i) => (o.position.z = -coils[i] + s * (0.28 + 0.105 * j)),
      );
  }
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? 1 : -1;
    const pts = Array.from({ length: 81 }, (_, j) =>
      V(
        side * (2.89 + (i % 3) * 0.13),
        -1.2 - 0.57 * Math.sin((j * Math.PI) / 10) ** 2,
        -j,
      ),
    );
    mesh(
      rail,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 100, 0.067, 5),
      i % 2 ? gold : dark,
    );
  }
  const pack = group(scene);
  for (let i = 0; i < 6; i++)
    box(pack, i % 2 ? ivory : gold, 0, i * 0.29 - 0.75, 0, 3, 0.25, 4);
  for (let i = 0; i < 8; i++) {
    const x = 16 + (i % 4) * 13,
      z = -22 - Math.floor(i / 4) * 36;
    box(scene, ivory, x, 4, z, 11, 8, 26);
    for (let j = -11; j <= 11; j += 3)
      box(scene, alloy, x, 4, z + j, 11.4, 8.3, 0.26);
    for (let j = -4; j <= 4; j += 2)
      box(scene, dark, x + j, 8.11, z, 1.7, 0.35, 22);
    tube(scene, ivory, x, 5, z + 17, 3.6, 10);
    tube(scene, gold, x, 9, z + 17, 3.65, 1);
  }
  for (let i = 0; i < 6; i++) {
    const x = -16 - (i % 3) * 9,
      z = -33 - Math.floor(i / 3) * 13;
    tube(scene, alloy, x, 6, z, 3, 12);
    for (let j = 0; j < 6; j++)
      tube(scene, dark, x, j * 2 + 0.9, z, 3.06, 0.12);
    for (let j = 0; j < 4; j++)
      tube(
        scene,
        j === 0 ? gold : ivory,
        x - 1 + j * 0.45,
        5,
        z + 3.1,
        0.13,
        10,
      );
    box(scene, alloy, x, 11, z + 3, 6, 0.32, 1.8);
    tube(scene, dark, x, 14, z, 0.45, 1.2);
    tube(scene, ivory, x, 13, z, 0.5, 2, 3);
    box(scene, gold, x, 8, z, 1, 1, 14);
  }
  batch(scene, new T.BoxGeometry(7, 0.23, 4), cell, 200, (o, i) => {
    o.position.set(12 + (i % 20) * 7.5, 1.48, -85 - Math.floor(i / 20) * 6);
    o.rotation.x = 0.4;
  });
  for (let j = 0; j < 6; j++) {
    const r = 44 - j * 7;
    const road = mesh(
      scene,
      new T.RingGeometry(r - 4, r, 80),
      mat(0x898683, 0.08),
      -86,
      -j * 3.6 + 0.18,
      -83,
    );
    road.rotation.x = -Math.PI / 2;
    road.scale.x = 1 / 0.87;
  }
  for (let i = 0; i < 6; i++) {
    const crane = group(
      scene,
      -43 - i * 2,
      0,
      -60 - i * 9 + Math.sin(i * 2) * 2.5,
    );
    box(crane, dark, 0, 5, 0, 1, 10, 1);
    box(crane, gold, -6, 10, 0, 19, 1, 1);
    box(crane, alloy, -14, 5, 0, 0.12, 10, 0.12);
  }
  const rover = group(scene, -10, 1, 0);
  box(rover, ivory, 0, 0.42, 0, 3, 1.5, 5);
  box(rover, gold, 0, 1.5, 0, 2, 1, 2);
  tube(rover, alloy, 0, 3, 0, 0.09, 4);
  box(rover, dark, 0, 5, 0, 1, 0.5, 0.6);
  for (let s of [-1, 1])
    for (let j = -1; j <= 1; j++)
      tube(rover, dark, s * 1.77, 0, j * 2, 0.95, 0.65).rotation.z = 1.57;
  const dust = batch(
    rover,
    new T.IcosahedronGeometry(0.046),
    soil,
    180,
    () => {},
  );
  const tmp = new T.Object3D();
  return (t) => {
    const phase = t % 5.6,
      p = payload(phase);
    pack.position.set(0, p.y, p.z);
    coils.forEach((s, i) =>
      pulse.setColorAt(
        i,
        new T.Color(energized(s, phase) ? 0xbafaff : 0x252628),
      ),
    );
    pulse.instanceColor.needsUpdate = true;
    rover.position.z = 12 - ((t * 2) % 105);
    for (let i = 0; i < 180; i++) {
      const u = (t + i * 0.317) % 1.8;
      tmp.position.set(
        (i % 2 ? 1 : -1) * (1.75 + u * 0.34),
        -0.78 + u * (1 + (i % 6) * 0.09) - 0.81 * u * u,
        2 + u * 3,
      );
      tmp.updateMatrix();
      dust.setMatrixAt(i, tmp.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  };
}
