import { T, V, group, put } from "./kit";

// Project the length of each incandescent fragment into the image plane.
// End-on fragments are points, transverse ones leave a short exposure trail.
const vertexShader = `
  uniform float clock;
  attribute vec3 flight;
  attribute vec4 emission;
  varying vec2 p;
  varying vec3 light;
  void main() {
    float age = clock - emission.x;
    float t = clamp(age / emission.y, 0., 1.);
    vec3 v = mat3(modelViewMatrix) * flight;
    vec4 center = modelViewMatrix * vec4(flight * age, 1.);
    vec2 projected = v.xy - center.xy * v.z / min(-.05, center.z);
    float speed = length(projected);
    vec2 axis = speed > .001 ? projected / speed : vec2(1.,0.);
    float spark = step(0., emission.w);
    float size = emission.z * mix(.5 + 1.65 * t, 1. - .6 * t, spark);
    // Keep debris passing beside the lens from streaking across the view.
    float tail = spark * min(max(0.,-center.z)*.055, speed * min(.014, max(0., age)));
    p = position.xy * 2.;
    center.xy += axis * (p.x * size + (p.x-1.) * tail)
               + vec2(-axis.y,axis.x) * p.y * size;
    gl_Position = projectionMatrix * center;
    // Lens flare is an optical overlay. Only physical fragments depth-test.
    if(emission.z > 4.) gl_Position.z = -.99 * gl_Position.w;
    float hot = clamp(1. - t * 1.8, 0., 1.);
    light = vec3(1., .065 + .79 * hot * hot, .012 + .65 * pow(hot, 5.))
            * abs(emission.w) * step(0., age) * (1.-t) * (1.-t);
  }
`;
const fragmentShader = `
  varying vec2 p;
  varying vec3 light;
  void main() {
    float r = dot(p,p);
    float falloff = max(0., 1.-r);
    gl_FragColor = vec4(light * falloff * falloff / (1. + 12.*r), 1.);
  }
`;

function ejecta(root) {
  const geometry = new T.InstancedBufferGeometry();
  const plane = new T.PlaneGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute("position", plane.attributes.position);
  const velocities = [],
    emissions = [];
  function emit(v, delay, duration, radius, radiance) {
    velocities.push(v.x, v.y, v.z);
    emissions.push(delay, duration, radius, radiance);
  }
  // A brief white flash and expanding vapour, then separate vent jets.
  emit(V(), 0, 0.24, 5.2, -14);
  emit(V(), 0, 0.46, 8, -1.15);
  const rand = Math.random;
  for (let i = 0; i < 12; i++) {
    const axis = V().randomDirection();
    axis.y = Math.abs(axis.y) * 0.8;
    axis.normalize().multiplyScalar(3 + rand() * 9);
    const delay = rand() * 0.13;
    for (let j = 0; j < 10; j++) {
      const v = V()
        .randomDirection()
        .addScaledVector(axis, 0.25 + j * 0.085);
      emit(
        v,
        delay + rand() * 0.06,
        0.23 + rand() * 0.32,
        0.27 + rand() * 0.58,
        -1.7,
      );
    }
    for (let j = 0; j < 62; j++) {
      const v = V()
        .randomDirection()
        .multiplyScalar(rand() * 6)
        .addScaledVector(axis, 0.28 + rand() * 1.6);
      emit(
        v,
        delay + rand() * 0.11,
        0.42 + rand() * 2.25,
        0.009 + rand() * 0.032,
        3 + rand() * 7,
      );
    }
  }
  geometry.instanceCount = emissions.length / 4;
  for (const [key, data, size] of [
    ["flight", velocities, 3],
    ["emission", emissions, 4],
  ]) {
    geometry.setAttribute(
      key,
      new T.InstancedBufferAttribute(new Float32Array(data), size),
    );
  }
  const clock = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    vertexShader,
    fragmentShader,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  put(root, new T.Mesh(geometry, material)).frustumCulled = false;
  return clock;
}

export function createBreakup(scene) {
  const root = group(scene);
  root.visible = false;
  const clock = ejecta(root);
  const material = new T.MeshStandardMaterial({
    roughness: 0.32,
    metalness: 0.65,
    emissive: 0xff5617,
  });
  const shards = put(
    root,
    new T.InstancedMesh(new T.BoxGeometry(), material, 122),
  );
  shards.frustumCulled = false;
  const rand = Math.random;
  const parts = Array.from({ length: shards.count }, (_, i) => {
    const size = i < 9 ? 0.32 + rand() * 0.41 : 0.025 + rand() ** 3 * 0.23;
    const v = V()
      .randomDirection()
      .multiplyScalar((0.45 + rand()) / Math.sqrt(size));
    v.y = Math.abs(v.y);
    const shape = new T.Object3D();
    shape.scale.set(
      size,
      size * (0.09 + rand() * 0.62),
      size * (i % 5 ? 0.035 : 0.38),
    );
    shards.setColorAt(
      i,
      new T.Color([0xa0a7aa, 0x202a40, 0xb27632, 0xdadbd9][i % 4]),
    );
    return { v, shape, spin: 2 + rand() * 11 };
  });
  const origin = V(),
    drift = V(),
    up = V(0, 1, 0),
    outward = V();
  function clear() {
    root.visible = false;
  }
  function update(t) {
    if (t >= 3) return clear();
    root.position.copy(origin).addScaledVector(drift, t);
    clock.value = t;
    material.emissiveIntensity = 2.4 * Math.exp(-6 * t);
    parts.forEach(({ v, shape, spin }, i) => {
      shape.position.copy(v).multiplyScalar(t + 0.05);
      shape.rotation.set(i + spin * t, i * 0.72 + t * 2, spin - t * spin * 0.4);
      shape.updateMatrix();
      shards.setMatrixAt(i, shape.matrix);
    });
    shards.instanceMatrix.needsUpdate = true;
  }
  function start(position, velocity, normal, severity = 0.5) {
    root.scale.setScalar(0.52 + 0.58 * Math.sqrt(severity));
    origin.copy(position);
    drift.copy(velocity).clampLength(0, 0.87);
    if (normal) outward.copy(normal);
    else outward.copy(drift).negate();
    if (outward.lengthSq() < 0.0001) outward.copy(up);
    root.quaternion.setFromUnitVectors(up, outward.normalize());
    root.rotateY(rand() * Math.PI * 2);
    root.visible = true;
    update(0);
  }
  return { start, update, clear };
}
