import {
  T,
  V,
  group,
  mesh,
  box,
  tube,
  mat,
  basic,
  batch,
  pattern,
  dark,
  alloy,
} from "./kit";
import { weld, line, amber } from "./fabrication";
import { coils, slope } from "./physics";
import { beforeMerge } from "./lunarContacts";

const web = mat(0x666767, 0.53, 0.62);
const insulation = mat(0x211f1c, 0.18, 0.71);
const cover = mat(0xd3cfc2, 0.43, 0.55);
// Recessed fasteners, fretting near the panel edges and streaks in the finish.
cover.map = pattern(512, 512, (c) => {
  let seed = 718;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.fillStyle = "#e1dfda";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    c.fillStyle = random() > 0.5 ? "#1714080f" : "#ffffff42";
    c.fillRect(
      random() * 512,
      random() * 512,
      random() * 3,
      random() ** 6 * 30 + 1,
    );
  }
  for (let k = 0; k < 4; k++) {
    c.translate(512, 0);
    c.rotate(Math.PI / 2);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = "#362e2406";
      c.fillRect(0, i, 512, random() ** 3 * 6);
    }
    c.fillStyle = "#504d48";
    c.fillRect(0, 0, 512, 4);
    for (let x = 32; x < 512; x += 64) {
      c.fillStyle = "#ffffff";
      c.fillRect(x, 17, 6, 7);
      c.fillStyle = "#393935";
      c.fillRect(x, 15, 6, 6);
    }
  }
});

function beam(root, m, a, b, w, d = w) {
  const start = V(...a),
    end = V(...b);
  const member = box(
    root,
    m,
    ...start.clone().lerp(end, 0.5).toArray(),
    w,
    start.distanceTo(end),
    d,
  );
  member.quaternion.setFromUnitVectors(V(0, 1, 0), end.sub(start).normalize());
}

function repeat(rail, assembly, count) {
  for (const part of weld(assembly).children) {
    batch(rail, part.geometry, part.material, count, (o, i, instances) => {
      o.position.z = -coils[i];
      const tint = 0.84 + 0.16 * Math.cos(i * 2.47);
      instances.setColorAt(i, new T.Color(tint, tint, tint));
    });
  }
}

function markers(rail, count) {
  const paint = mat(0xffffff, 0.27, 0.68);
  paint.map = pattern(512, count * 128, (c) => {
    c.fillStyle = "#302e2b";
    c.fillRect(0, 0, 512, count * 128);
    for (let i = 0; i < count; i++) {
      const y = (count - i - 1) * 128;
      c.fillStyle = "#d7d4ca";
      c.font = "bold 89px monospace";
      c.fillText("LM " + String(i + 1).padStart(3, "0"), 25, y + 95);
      c.fillStyle = "#c69c48";
      c.fillRect(420, y + 20, 33, 88);
      c.fillRect(464, y + 20, 8, 88);
    }
  });
  const decals = group(rail);
  for (let i = 0; i < count; i++) {
    const face = new T.PlaneGeometry(0.69, 0.1725);
    const uv = face.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setY(j, (uv.getY(j) + i) / count);
    mesh(decals, face, paint, -3.18, -0.095, 0.814 - coils[i]);
    mesh(decals, face, paint, -3.602, -0.095, -coils[i]).rotation.y =
      -Math.PI / 2;
  }
  weld(decals);
}

