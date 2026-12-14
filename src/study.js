import { T, V } from "./kit";

// Reproducible optical inspection shots. All are actual scene objects.
const views = {
  drone: [0, 1, [1.52, 1.13, 3.25], [0, 0.05, 0], 31],
  stage: [0, 1, [-9, 9, -43], [-21, 7, -63], 38],
  satellite: [0, 3, [31, -6, -115], [33, -10, -132], 36],
  rail: [1, 0.02, [-5.9, 8, 10], [0, 5, -2], 50],
  mine: [1, 3, [-94, 36, -25], [-77, -5, -76], 67],
  factory: [1, 6, [5, 9, 13], [26, 5, -20], 45],
  rover: [1, 10, [-7.4, 4.5, 1], [-14.5, 2.45, -8], 40],
  sun: [2, 3, [0, 0, 0], [0, 0, -1], 47],
  transit: [2, 1.1, [0, 0, 0], [-120, 25, -930], 13],
  hero: [0, 1, [0, 1, 0], [0, 0, -80], 51],
  approach: [1, 0.16, [-9, 11, 24], [1.5, 6.5, -36], 52],
};
export function study(name, cam, pilot, scenes) {
  const [site, seconds, eye, look, fov] = views[name] || views.hero;
  cam.position.set(...eye);
  cam.lookAt(V(...look));
  cam.fov = fov;
  cam.updateProjectionMatrix();
  pilot.craft.visible = name === "drone";
  return { site, seconds };
}
