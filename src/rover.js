import {
  T,
  V,
  group,
  box,
  tube,
  mesh,
  mat,
  alloy,
  dark,
  pattern,
  batch,
} from "./kit";
import { strut, weld, line, foil } from "./fabrication";
import { ground } from "./regolith";

const pi = Math.PI,
  track = 1.74,
  axle = 1.92,
  radius = 0.846,
  route = -14.5,
  speed = 2;
const steel = mat(0x918f86, 0.65, 0.51),
  ceramic = mat(0xe5e1d3, 0.15, 0.61);
const tire = mat(0x57534c, 0.49, 0.74),
  black = mat(0x161a1d, 0.4, 0.52);
const glass = mat(0x0e2335, 0.71, 0.08),
  copper = mat(0x926638, 0.57, 0.46);
const silver = foil.clone();
silver.color.set(0xbbb9ab);
silver.roughness = 0.66;
silver.bumpScale = 0.009;
const badge = mat(0xffffff, 0.1, 0.57);
badge.map = pattern(512, 128, (c) => {
  c.fillStyle = "#cac6b8";
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = "#201f1e";
  c.font = "bold 93px monospace";
  c.fillText("LTR  04", 20, 96);
  for (let j = 0; j < 11; j++)
    c.fillRect(417 + j * 7, 21, 1 + ((j * 7) % 5), 83);
});
function bearing(p, m, x, y, z, r, h, n = 20) {
  const part = tube(p, m, x, y, z, r, h, r, n);
  part.rotation.z = Math.PI / 2;
  return part;
}
function rim(p, m, x, r, w) {
  const shell = new T.CylinderGeometry(r, r, w, 64, 1, true);
  mesh(p, shell, m, x, 0, 0).rotation.z = pi / 2;
}
// The thin aluminium shell has an open interior. Offset spokes flex under
// load on the full-sized vehicle. No opaque cap is used behind the spokes.
function wheelTemplate() {
  const w = new T.Group();
  const shell = tire.clone();
  shell.side = T.DoubleSide;
  rim(w, shell, 0, 0.795, 0.46);
  bearing(w, black, 0, 0, 0, 0.225, 0.49);
  bearing(w, steel, 0, 0, 0, 0.182, 0.53);
  bearing(w, copper, 0, 0, 0, 0.102, 0.544, 8);
  for (const s of [-1, 1]) {
    for (const [r, t] of [
      [0.779, 0.023],
      [0.696, 0.014],
      [0.272, 0.016],
    ]) {
      mesh(
        w,
        new T.TorusGeometry(r, t, 5, 48),
        steel,
        s * 0.216,
        0,
        0,
      ).rotation.y = pi / 2;
    }
    for (let k = 0; k < 12; k++) {
      const a = (k * pi) / 6,
        b = a + s * 0.34;
      const at = (r, f) => [s * 0.203, Math.cos(f) * r, Math.sin(f) * r];
      strut(w, steel, 0.024, at(0.198, a), at(0.704, b));
      strut(w, steel, 0.022, at(0.691, b), at(0.786, b));
      bearing(
        w,
        alloy,
        0.231 * s,
        0.211 * Math.cos(a),
        0.211 * Math.sin(a),
        0.028,
        0.063,
        6,
      );
    }
    for (let k = 0; k < 32; k++) {
      const root = group(w);
      root.rotation.x = (k * pi) / 16;
      box(
        root,
        steel,
        s * 0.122,
        0.815,
        0.041,
        0.272,
        0.052,
        0.024,
      ).rotation.y = -s * 0.32;
      box(root, tire, s * 0.23, 0.78, 0.079, 0.032, 0.09, 0.056);
    }
  }
  return weld(w);
}

function foilPad(parent, m, x, y, z, width, h) {
  const geometry = new T.PlaneGeometry(width, h, 22, 14);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const a = points.getX(i),
      b = points.getY(i);
    const seam = Math.min(
      1,
      (width * 0.5 - Math.abs(a)) * 18,
      (h * 0.5 - Math.abs(b)) * 18,
    );
    points.setZ(
      i,
      seam *
        (0.032 +
          0.012 * Math.sin(54 * a + 3 * Math.sin(12 * b)) +
          0.009 * Math.sin(48 * b - 24 * a)),
    );
  }
  geometry.computeVertexNormals();
  mesh(parent, geometry, m, x, y, z);
}

