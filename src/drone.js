import { T, V, put, pattern } from "./kit";
import { ground } from "./regolith";
import { inspectionCraft } from "./fabrication";
export function drone() {
  const craft = new T.Group();
  inspectionCraft(craft);
  const vapor = pattern(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#f6fdff");
    g.addColorStop(0.32, "#adcde378");
    g.addColorStop(1, "#8194a400");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const aim = new T.Quaternion(),
    follow = new T.Quaternion();
  let rollRate = 0,
    clock = 0;
  const vel = V(),
    pos = V(),
    rotation = new T.Quaternion();
  const jets = Array.from({ length: 50 }, () => {
    const m = new T.SpriteMaterial({
      map: vapor,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    });
    const obj = put(craft, new T.Sprite(m));
    obj.visible = false;
    return { obj, life: 0, dir: V() };
  });
  let index = 0;
  return {
    craft,
    vel,
    pos,
    rotation,
    aim,
    reset() {
      aim.copy(rotation);
      follow.copy(rotation);
      rollRate = 0;
      for (const j of jets) j.life = 0;
    },
    step(dt, keys, cam, nose, site) {
      const k = (...names) => Number(names.some((n) => keys.has(n)));
      const axis = V(
        k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"),
        k("Space") - k("ControlLeft", "ControlRight"),
        k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp"),
      ).normalize();
      const roll = k("KeyQ") - k("KeyE");
      clock += dt;
      rollRate = T.MathUtils.damp(rollRate, roll * 0.93, 6, dt);
      aim
        .multiply(
          new T.Quaternion().setFromAxisAngle(V(0, 0, 1), rollRate * dt),
        )
        .normalize();
      rotation.slerp(aim, 1 - Math.exp(-11 * dt));
      follow.slerp(rotation, 1 - Math.exp(-9 * dt));
      const accel = axis
        .clone()
        .applyQuaternion(rotation)
        .multiplyScalar(site === 2 ? 80 : 5);
      pos.addScaledVector(vel, dt).addScaledVector(accel, 0.5 * dt * dt);
      vel.addScaledVector(accel, dt);
      const floor = site === 1 ? ground(pos.x, pos.z) + 1.24 : 0;
      if (site === 1 && pos.y < floor) {
        pos.y = floor;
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
          j.obj.position.set(s * 0.965, 0, 0).addScaledVector(j.dir, 0.77);
        }
      for (const j of jets) {
        j.obj.visible = (j.life -= dt) > 0;
        if (j.obj.visible) {
          j.obj.position.addScaledVector(j.dir, dt * 6);
          j.obj.scale.setScalar(0.13 + (0.34 - j.life) * 2.8);
          j.obj.material.opacity = j.life ** 2 * 2.4;
        }
      }
      cam.position
        .copy(pos)
        .add(
          (nose
            ? V(0, 0.1, -0.82)
            : V(
                1.21 + 0.25 * Math.sin(clock * 0.22),
                2.52 + 0.085 * Math.sin(clock * 0.39),
                7.75,
              )
          ).applyQuaternion(nose ? rotation : follow),
        );
      cam.quaternion.copy(nose ? rotation : follow);
      if (!nose) {
        cam.rotateY(0.079 + 0.012 * Math.sin(clock * 0.22));
        cam.rotateX(-0.032 + Math.sin(clock * 0.39) * 0.002);
        cam.rotateZ(0.018 * Math.sin(clock * 0.23) - 0.024 * rollRate);
      }
      return axis.lengthSq() || Math.abs(roll);
    },
  };
}
