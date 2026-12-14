export const length = 2000,
  exit = 2420,
  a = exit ** 2 / (2 * length),
  release = exit / a,
  slope = 0.065;
export function payload(t) {
  const u = Math.min(t, release),
    free = t - u;
  const s = 0.5 * a * u * u + free * exit;
  return {
    s,
    v: u * a,
    z: -s * Math.cos(slope),
    y: 6 + s * Math.sin(slope) - 0.81 * free ** 2,
  };
}
export const coils = Array.from({ length: 201 }, (_, i) => 10 * i);
export const energized = (s, t) =>
  payload(t).s >= s && payload(Math.max(0, t - 0.065)).s <= s;
export const rings = [
  [1, -0.18],
  [1.32, 0.13],
  [1.73, 0.32],
];
export const angle = (r, t) => (2 * Math.PI * t) / (46 * r ** 1.5);
export function orbit(r, tilt, phase) {
  const x = r * Math.cos(phase),
    y = r * Math.sin(phase);
  return [
    x * Math.cos(tilt) - 0.24 * y * Math.sin(tilt),
    x * Math.sin(tilt) + 0.24 * y * Math.cos(tilt),
    Math.sqrt(1 - 0.24 ** 2) * y,
  ];
}