function chassis() {
  const rack = new T.Group();
  // Welded side rails and suspended equipment cases.
  for (const side of [-1, 1]) {
    const x = side * 1.09;
    for (const y of [-0.28, 0.49])
      box(rack, steel, x, y, 0, 0.095, 0.087, 4.19);
    for (let j = 0; j < 6; j++) {
      const z = -2.02 + j * 0.81;
      box(rack, alloy, x, 0.1, z, 0.083, 0.83, 0.064);
      if (j === 5) continue;
      strut(rack, steel, 0.034, [x, -0.24, z], [x, 0.47, z + 0.81]);
      box(rack, black, x * 0.88, 0.09, z + 0.408, 0.21, 0.65, 0.744);
      const pad = group(rack, x * 0.97, 0.09, z + 0.408);
      pad.rotation.y = (side * pi) / 2;
      foilPad(pad, j === 1 || j === 4 ? foil : silver, 0, 0, 0, 0.741, 0.6);
    }
    for (const z of [-1.62, 0, 1.62]) {
      bearing(rack, black, x, 0.09, z, 0.167, 0.51);
      bearing(rack, alloy, x, 0.09, z, 0.118, 0.55, 8);
    }
    for (let i = 0; i < 3; i++) {
      const a = 0.38 - 0.043 * i;
      line(
        rack,
        i === 1 ? copper : black,
        0.019,
        [x, 0.54, -2],
        [x * 1.12, a, -1.82],
        [x * 1.12, a - 0.09, -0.48],
        [x * 1.12, a, 0.82],
        [x * 1.12, a - 0.12, 1.62],
        [x, 0.49, 1.94],
      );
    }
  }
  box(rack, black, 0, 0.012, 0, 1.96, 0.45, 3.97);
  for (let i = 0; i < 7; i++)
    box(rack, alloy, 0, -0.225, -1.99 + i * 0.666, 2.21, 0.063, 0.072);
  box(rack, ceramic, 0, 0.484, 0, 2.22, 0.11, 4.07);
  for (const s of [-1, 1]) {
    box(rack, steel, 0, 0.101, s * 2.02, 2.11, 0.68, 0.086);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.682;
      box(rack, dark, x, 0.107, s * 2.081, 0.615, 0.53, 0.094);
      for (let i = 0; i < 10; i++)
        box(rack, steel, x, -0.126 + i * 0.052, s * 2.161, 0.558, 0.016, 0.082);
    }
    strut(
      rack,
      alloy,
      0.046,
      [s * 1.075, -0.26, 2.02],
      [s * 1.04, 0.365, 2.35],
    );
    box(rack, ceramic, s * 0.902, 0.588, 2.006, 0.267, 0.28, 0.348);
    tube(rack, black, s * 0.902, 0.589, 2.203, 0.089, 0.107).rotation.x =
      pi / 2;
    tube(rack, glass, s * 0.902, 0.589, 2.263, 0.072, 0.024).rotation.x =
      pi / 2;
  }
  box(rack, steel, 0, 0.36, 2.35, 2.13, 0.089, 0.084);
  box(rack, badge, 0.291, 0.368, 2.403, 0.68, 0.158, 0.016);
  // Insulated avionics and an exposed braided harness underneath the array.
  box(rack, foil, 0, 0.815, -0.47, 1.73, 0.534, 2.64);
  foilPad(rack, foil, 0, 0.812, 0.856, 1.716, 0.523);
  for (let j = 0; j < 8; j++) {
    const x = -0.67 + j * 0.183;
    line(
      rack,
      j % 3 === 0 ? copper : black,
      0.025,
      [x, 0.98, 0.886],
      [x, 0.835, 1.018],
      [x * 0.94, 0.65, 1.345],
      [x * 0.79, 0.584, 1.722],
      [x * 0.76, 0.469, 1.989],
    );
    box(rack, alloy, x, 0.989, 0.942, 0.107, 0.079, 0.123);
  }
  const cells = mat(0xffffff, 0.32, 0.36);
  cells.map = pattern(768, 384, (c) => {
    c.fillStyle = "#70716e";
    c.fillRect(0, 0, 768, 384);
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 24; i++) {
        c.fillStyle = (i * 37 + j * 13) % 5 === 0 ? "#202736" : "#182234";
        c.fillRect(i * 32 + 1, j * 32 + 1, 31, 31);
        c.fillStyle = "#777e864d";
        c.fillRect(i * 32 + 15, j * 32 + 1, 2, 31);
      }
  });
  for (let j = 0; j < 3; j++) {
    const z = -1.52 + j * 0.971;
    box(rack, steel, 0, 1.135, z, 2.67, 0.068, 0.96);
    box(rack, cells, 0, 1.176, z, 2.586, 0.019, 0.917);
    for (const x of [-1.27, -0.6, 0.6, 1.27])
      box(rack, alloy, x, 1.19, z, 0.012, 0.014, 0.925);
  }

  // Triangulated sensor mast, open lens hoods and individual optical windows.
  const mast = group(rack, -0.789, 0.56, 1.47);
  for (const x of [-0.117, 0.117]) {
    tube(mast, alloy, x, 1.108, 0, 0.028, 2.22, 0.039, 10);
    strut(mast, steel, 0.026, [x, 0, 0.39], [x, 1.225, 0]);
    for (let k = 0; k < 6; k++)
      strut(mast, steel, 0.014, [x, k * 0.36, 0], [-x, (k + 1) * 0.36, 0]);
  }
  line(
    mast,
    black,
    0.037,
    [0, 0, 0.148],
    [0.09, 0.81, 0.151],
    [0.075, 1.51, 0.08],
    [0.142, 2.09, 0.12],
    [0.051, 2.247, 0.027],
  );
  tube(mast, black, 0, 2.23, 0, 0.172, 0.216);
  const eyes = group(mast, 0, 2.483, 0);
  eyes.rotation.y = 0.39;
  eyes.rotation.x = 0.13;
  box(eyes, black, 0, 0, 0, 1.082, 0.326, 0.28);
  for (const x of [-0.397, -0.11, 0.34]) {
    const r = x < 0 ? 0.095 : 0.165;
    box(eyes, ceramic, x, 0, 0.015, r * 2.42, r * 2.4, 0.39);
    tube(eyes, black, x, 0, 0.225, r, 0.138).rotation.x = pi / 2;
    tube(eyes, glass, x, 0, 0.297, r * 0.81, 0.04).rotation.x = pi / 2;
    mesh(eyes, new T.TorusGeometry(r, 0.018, 6, 24), steel, x, 0, 0.342);
    box(eyes, alloy, x, r * 1.27, 0.055, r * 2.58, 0.022, 0.571);
  }
  // Offset high-gain antenna with a curved reflector and feed spider.
  tube(rack, steel, 0.768, 1.101, 1.47, 0.062, 1.17);
  const dish = group(rack, 0.768, 1.74, 1.47);
  dish.rotation.z = -0.64;
  dish.rotation.x = 0.53;
  const profile = Array.from(
    { length: 10 },
    (_, i) => new T.Vector2(i * 0.061, 0.0018 * i * i),
  );
  const paint = ceramic.clone();
  paint.side = T.DoubleSide;
  mesh(dish, new T.LatheGeometry(profile, 48), paint);
  mesh(
    dish,
    new T.TorusGeometry(0.55, 0.015, 6, 48),
    steel,
    0,
    0.147,
    0,
  ).rotation.x = pi / 2;
  for (let j = 0; j < 4; j++)
    strut(
      dish,
      steel,
      0.008,
      [0.55 * Math.sin((j * pi) / 2), 0.144, 0.55 * Math.cos((j * pi) / 2)],
      [0, 0.375, 0],
    );
  tube(dish, copper, 0, 0.381, 0, 0.041, 0.082);
  for (let j = 0; j < 2; j++)
    strut(
      rack,
      steel,
      0.008,
      [1.029, 0.54, 1.237 + j * 0.49],
      [1.12, 1.98 + j * 0.4, 1.315 + j * 0.49],
    );
  return weld(rack);
}

