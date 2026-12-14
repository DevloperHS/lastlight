import { lunarContacts } from "./lunarContacts";
import { regolith } from "./regolith";
import { serviceRover } from "./rover";
import { plant } from "./plant";
import { buildRail } from "./rail";
import { T, group, box, ivory, gold } from "./kit";
import { coils, payload, energized } from "./physics";
export function moon(scene) {
  const soil = regolith(scene);
  plant(scene);
  const pulse = buildRail(scene);
  lunarContacts(scene);
  const pack = group(scene);
  scene.userData.colliders.push({
    object: pack,
    center: new T.Vector3(0, -0.025, 0),
    half: new T.Vector3(1.5, 0.85, 2),
    label: "Payload",
    maxSpeed: 2500,
  });
  for (let i = 0; i < 6; i++)
    box(pack, i % 2 ? ivory : gold, 0, i * 0.29 - 0.75, 0, 3, 0.25, 4);
  const updateRover = serviceRover(scene, soil);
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
    updateRover(t);
  };
}
