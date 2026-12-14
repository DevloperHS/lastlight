import { T, V } from "./kit";
import { coils, slope } from "./physics";

// Shapes share a rigid reference frame wherever possible. The collider list
// outlives the individual source meshes, which are merged before rendering.
function solid(scene, object, center, half, label) {
  (scene.userData.colliders ??= []).push({
    object,
    center,
    half,
    label,
    static: true,
  });
}

function frame(position, rotation) {
  const object = new T.Object3D();
  object.position.copy(position);
  object.quaternion.copy(rotation);
  object.updateMatrixWorld();
  return object;
}

function bounds(scene, geometry, matrix, label) {
  const position = V(),
    rotation = new T.Quaternion(),
    scale = V();
  matrix.decompose(position, rotation, scale);
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const half = box.getSize(V()).multiply(scale).multiplyScalar(0.5);
  const center = box.getCenter(V()).multiply(scale);
  // Omit small fixings and gravel. Leave long thin stays and panels solid.
  if (Math.max(half.x, half.y, half.z) < 0.38) return;
  if (geometry.type === "CylinderGeometry" && half.x > 0.8) {
    // Intersect the flight path with overlapping radial slabs to avoid
    // projecting square corners into the aisles between round vessels.
    for (let i = 0; i < 4; i++) {
      const turn = new T.Quaternion().setFromAxisAngle(
        V(0, 1, 0),
        (i * Math.PI) / 4,
      );
      const pose = frame(position, rotation.clone().multiply(turn));
      solid(scene, pose, V(), V(half.x * 0.93, half.y, half.z * 0.385), label);
    }
    return;
  }
  solid(scene, frame(position, rotation), center, half, label);
}

export function beforeMerge(scene, root, label) {
  root.updateWorldMatrix(true, true);
  root.traverse((part) => {
    if (!part.isMesh) return;
    const geometry = part.geometry;
    // A torus or bent pipe would introduce a large false solid inside it.
    if (geometry.type === "BoxGeometry" || geometry.type === "CylinderGeometry")
      bounds(scene, geometry, part.matrixWorld, label);
  });
}

export function lunarContacts(scene) {
  const matrix = new T.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse((mesh) => {
    if (!mesh.isInstancedMesh || !mesh.userData.solid) return;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      bounds(
        scene,
        mesh.geometry,
        matrix.premultiply(mesh.matrixWorld),
        mesh.userData.solid,
      );
    }
  });

  // Keep the visible openings between stations and through each collar.
  const origin = V(0, 6, 0);
  const tilt = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), slope);
  const rail = frame(origin, tilt);
  const sides = 16;
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) * 2 * Math.PI) / sides;
    const q = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
    const radial = frame(origin, tilt.clone().multiply(q));
    for (const [index, distance] of coils.entries()) {
      const outer = index < 15 ? 2.84 : 2.68;
      const inner = 2.06;
      solid(
        scene,
        radial,
        V((inner + outer) / 2, 0, -distance),
        V(
          (outer - inner) / 2,
          outer * Math.tan(Math.PI / sides),
          index < 15 ? 0.61 : 0.51,
        ),
        "Rail collar",
      );
    }
  }
  for (const distance of coils) {
    for (const side of [-1, 1])
      solid(
        scene,
        rail,
        V(side * 3.07, -1.04, -distance),
        V(0.49, 1.81, 0.73),
        "Rail support",
      );
    solid(
      scene,
      rail,
      V(0, -2.93, -distance),
      V(3.76, 0.26, 0.605),
      "Rail support",
    );
  }
}
