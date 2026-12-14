import { T, V } from "./kit.js";

// A convex, irregular punch aligned with the incoming side of the target.
// Reject the interior, retaining the outside slivers of large triangles.
function punch(normal, radius, incoming) {
  const n = normal.clone().normalize();
  const x = V()
    .crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0))
    .normalize();
  const slip = incoming?.clone().normalize().projectOnPlane(n);
  const stretch = 1 + 0.68 * (slip?.lengthSq() ?? 0);
  if (slip?.lengthSq() > 1e-6) x.copy(slip).normalize();
  const y = V().crossVectors(n, x);
  const planes = [
    new T.Plane(n, -radius),
    new T.Plane(n.clone().negate(), -radius * 1.35),
  ];
  for (let i = 0; i < 19; i++) {
    const a = (i * Math.PI * 2) / 19;
    const axis = x
      .clone()
      .multiplyScalar(Math.cos(a) / stretch)
      .addScaledVector(y, Math.sin(a));
    planes.push(
      new T.Plane(
        axis,
        -radius * (0.84 + 0.14 * Math.sin(17 * i) + 0.045 * Math.sin(41 * i)),
      ),
    );
  }
  return planes;
}

// Each new corner carries its barycentric coordinates so welded meshes can
// keep their original normals, texture coordinates and solar finish masks.
function split(triangle, planes) {
  let poly = [
    { p: triangle.a, w: V(1, 0, 0) },
    { p: triangle.b, w: V(0, 1, 0) },
    { p: triangle.c, w: V(0, 0, 1) },
  ];
  const outside = [];
  for (const plane of planes) {
    const keep = [],
      inside = [];
    let a = poly.at(-1),
      da = plane.distanceToPoint(a.p);
    for (const b of poly) {
      const db = plane.distanceToPoint(b.p);
      if (da > 0 !== db > 0) {
        const t = da / (da - db);
        const edge = {
          p: a.p.clone().lerp(b.p, t),
          w: a.w.clone().lerp(b.w, t),
        };
        keep.push(edge);
        inside.push(edge);
      }
      (db > 0 ? keep : inside).push(b);
      a = b;
      da = db;
    }
    if (inside.length < 3) return null;
    for (let j = 2; j < keep.length; j++)
      outside.push(keep[0].w, keep[j - 1].w, keep[j].w);
    poly = inside;
  }
  return outside;
}

function cutGeometry(g, matrix, point, radius, planes, instance) {
  const p = g.attributes.position,
    faces = g.index?.array;
  const size = faces?.length ?? p.count;
  const tri = new T.Triangle(),
    zero = V(),
    closest = V();
  const frame = matrix
    .clone()
    .setPosition(V().setFromMatrixPosition(matrix).sub(point));
  const changes = [];
  // Fine detailing inside the punch is discarded wholesale. Only the
  // boundary needs polygon splitting and interpolation.
  const inner2 = (0.65 * radius) ** 2;
  const inside = [];
  let extra = 0;
  for (let i = 0; i < size; i += 3) {
    const a = faces ? faces[i] : i,
      b = faces ? faces[i + 1] : i + 1,
      c = faces ? faces[i + 2] : i + 2;
    tri.a.fromBufferAttribute(p, a).applyMatrix4(frame);
    tri.b.fromBufferAttribute(p, b).applyMatrix4(frame);
    tri.c.fromBufferAttribute(p, c).applyMatrix4(frame);
    if (
      tri.a.lengthSq() < inner2 &&
      tri.b.lengthSq() < inner2 &&
      tri.c.lengthSq() < inner2
    ) {
      inside.push(i);
      continue;
    }
    if (tri.closestPointToPoint(zero, closest).lengthSq() > 4 * radius * radius)
      continue;
    const corners = split(tri, planes);
    if (!corners) continue;
    changes.push({ i, a, b, c, corners });
    extra += corners.length;
  }
  if (!changes.length && !inside.length) return;
  const result = new T.BufferGeometry();
  const indices = new Uint32Array(size + extra);
  if (faces) indices.set(faces);
  else for (let i = 0; i < size; i++) indices[i] = i;
  for (const { i } of changes) indices.fill(0, i, i + 3);
  for (const i of inside) indices.fill(0, i, i + 3);
  for (let i = 0; i < extra; i++) indices[size + i] = p.count + i;
  result.setIndex(new T.BufferAttribute(indices, 1));
  for (const [key, attr] of Object.entries(g.attributes)) {
    const k = attr.itemSize,
      src = attr.array;
    if (attr.isInstancedBufferAttribute) {
      const i = instance * k;
      result.setAttribute(
        key,
        new T.InstancedBufferAttribute(src.slice(i, i + k), k, attr.normalized),
      );
      continue;
    }
    const data = new src.constructor(src.length + extra * k);
    data.set(src);
    let dst = src.length;
    for (const { a, b, c, corners } of changes)
      for (const w of corners)
        for (let d = 0; d < k; d++)
          data[dst++] =
            w.x * src[k * a + d] + w.y * src[k * b + d] + w.z * src[k * c + d];
    result.setAttribute(key, new T.BufferAttribute(data, k, attr.normalized));
  }
  // Fold exposed edges inward. Matching world-space corners share the
  // same displacement even across separate meshes and UV seams.
  const vertices = result.attributes.position;
  const corner = V(),
    inverse = frame.clone().invert();
  for (let i = p.count; i < vertices.count; i++) {
    corner.fromBufferAttribute(vertices, i).applyMatrix4(frame);
    if (planes.some((plane) => plane.distanceToPoint(corner) > 0.00015))
      continue;
    const noise = Math.sin(corner.x * 23 + corner.y * 17 + corner.z * 29);
    corner.addScaledVector(planes[0].normal, -radius * (0.08 + 0.075 * noise));
    corner.applyMatrix4(inverse);
    vertices.setXYZ(i, corner.x, corner.y, corner.z);
  }
  return result;
}

