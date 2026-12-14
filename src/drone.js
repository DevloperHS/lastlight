import { T, V, put, pattern } from "./kit";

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
    follow = new T.Quaternion(),
    turn = new T.Quaternion(),
    angles = new T.Euler(0, 0, 0, "YXZ");
  let rollRate = 0,
    pitchRate = 0,
    yawRate = 0,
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
  let index = 0,
    shake = 0,
    cooldown = 0;
  const spin = V();
  return {
    craft,
    vel,
    pos,
    rotation,
    aim,
    assist: true,
    impact: null,
    flightPose(cam, nose) {
      cam.position
        .copy(pos)
        .add(
          (nose
            ? V(0, 0.1, -0.82)
            : V(
                2.04 + 0.25 * Math.sin(clock * 0.22),
                2.27 + 0.085 * Math.sin(clock * 0.39),
                7.21,
              )
          ).applyQuaternion(nose ? rotation : follow),
        );
      cam.quaternion.copy(nose ? rotation : follow);
      if (!nose) {
        cam.rotateY(0.079 + 0.012 * Math.sin(clock * 0.22));
        cam.rotateX(-0.032 + Math.sin(clock * 0.39) * 0.002);
        cam.rotateZ(0.018 * Math.sin(clock * 0.23) - 0.024 * rollRate);
      }
    },
    reset() {
      spin.setScalar(0);
      shake = cooldown = 0;
      this.impact = null;
      aim.copy(rotation);
      follow.copy(rotation);
      rollRate = pitchRate = yawRate = 0;
      for (const j of jets) j.life = 0;
    },
    step(dt, keys, cam, nose, site, world, steering) {
      this.impact = null;
      cooldown -= dt;
      const k = (...names) => Number(names.some((n) => keys.has(n)));
      const axis = V(
        k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft"),
        k("Space") - k("ControlLeft", "ControlRight"),
        k("KeyS", "ArrowDown") - k("KeyW", "ArrowUp"),
      ).normalize();
      const roll = k("KeyQ") - k("KeyE");
      const yaw = k("KeyJ") - k("KeyL");
      const pitch = k("KeyK") - k("Comma");
      const fine = keys.has("KeyZ");
      const rate = fine ? 0.25 : 1;
      clock += dt;
      rollRate = T.MathUtils.damp(rollRate, roll * 0.93 * rate, 6, dt);
      pitchRate = T.MathUtils.damp(pitchRate, pitch * 1.15 * rate, 10, dt);
      yawRate = T.MathUtils.damp(yawRate, yaw * 1.35 * rate, 10, dt);
      angles.set(pitchRate * dt, yawRate * dt, rollRate * dt);
      aim.multiply(turn.setFromEuler(angles)).normalize();
      if (spin.lengthSq() > 1e-7) {
        aim.premultiply(
          new T.Quaternion().setFromAxisAngle(
            spin.clone().normalize(),
            spin.length() * dt,
          ),
        );
        spin.multiplyScalar(Math.exp(-5 * dt));
      }
      rotation.slerp(aim, 1 - Math.exp(-11 * dt));
      follow.slerp(rotation, 1 - Math.exp(-9 * dt));
      const accel = axis
        .clone()
        .applyQuaternion(rotation)
        .multiplyScalar(
          (this.drive ?? (site === 2 ? 80 : 5)) * (fine ? 0.2 : 1),
        );
      if (steering) {
        accel.copy(steering);
        if (accel.lengthSq() > 0.004)
          axis
            .copy(accel)
            .applyQuaternion(rotation.clone().invert())
            .normalize();
      }
      if (keys.has("KeyB") && dt > 0) {
        accel
          .copy(vel)
          .multiplyScalar(
            -Math.min(
              1 / dt,
              Math.max(
                this.drive ?? (site === 2 ? 80 : 5),
                this.drive ? vel.length() * 2 : 0,
              ) / Math.max(vel.length(), 1e-9),
            ),
          );
        axis.copy(accel).applyQuaternion(rotation.clone().invert()).normalize();
      }
      if (site === 1 && !this.assist && pos.length() < 700) accel.y -= 1.62;
      // Govern prograde engine input at cruise speed without damping coasting.
      if (!steering && dt > 0 && Number.isFinite(this.speedLimit)) {
        const next = vel.clone().addScaledVector(accel, dt);
        if (next.length() > this.speedLimit)
          accel.copy(next.setLength(this.speedLimit)).sub(vel).divideScalar(dt);
      }
      const hit = world.advance(
        pos,
        vel,
        rotation,
        accel,
        dt,
        this.carrying,
        this.loaded,
      );
      if (hit && hit.speed > 0.24 && cooldown <= 0) {
        this.impact = hit;
        shake = Math.min(0.047, 0.005 * hit.speed);
        spin.addScaledVector(hit.torque, Math.min(2, hit.speed * 0.18));
        cooldown = 0.23;
      }
      craft.position.copy(pos);
      craft.quaternion.copy(rotation);
      craft.visible = !nose;
      if (axis.lengthSq() || roll || yaw)
        for (let s of [-1, 1]) {
          const j = jets[index++ % jets.length];
          j.life = 0.34;
          j.dir.copy(axis).negate();
          j.dir.y -= s * roll;
          j.dir.z += s * yaw;
          j.obj.position.set(s * 0.965, 0, 0).addScaledVector(j.dir, 0.77);
        }
      if (pitch)
        for (let s of [-1, 1]) {
          const j = jets[index++ % jets.length];
          j.life = 0.34;
          j.dir.set(0, s * pitch, 0);
          j.obj.position.set(0, 0.77 * s * pitch, 0.72 * s);
        }
      for (const j of jets) {
        j.obj.visible = (j.life -= dt) > 0;
        if (j.obj.visible) {
          j.obj.position.addScaledVector(j.dir, dt * 6);
          j.obj.scale.setScalar(0.13 + (0.34 - j.life) * 2.8);
          j.obj.material.opacity = j.life ** 2 * 2.4;
        }
      }
      this.flightPose(cam, nose);
      if (world.camera(pos, cam.position) < 1.62) craft.visible = false;
      cam.rotateX(shake * Math.cos(clock * 73));
      cam.rotateZ(shake * 0.7 * Math.sin(clock * 52));
      shake *= Math.exp(-10 * dt);
      return axis.lengthSq() || Math.abs(roll || yaw || pitch);
    },
  };
}
