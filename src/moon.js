import { regolith, ground } from "./regolith";
import { plant, breech } from "./plant";
import { skin, foil, casing, strut, weld, line, amber } from "./fabrication";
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
export function moon(scene) {
  const soil = regolith(scene);
  plant(scene);
  const rail = group(scene, 0, 6, 0);
  rail.rotation.x = slope;
  breech(rail);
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
  const rover = group(scene, -14.5, 1, 0);
  casing(rover, skin, 0, 0.32, 0, 2.86, 1.08, 4.7, 0.18);
  casing(rover, foil, 0, 1.15, -0.39, 2.56, 0.79, 2.96);
  box(rover, cell, 0, 1.64, -0.42, 2.89, 0.07, 3.24);
  tube(rover, alloy, -1, 2.41, 1.87, 0.082, 3.6);
  casing(rover, skin, -1, 4.19, 1.86, 0.96, 0.48, 0.52);
  for (let s of [-1, 1])
    tube(rover, dark, -1 + s * 0.24, 4.2, 2.15, 0.13, 0.14).rotation.x =
      Math.PI / 2;
  // Equipment rack, sensor masts and rocker arms are rigid with the chassis.
  const equipment = group(rover);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const z = -1.8 + j * 1.18;
      casing(
        equipment,
        j === 2 ? foil : skin,
        side * 1.4,
        0.79,
        z,
        0.22,
        0.78,
        1.06,
        0.04,
      );
      for (let k = 0; k < 5; k++)
        box(
          equipment,
          dark,
          side * 1.524,
          0.62 + 0.082 * k,
          z,
          0.035,
          0.041,
          0.69,
        );
    }
    for (const end of [-1, 1]) {
      strut(
        equipment,
        alloy,
        0.058,
        [side * 1.5, 0.44, end * 2.51],
        [side * 1.5, 1.23, end * 1.6],
      );
      strut(
        equipment,
        dark,
        0.079,
        [side * 1.87, 0.09, end * 1.85],
        [side * 1.65, 0.98, end * 0.54],
      );
      strut(
        equipment,
        alloy,
        0.041,
        [side * 1.65, 1.02, end * 0.56],
        [side * 1.75, 0.08, 0],
      );
      box(equipment, amber, side * 1.28, 0.56, end * 2.41, 0.23, 0.61, 0.13);
    }
    for (let i = 0; i < 4; i++)
      tube(
        equipment,
        dark,
        side * 0.64,
        0.54,
        2.38,
        0.29 - i * 0.048,
        0.055,
      ).rotation.x = 1.571;
    for (let j = 0; j < 3; j++)
      line(
        equipment,
        j % 2 ? dark : alloy,
        0.024,
        [side * 0.94, 0.69, 2.4],
        [side * 0.94, 1.14, 2.36],
        [side * (0.5 + 0.1 * j), 1.26, 1.72],
      );
  }
  for (let j = 0; j < 3; j++)
    box(equipment, alloy, 0, 1.698, j * 1.43 - 1.89, 2.94, 0.041, 0.051);
  strut(equipment, alloy, 0.055, [0.77, 0.93, 1.9], [0.79, 2.49, 1.86]);
  const dish = tube(equipment, skin, 0.79, 2.51, 1.86, 0.55, 0.17, 0.15);
  dish.rotation.x = 0.53;
  strut(equipment, dark, 0.016, [0.79, 2.52, 1.86], [0.79, 2.9, 2.12]);
  for (let j = 0; j < 8; j++)
    box(equipment, dark, 0, 0.057 + j * 0.092, 2.396, 0.54, 0.042, 0.047);
  weld(equipment);
  const wheels = [];
  for (let s of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      const w = group(rover, s * 1.77, 0, j * 1.85);
      wheels.push(w);
      tube(w, dark, 0, 0, 0, 0.91, 0.65).rotation.z = Math.PI / 2;
      tube(w, alloy, 0, 0, 0, 0.58, 0.69).rotation.z = Math.PI / 2;
      tube(w, gold, 0, 0, 0, 0.26, 0.74).rotation.z = Math.PI / 2;
      tube(w, dark, 0, 0, 0, 0.44, 0.714).rotation.z = Math.PI / 2;
      tube(w, alloy, 0, 0, 0, 0.21, 0.77).rotation.z = Math.PI / 2;
      for (let k = 0; k < 10; k++) {
        const a = (Math.PI * k) / 5;
        tube(
          w,
          alloy,
          0,
          0.326 * Math.cos(a),
          0.326 * Math.sin(a),
          0.04,
          0.759,
          0.04,
          6,
        ).rotation.z = Math.PI / 2;
      }
      for (let k = 0; k < 18; k++) {
        const a = (k * Math.PI) / 9;
        box(
          w,
          alloy,
          0,
          Math.cos(a) * 0.92,
          Math.sin(a) * 0.92,
          0.66,
          0.06,
          0.051,
        ).rotation.x = a;
      }
      weld(w);
      strut(
        rover,
        alloy,
        0.089,
        [s * 1.3, 0.72, j * 1.55],
        [s * 1.9, 0, j * 1.85],
      );
    }
  const dust = batch(
    rover,
    new T.IcosahedronGeometry(0.019),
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
    rover.position.y = ground(-14.5, rover.position.z) + 0.96;
    for (const w of wheels) w.rotation.x = (-2 * t) / 0.95;
    for (let i = 0; i < 180; i++) {
      const vy = 0.45 + (i % 12) * 0.068;
      const u = (t + i * 0.317) % (vy / 0.81);
      tmp.position.set(
        (i % 2 ? 1 : -1) * (1.75 + u * 0.34),
        -0.94 + u * vy - 0.81 * u * u,
        2 + u * 3,
      );
      tmp.updateMatrix();
      dust.setMatrixAt(i, tmp.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  };
}
