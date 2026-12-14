import { refinery } from "./factory";
import { group, box, mat, alloy } from "./kit";
import { strut } from "./fabrication";
const graphite = mat(0x404349, 0.54, 0.55);
const weathered = mat(0x968b75, 0.38, 0.6);
function truss(p, x, y, z, length, h, width) {
  const rack = group(p, x, y, z);
  const n = Math.ceil(length / 2.6);
  for (let side of [-1, 1]) {
    const v = (side * width) / 2;
    for (let j = 0; j <= 1; j++)
      box(rack, graphite, length / 2, h * j, v, length, 0.12, 0.12);
    for (let k = 0; k < n; k++)
      strut(
        rack,
        weathered,
        0.073,
        [(k * length) / n, (k % 2) * h, v],
        [((k + 1) * length) / n, (1 - (k % 2)) * h, v],
      );
  }
  for (let k = 0; k <= n; k++)
    box(rack, alloy, (k * length) / n, 0, 0, 0.11, 0.09, width);
  return rack;
}
export function plant(scene) {
  refinery(scene, truss);
}
