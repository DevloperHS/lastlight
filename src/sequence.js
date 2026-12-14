import { T, V } from "./kit.js";

const ease = (t, a, b) => T.MathUtils.smootherstep(t, a, b);
const lengths = { intro: 21, assembly: 5.6, extraction: 14.5, grid: 8.5 };
const look = new T.Matrix4();
function compose(cam, eye, focus, fov) {
  cam.position.copy(eye);
  cam.quaternion.setFromRotationMatrix(look.lookAt(eye, focus, V(0, 1, 0)));
  cam.fov = fov;
}
function mixPose(cam, to, amount) {
  cam.position.lerp(to.position, amount);
  cam.quaternion.slerp(to.quaternion, amount);
  cam.fov = T.MathUtils.lerp(cam.fov, to.fov, amount);
}
// Every shot starts at the last rendered camera and lands at the live
// flight pose. Local ship coordinates stay in the same collision frame.
export function sequence(kind, pilot, entry, flight) {
  const from = entry?.clone(),
    duration = lengths[kind];
  const pos = pilot.pos,
    rot = pilot.rotation;
  const local = (x, y, z) => V(x, y, z).applyQuaternion(rot).add(pos);
  let time = 0;
  return (dt, cam) => {
    time = Math.min(time + dt, duration);
    const t = time,
      remaining = duration - t;
    const shot = { kind, t, done: remaining <= 0 };
    if (kind === "intro" && t < 6.4)
      return {
        ...shot,
        launch: true,
        label: "01   /   LIFTOFF     ·     STARSHIP",
      };
    const end = cam.clone();
    flight(end, kind === "assembly");
    const wide = Math.min(1.6, Math.max(1, 1.25 / cam.aspect));
    if (kind === "intro") {
      const s = t - 6.4;
      shot.time = s;
      shot.pad = 1 - ease(s, 0, 1.6);
      shot.label =
        s < 1.5
          ? "01   /   ASCENT     ·     T + 9 MIN"
          : s < 4.8
            ? "02   /   SEPARATION     ·     700 KM"
            : s < 11
              ? "03   /   COLLECTOR 07     ·     DIAGNOSTICS"
              : "04   /   FLIGHT CONTROL     ·     EARTH ORBIT";
      const move = ease(s, 1.8, 12.5);
      const craft = pilot.craft;
      craft.position.copy(V(-16, 8, -55)).lerp(pos, move);
      craft.position.y += 4 * Math.sin(move * Math.PI);
      craft.quaternion.copy(rot);
      craft.rotateZ(-0.32 * (1 - move));
      craft.rotateY(0.48 * (1 - move));
      craft.visible = true;
      const follow = ease(s, 2, 9);
      const eye = V(-6, 6, -2).lerp(
        craft.position.clone().add(V(4, 2.4, 10)),
        follow,
      );
      const focus = V(-23, 5, -64).lerp(craft.position, ease(s, 1, 7));
      compose(cam, eye, focus, (49 - 11 * follow) * wide);
      mixPose(cam, end, ease(s, 9, 14.6));
    } else if (kind === "assembly") {
      const progress = ease(t, 0.45, 4.55);
      shot.label =
        "COLLECTOR 07     /     " +
        (t < 3.6 ? "ASSEMBLY" : "DOCKING SYSTEM READY");
      shot.deploy = progress;
      const arc = Math.sin((Math.PI * t) / duration);
      compose(
        cam,
        local(9 * arc, 3 + 4 * progress, 10 + 13 * progress),
        pos,
        48 * wide,
      );
      mixPose(cam, from, 1 - ease(t, 0, 1.6));
      mixPose(cam, end, ease(t, 3.4, duration));
    } else if (kind === "extraction") {
      shot.label =
        t < 2.4
          ? "BERTH 07     /     DOCKING"
          : t < 7.7
            ? "DYSON ARRAY     /     CHARGING"
            : "EXTRACTOR ONLINE     /     EARTH LINK";
      const u = (Math.pow(22, ease(t, 1, 9.4)) - 1) / 21,
        out = ease(t, 9.7, duration);
      const hub = V(-340, 110, -1510);
      // Swing outward along the clear side of the dock, then ease back
      // along a shorter arc, keeping the collector in frame throughout.
      const eye = hub.clone().add(V(14 + 910 * u, 12 + 315 * u, 42 + 410 * u));
      const focus = hub.clone().add(V(0, 0, -314 * u));
      compose(cam, eye, focus, (49 + 9 * u) * wide);
      mixPose(cam, from, 1 - ease(t, 0, 2.4));
      const pull = (Math.pow(50, 1 - out) - 1) / 49;
      cam.position.lerp(end.position, 1 - pull);
      cam.quaternion.slerp(end.quaternion, out);
      cam.fov = T.MathUtils.lerp(cam.fov, end.fov, out);
    } else {
      shot.label =
        t < 5.8
          ? "EARTH RECEIVER     /     GRID RESTORATION"
          : "EARTH     /     A NEW DAWN";
      const u = ease(t, 0, 5);
      compose(cam, V(20 + 23 * u, 4, 23), V(20, -22, -80), 56 * wide);
      mixPose(cam, from, 1 - ease(t, 0, 2.4));
      mixPose(cam, end, ease(t, 5.9, duration));
    }
    cam.updateProjectionMatrix();
    return shot;
  };
}