function collars(rail) {
  // Flat-sided annular shells. The inside edge stays clear for the animated strip.
  const profile = [
    [2.17, -0.51],
    [2.68, -0.51],
    [2.68, 0.51],
    [2.17, 0.51],
    [2.17, -0.51],
  ];
  const shell = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    24,
  );
  shell.rotateX(Math.PI / 2);
  const base = new T.Group();
  mesh(base, shell, web);
  for (const s of [-1, 1]) {
    box(base, web, 3 * s, -1.09, 0, 0.81, 3.46, 1.17);
    box(base, cover, 3.15 * s, -0.29, 0, 0.66, 1.37, 1.43);
    beam(base, web, [2.9 * s, 1.09, 0], [3.67 * s, -2.15, 0], 0.28, 0.69);
  }
  box(base, web, 0, -2.93, 0, 7.52, 0.52, 1.21);
  repeat(rail, base, coils.length);
  const panels = new T.Group();
  box(panels, web, -3.535, -0.095, 0, 0.128, 0.212, 0.743);
  for (let i = 0; i < 24; i++) {
    const spoke = group(panels);
    spoke.rotation.z = ((i + 0.5) * Math.PI) / 12;
    box(spoke, i % 6 === 2 ? web : cover, 2.73, 0, 0, 0.19, 0.684, 1.04);
    box(spoke, dark, 2.45, 0, 0.528, 0.47, 0.62, 0.04);
    box(spoke, i % 4 === 1 ? web : cover, 2.49, 0, 0.565, 0.37, 0.588, 0.047);
    for (const s of [-1, 1]) {
      box(spoke, alloy, 2.83, 0, s * 0.39, 0.06, 0.751, 0.064);
      box(spoke, web, 2.407, s * 0.194, 0.599, 0.065, 0.065, 0.038);
    }
    if (i % 3 === 0) {
      box(spoke, web, 2.89, 0, 0, 0.118, 0.29, 1.2);
      box(spoke, alloy, 2.88, 0, 0.614, 0.26, 0.31, 0.047);
    }
  }
  for (const s of [-1, 1]) {
    const x = 3.18 * s;
    box(panels, dark, x, -1.34, 0.605, 0.734, 1.06, 0.074);
    for (let n = 0; n < 10; n++)
      box(panels, web, x, -1 - n * 0.085, 0.69, 0.62, 0.032, 0.151);
    box(panels, cover, x, -0.26, 0.752, 0.827, 1.12, 0.108);
    box(panels, amber, x, 0.167, 0.811, 0.8, 0.071, 0.02);
    for (let n = 0; n < 3; n++) {
      const z = 0.46 - n * 0.36;
      line(
        panels,
        n === 1 ? web : insulation,
        0.048,
        [x + s * 0.18, -0.55, z],
        [x + s * 0.647, -0.63, z],
        [x + s * 0.781, -1.68, z],
        [x + s * 0.584, -2.24, z],
      );
    }
    for (let n = 0; n < 5; n++) {
      const z = -2 * n;
      box(panels, web, s * 3.44, -2.67, z, 0.14, 1.12, 0.129);
      beam(
        panels,
        alloy,
        [s * 3.44, -3.11, z],
        [s * 3.44, -2.21, z - 2],
        0.072,
      );
    }
  }
  repeat(rail, panels, 15);
  markers(rail, 15);
}

function viaduct(scene, rail) {
  const structure = group(rail);
  for (const s of [-1, 1]) {
    box(structure, web, s * 3, -2.72, -1000, 0.24, 1.13, 2003);
    for (const y of [-3.23, -2.2])
      box(structure, alloy, s * 3, y, -1000, 1.46, 0.118, 2003);
    for (let i = 0; i < 4; i++) {
      const x = s * (3.17 + 0.146 * i);
      tube(
        structure,
        i === 1 ? web : insulation,
        x,
        -2,
        -999,
        0.068,
        2001,
        0.068,
        8,
      ).rotation.x = Math.PI / 2;
    }
  }
  beforeMerge(scene, structure, "Rail deck");
  weld(structure);
  const piers = group(scene);
  for (let i = 0; i < coils.length; i += 2) {
    const y = 6 + coils[i] * Math.sin(slope) - 3.21;
    const z = -coils[i] * Math.cos(slope) - 0.21;
    box(piers, web, 0, y - 0.26, z, 7.72, 0.52, 1.62);
    for (const s of [-1, 1]) {
      beam(piers, web, [3.61 * s, -1, z], [2.5 * s, y, z], 0.76, 1.15);
      box(piers, cover, s * 3.61, -0.27, z, 2.5, 1.55, 3.65);
      if (i < 20) {
        for (const face of [-1, 1]) {
          box(piers, web, s * 3.61, 0.535, z + face * 0.65, 1.914, 0.138, 0.52);
          for (let j = -2; j <= 2; j++)
            tube(
              piers,
              alloy,
              s * 3.61 + j * 0.393,
              0.683,
              z + face * 0.65,
              0.066,
              0.19,
              0.066,
              6,
            );
        }
      }
    }
    const bays = Math.ceil(y / 10);
    for (let j = 0; j < bays; j++) {
      const a = 3.4 - j / bays,
        b = 3.4 - (j + 1) / bays;
      beam(
        piers,
        web,
        [a, (y * j) / bays, z],
        [-b, (y * (j + 1)) / bays, z],
        0.37,
        0.52,
      );
      if (j) box(piers, web, 0, (y * j) / bays, z, 2 * a, 0.27, 0.7);
    }
  }
  beforeMerge(scene, piers, "Rail pier");
  weld(piers);
}

export function buildRail(scene) {
  const rail = group(scene, 0, 6, 0);
  rail.rotation.x = slope;
  viaduct(scene, rail);
  collars(rail);
  const strip = new T.TorusGeometry(2.13, 0.079, 4, 32);
  return batch(
    rail,
    strip,
    basic(0xffffff),
    coils.length,
    (o, i) => (o.position.z = -coils[i]),
  );
}
