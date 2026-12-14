import fs from "node:fs";
import { PNG } from "pngjs";
import {
  angle,
  rings,
  orbit,
  payload,
  release,
  coils,
  energized,
  length,
  slope,
} from "../src/physics.js";
const dir =
  "checks/" +
  fs
    .readdirSync("checks")
    .filter((s) => /^round-\d+$/.test(s))
    .sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)))
    .at(-1);
const lines = ["# Flight checks", ""];
function test(name, pass, n) {
  lines.push("- " + (pass ? "PASS" : "FAIL") + " — " + name + " · " + n);
  if (!pass) process.exitCode = 1;
}
let err = 0,
  late = 0,
  drift = 0;
for (let t = 0.01; t < release; t += 0.01) {
  const v = (payload(t + 0.0001).s - payload(t - 0.0001).s) / 0.0002;
  err = Math.max(
    err,
    Math.abs(v / Math.sqrt(2 * (2420 ** 2 / (2 * length)) * payload(t).s) - 1),
  );
}
test("Speed fit", err < 0.02, (100 * err).toFixed(5) + "%");
test("Escape", payload(release).v > 2380, payload(release).v + " m/s");
for (const s of coils) {
  let frame = 0;
  while (frame < 120 && !energized(s, frame / 60)) frame++;
  late = Math.max(
    late,
    Math.abs(frame - (60 * Math.sqrt(4 * length * s)) / 2420),
  );
}
test("Coil onset", late <= 1.00001, late.toFixed(3) + " frames maximum");
let { y, z, v } = payload(release),
  vy = v * Math.sin(slope);
for (let i = 1; i <= 2400; i++) {
  y += vy * 0.001 - 0.81e-6;
  vy -= 0.00162;
  z -= v * Math.cos(slope) * 0.001;
  const p = payload(release + i * 0.001);
  drift = Math.max(drift, Math.abs(y / p.y - 1), Math.abs(z / p.z - 1));
}
test("Integrated free flight", drift < 0.01, (100 * drift).toFixed(6) + "%");
let last = 0;
for (const [r, tilt] of rings) {
  const period = (2 * Math.PI) / (angle(r, 2) - angle(r, 1));
  test(
    "Period at " + r,
    Math.abs(period / (46 * r ** 1.5) - 1) < 0.0001,
    period.toFixed(3) + " s",
  );
  const radii = Array.from({ length: 720 }, (_, i) =>
    Math.hypot(...orbit(r, tilt, (i * Math.PI) / 360)),
  );
  test("Separate orbital shells", Math.min(...radii) > last, "radius " + r);
  last = Math.max(...radii);
}
for (const name of ["5-sun", "6-transit"]) {
  const {
    width: w,
    height: h,
    data: d,
  } = PNG.sync.read(fs.readFileSync(dir + "/" + name + ".png"));
  const edge = [],
    center = [];
  const mask = PNG.sync.read(
    fs.readFileSync(dir + "/mask" + (name === "5-sun" ? 4 : 5) + ".png"),
  ).data;
  let stars = 0;
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    const r =
      Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) /
      ((0.337 * h) / 2 / Math.tan((26 * Math.PI) / 180));
    const b = d[4 * i + 1];
    if (r > 0.998 && r < 1) edge.push(b);
    if (r < 0.09) center.push(b);
    if ([0, 1, 2].some((k) => mask[4 * i + k] !== d[4 * i + k])) stars++;
  }
  const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)];
  const ratio = median(edge) / median(center);
  if (name === "5-sun")
    test("Solar edge / centre", Math.abs(ratio - 0.3) < 0.06, ratio.toFixed(3));
  test(
    name + " difference from forced star-free control",
    stars === 0,
    stars + " pixels",
  );
}
fs.writeFileSync(dir + "/numbers.md", lines.join("\n") + "\n");
console.log(lines.join("\n"));
