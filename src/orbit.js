import { stainless, skinStage } from "./hull";
import { T, V, put, group, box, alloy, dark, radiator, gold } from "./kit";
import { weld } from "./fabrication";
import { satellite, solarBlanket } from "./satellite";
import { arrayContacts, stageContacts } from "./orbitContacts";
function stage(p) {
  const o = group(p, -24, 2, -66);
  o.rotation.set(-0.24, 0.17, -0.34);
  o.userData.recoil = [9, 50, 9];
  const steel = stainless();
  skinStage(o, steel);
  stageContacts(p.userData.colliders, o);
  const shuttles = Array.from({ length: 3 }, () => {
    const part = group(o);
    return { part, open: satellite(part, p.userData.colliders) };
  });
  return (t) => {
    // The launch stage has departed by the time the solar array is online.
    o.visible = !(p.userData.campaign && p.userData.online);
    if (!o.visible) return;
    for (let j = 0; j < 3; j++) {
      // Only Collector 07 deploys during the mission. The launch montage
      // in free flight retains its repeating sequence of other vehicles.
      const u = (t + 2 + j * 29) % 87,
        { part, open } = shuttles[j];
      part.visible = !p.userData.campaign && u < 54;
      if (!part.visible) continue;
      part.position.set(u * 2.44, 8.1 + u * 0.09, 7 + u * 0.57);
      part.rotation.set(-0.11, u * 0.019, 0.11 + u * 0.007);
      open(T.MathUtils.smootherstep(u, 5, 18));
    }
    o.position.y = Math.sin(t * 0.098) * 1.14;
    o.rotation.z = -0.39 + 0.032 * Math.sin(t * 0.056);
  };
}
export function earth(scene) {
  scene.userData.colliders ??= [];
  const update = stage(scene);
  const traffic = group(scene);
  const positions = [],
    links = [];
  // Local co-orbiting frame. At this altitude the arc bends down slowly
  // behind the limb. Perspective, not a bent line, sets the vanishing point.
  const tangent = V(-0.055, 0.24, -1).normalize();
  const down = V(0.255, -0.893, -0.445);
  down.addScaledVector(tangent, -tangent.dot(down)).normalize();
  const radius = 7071000;
  for (let i = 0; i < 3599; i++) {
    const a = (i * 133) / radius;
    positions.push(
      V(74, 12, -242)
        .addScaledVector(tangent, radius * Math.sin(a))
        .addScaledVector(down, radius * (1 - Math.cos(a))),
    );
  }
  const pattern = new T.Group();
  const sheet = solarBlanket.clone();
  sheet.roughness = 0.49;
  sheet.map = solarBlanket.map.clone();
  sheet.map.repeat.x = 8;
  const ceramic = radiator.clone();
  ceramic.color.set(0x92979d);
  box(pattern, dark, 0, 0, 0, 4.36, 5.2, 2.3);
  box(pattern, gold, -0.7, 0, 1.26, 2.37, 3.26, 0.29);
  for (const s of [-1, 1]) {
    box(pattern, sheet, s * 18.3, 0, 0, 31.89, 6.68, 0.055);
    for (let i = 0; i < 9; i++)
      box(pattern, alloy, s * (2.29 + i * 4), 0, 0.057, 0.083, 6.81, 0.091);
    for (const y of [-3.38, 3.38])
      box(pattern, alloy, s * 18.2, y, 0, 32, 0.065, 0.07);
    for (let i = 0; i < 3; i++)
      box(
        pattern,
        ceramic,
        0,
        s * (4.14 + i * 3.26),
        0,
        3.9,
        3.14,
        0.08,
      ).rotation.y = 0.56;
  }
  weld(pattern);
  // Transition to a single sheet near the subpixel limit.
  const tmp = new T.Object3D();
  function row(geometry, material, first, end, register = false) {
    const b = put(
      traffic,
      new T.InstancedMesh(geometry, material, end - first),
    );
    for (let i = first; i < end; i++) {
      tmp.position.copy(positions[i]);
      tmp.rotation.set(
        -0.22 + 0.021 * Math.sin(i * 3.1),
        -0.195 + 0.04 * Math.cos(i * 1.6),
        0.18 + 0.023 * Math.sin(0.79 * i),
      );
      tmp.updateMatrix();
      b.setMatrixAt(i - first, tmp.matrix);
      if (register) arrayContacts(scene.userData.colliders, tmp.matrix, i < 48);
    }
  }
  const contacts = scene.userData.colliders;
  const firstArray = contacts.length;
  for (const part of pattern.children)
    row(part.geometry, part.material, 0, 48, part === pattern.children[0]);
  row(new T.BoxGeometry(68.5, 6.78, 0.09), sheet, 48, positions.length, true);
  row(new T.BoxGeometry(3.8, 24, 0.09), ceramic, 48, positions.length);
  // The static contact frames are detached from the render hierarchy.
  // Share the visibility gate so hidden panels cannot block flight or camera.
  for (let i = firstArray; i < contacts.length; i++) contacts[i].gate = traffic;
  const near = group(traffic, 33, -10, -132);
  near.rotation.set(-0.22, -0.36, 0.18);
  satellite(near, scene.userData.colliders)(1);
  links.push(near.position, ...positions.slice(0, 140));
  const line = put(
    traffic,
    new T.Line(
      new T.BufferGeometry().setFromPoints(links),
      new T.LineDashedMaterial({
        color: 0x60e6ff,
        dashSize: 3,
        gapSize: 2,
        depthTest: false,
      }),
    ),
  );
  line.computeLineDistances();
  return (t, hud) => {
    traffic.visible = !scene.userData.campaign;
    near.rotation.x = -0.21 + 0.043 * Math.sin(0.064 * t);
    ceramic.emissive.copy(radiator.emissive);
    update(t);
    line.visible = hud;
  };
}