// The flight scene stays frozen during breakup. Isolate struck instances
// instead of editing their source geometry or the whole orbital fleet.
export function cutSurface(scene, point, normal, radius, incoming) {
  const restore = [];
  function cleanup() {
    while (restore.length) restore.pop()();
  }
  cleanup.count = 0;
  cleanup.fragments = [];
  if (!(radius > 0)) return cleanup;
  const planes = punch(normal, radius, incoming);
  const terrain = new Set(scene.userData.lunarTiles?.map((t) => t.sector));
  const matrix = new T.Matrix4(),
    instance = new T.Matrix4(),
    sphere = new T.Sphere();
  const meshes = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible((m) => {
    if (
      !m.isMesh ||
      !m.geometry.attributes.position ||
      terrain.has(m.geometry) ||
      m.material.transparent ||
      !m.material.depthTest ||
      Array.isArray(m.material) ||
      (m.material.isShaderMaterial && !m.geometry.attributes.finish)
    )
      return;
    meshes.push(m);
  });
  for (const mesh of meshes) {
    const g = mesh.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const count = mesh.isInstancedMesh ? mesh.count : 1;
    for (let i = 0; i < count; i++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i, instance);
        matrix.multiplyMatrices(mesh.matrixWorld, instance);
      } else matrix.copy(mesh.matrixWorld);
      sphere.copy(g.boundingSphere).applyMatrix4(matrix);
      if (sphere.distanceToPoint(point) > radius * 2) continue;
      const cut = cutGeometry(g, matrix, point, radius, planes, i);
      if (!cut) continue;
      cleanup.count++;
      restore.push(() => cut.dispose());
      if (!mesh.isInstancedMesh) {
        // A single-sided hull needs its unlit inner wall visible through
        // a rupture. Reuse the damaged surface with reversed culling.
        if (mesh.material.side === T.FrontSide) {
          const inner = new T.Mesh(
            cut,
            new T.MeshStandardMaterial({
              side: T.BackSide,
              color: 0x292d33,
              roughness: 0.87,
              metalness: 0.12,
            }),
          );
          mesh.add(inner);
          restore.push(() => {
            inner.removeFromParent();
            inner.material.dispose();
          });
        }
        mesh.geometry = cut;
        restore.push(() => {
          mesh.geometry = g;
        });
        continue;
      }
      const original = instance.clone();
      const fragment = new T.InstancedMesh(cut, mesh.material, 1);
      fragment.setMatrixAt(0, original);
      if (mesh.instanceColor)
        fragment.setColorAt(
          0,
          new T.Color().fromBufferAttribute(mesh.instanceColor, i),
        );
      fragment.castShadow = mesh.castShadow;
      fragment.receiveShadow = mesh.receiveShadow;
      fragment.onBeforeRender = mesh.onBeforeRender;
      mesh.add(fragment);
      cleanup.fragments.push({ mesh: fragment, source: mesh, index: i });
      // Retain the original instance order and attributes on restoration.
      mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(0, -1e8, 0));
      mesh.instanceMatrix.needsUpdate = true;
      restore.push(() => {
        fragment.removeFromParent();
        fragment.dispose();
        mesh.setMatrixAt(i, original);
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
  }
  return cleanup;
}
