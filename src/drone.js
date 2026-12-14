import {
  T,
  V,
  group,
  mesh,
  box,
  tube,
  ivory,
  dark,
  gold,
  alloy,
  basic,
  put,
} from "./kit";
export function drone() {
  const craft = new T.Group();
  box(craft, dark, 0, 0, 0, 1.05, 0.57, 1.4);
  box(craft, ivory, 0, 0.3, 0, 1, 0.12, 1.21);
  for (let s of [-1, 1]) {
    box(craft, alloy, s * 0.74, 0, 0, 0.62, 0.13, 0.25);
    box(craft, gold, s * 0.51, 0, 0, 0.14, 0.46, 1.22);
    box(craft, ivory, s, 0, 0, 0.32, 0.4, 1.06);
    for (let j of [-1, 1])
      tube(craft, dark, s, 0, j * 0.62, 0.11, 0.24, 0.18).rotation.x = 1.57;
    box(craft, basic(0xa3f9ff), s * 0.37, 0.12, 0.71, 0.14, 0.04, 0.04);
  }
  tube(craft, alloy, 0, 0, 0.72, 0.28, 0.24, 0.21).rotation.x = 1.57;
  tube(craft, dark, 0, 0, 0.853, 0.18, 0.05).rotation.x = 1.57;
  const vel = V(),
    pos = V(),
    rotation = new T.Quaternion();
  const jets = Array.from({ length: 50 }, () => {
    const m = basic(0xbad8ef);
    m.transparent = true;
    m.depthWrite = false;
    const obj = mesh(craft, new T.IcosahedronGeometry(1), m);
    obj.visible = obj.castShadow = false;
    return { obj, life: 0, dir: V() };
  });
  let index = 0;
  return {
    craft,
    vel,
    pos,
    rotation,
    step(dt, keys, cam, nose, site) {
      const k = (...names) => Number(names.some((n) => keys.has(n)));
      const axis = V(
        k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"),
        k("Space") - k("ControlLeft", "ControlRight"),
        k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp"),
      ).normalize();
      const roll = k("KeyQ") - k("KeyE");
      rotation.multiply(
        new T.Quaternion().setFromAxisAngle(V(0, 0, 1), roll * dt),
      );
      const accel = axis
        .clone()
        .applyQuaternion(rotation)
        .multiplyScalar(site === 2 ? 80 : 5);
      pos.addScaledVector(vel, dt).addScaledVector(accel, 0.5 * dt * dt);
      vel.addScaledVector(accel, dt);
      if (site === 1 && pos.y < 1.5) {
        pos.y = 1.5;
        vel.y = Math.max(0, vel.y);
      }
      craft.position.copy(pos);
      craft.quaternion.copy(rotation);
      craft.visible = !nose;
      if (axis.lengthSq() || roll)
        for (let s of [-1, 1]) {
          const j = jets[index++ % jets.length];
          j.life = 0.34;
          j.dir.copy(axis).negate();
          j.dir.y -= s * roll;
          j.obj.position.set(s, 0, 0).addScaledVector(j.dir, 0.59);
        }
      for (const j of jets) {
        j.obj.visible = (j.life -= dt) > 0;
        if (j.obj.visible) {
          j.obj.position.addScaledVector(j.dir, dt * 4);
          j.obj.scale.setScalar(0.06 + (0.34 - j.life) * 0.76);
          j.obj.material.opacity = j.life * 0.34;
        }
      }
      cam.position
        .copy(pos)
        .add(
          (nose ? V(0, 0.1, -0.82) : V(0, 1.55, 5)).applyQuaternion(rotation),
        );
      cam.quaternion.copy(rotation);
      return axis.lengthSq() || Math.abs(roll);
    },
  };
}