export function serviceRover(scene, soil) {
  const rover = group(scene, route, 0, 0);
  rover.userData.recoil = [4, 3, 6];
  const body = chassis();
  rover.add(body);
  const solid = (object, center, half) =>
    scene.userData.colliders.push({
      object,
      center: new T.Vector3(...center),
      half: new T.Vector3(...half),
      label: "Rover",
      maxSpeed: 5,
    });
  solid(body, [0, 0.38, 0], [1.24, 0.78, 2.18]);
  solid(body, [-0.79, 1.78, 1.47], [0.14, 1.32, 0.14]);
  solid(body, [-0.79, 3, 1.47], [0.68, 0.23, 0.25]);
  solid(body, [0.77, 1.63, 1.47], [0.56, 0.55, 0.5]);
  const wheel = wheelTemplate();
  const wheels = [];
  for (const side of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      const w = wheel.clone();
      rover.add(w);
      w.position.set(side * track, 0, i * axle);
      wheels.push(w);
      solid(w, [0, 0, 0], [0.33, 0.81, 0.81]);
    }
  // Each arm terminates at its actual hub. Follow the six samples independently,
  // and fit chassis attitude to the contact plane rather than one noisy vertex.
  const arms = batch(
    rover,
    new T.CylinderGeometry(1, 1, 1, 8),
    steel,
    24,
    () => {},
  );
  const transform = new T.Object3D(),
    up = V(0, 1, 0),
    dir = V(),
    hub = V(),
    mount = V();
  function rod(i, a, b, r) {
    dir.subVectors(b, a);
    transform.scale.set(r, dir.length(), r);
    transform.position.copy(a).lerp(b, 0.5);
    transform.quaternion.setFromUnitVectors(up, dir.normalize());
    transform.updateMatrix();
    arms.setMatrixAt(i, transform.matrix);
  }
  // Kicked particles are ballistic in the nonmoving ground frame. Offsets are
  // evaluated at launch time so particles do not rise and fall with the chassis.
  const dust = batch(
    rover,
    new T.IcosahedronGeometry(0.013),
    soil,
    228,
    () => {},
  );
  dust.castShadow = false;
  const particles = Array.from({ length: 228 }, (_, i) => {
    const seed = (n) =>
      Math.abs(Math.sin(i * 41.397 + n * 53.791) * 4216.131) % 1;
    return {
      side: i % 2 ? 1 : -1,
      offset: (seed(2) - 0.5) * 0.44,
      vy: 0.25 + 0.99 * seed(3),
      vz: 1.13 + 2.04 * seed(4),
      vx: 0.037 + 0.49 * seed(5),
      wait: seed(6) * 2,
      scale: 0.3 + seed(7) * 0.76,
    };
  });
  const grain = new T.Matrix4();
  return (t) => {
    const distance = (t * speed) % 105,
      z = 12 - distance;
    rover.position.z = z;
    let mean = 0,
      pitch = 0,
      roll = 0;
    for (const w of wheels) {
      const p = w.position;
      p.y = ground(route + p.x, z + p.z) + radius;
      w.rotation.x = -distance / radius;
      mean += p.y / 6;
      pitch -= (p.y * p.z) / (4 * axle * axle);
      roll += (p.y * p.x) / (6 * track * track);
    }
    body.position.y = mean + 0.57;
    body.rotation.set(Math.atan(pitch), 0, Math.atan(roll));
    body.updateMatrix();
    let k = 0;
    for (const w of wheels) {
      const p = w.position,
        s = Math.sign(p.x);
      hub.set(s * (track - 0.249), p.y, p.z);
      for (const dz of [-1, 1]) {
        mount
          .set(s * 1.12, 0.096, p.z * 0.704 + dz * 0.46)
          .applyMatrix4(body.matrix);
        rod(k++, hub, mount, 0.062);
        mount
          .set(s * 1.136, 0.45, p.z * 0.71 + dz * 0.48)
          .applyMatrix4(body.matrix);
        rod(k++, hub, mount, 0.028);
      }
    }
    arms.instanceMatrix.needsUpdate = true;
    arms.boundingSphere = null;
    particles.forEach(({ side, offset, vy, vz, vx, wait, scale }, i) => {
      const age = (t + wait) % (vy / 0.81 + 0.28);
      const x = (track + age * vx) * side + offset,
        back = axle + 0.24 + age * vz;
      const earth = ground(
        route + side * track + offset,
        z + axle + 0.24 + age * speed,
      );
      const y = earth + age * (vy - 0.81 * age);
      const size =
        y < ground(route + x, z + back) || age > vy / 0.81 + 0.12 ? 0 : scale;
      grain.makeScale(size, size, size);
      grain.setPosition(x, y, back);
      dust.setMatrixAt(i, grain);
    });
    dust.instanceMatrix.needsUpdate = true;
    dust.boundingSphere = null;
  };
}
