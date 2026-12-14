// Tuned effective masses (kg), onset of tearing (J), and energy scale for
// a metre of damage. The mass represents the assembly coupled to the hit.
const materials = {
  panel: { mass: 460, yieldJ: 8, scale: 72 },
  hull: { mass: 78000, yieldJ: 170, scale: 630 },
  machine: { mass: 2600, yieldJ: 55, scale: 340 },
  rock: { mass: Infinity, yieldJ: 95, scale: 2200 },
};

function material(label) {
  if (/regolith|crust|rock|terrain|ground/i.test(label)) return "rock";
  if (/panel|solar array|wing|radiator|antenna|shield/i.test(label))
    return "panel";
  if (/stage|bay |hull|engine bell|tank/i.test(label)) return "hull";
  return "machine";
}

export function impactDamage(hit, carrying = false) {
  const kind = material(hit.label);
  const { mass, yieldJ, scale } = materials[kind];
  const reduced = 1 / (1 / (carrying ? 850 : 200) + 1 / mass);
  const n = hit.normal;
  const closing = Math.max(0, hit.speed);
  const tangent = hit.relative.clone().addScaledVector(n, closing);
  const slide = tangent.length();
  const angle = Math.atan2(slide, closing) * (180 / Math.PI);
  // Match restitution and friction in contacts.js. Equal and opposite
  // impulses remove relative slip only up to the Coulomb friction limit.
  const bounce = closing < 0.65 ? 0 : kind === "rock" ? 0.12 : 0.28;
  const friction = kind === "rock" ? 0.56 : 0.21;
  const normalImpulse = reduced * (1 + bounce) * closing;
  const drag = Math.min(reduced * slide, friction * normalImpulse);
  const impulse = n.clone().multiplyScalar(-normalImpulse);
  if (slide) impulse.addScaledVector(tangent, drag / slide);
  const crush = normalImpulse * (1 - bounce) * closing * 0.5;
  const abrasion = drag * (slide - (0.5 * drag) / reduced);
  const energy = crush + abrasion;
  // Most sliding work goes into heating and surface scratches. Reserve
  // full-depth tearing for hits with substantial normal energy.
  const excess = Math.max(0, crush + 0.12 * abrasion - yieldJ);
  const radius = Math.min(8, Math.pow(excess / scale, 0.25));
  const severity = excess / (excess + 3 * scale);
  return { radius, kind, impulse, energy, severity, angle, mass };
}
