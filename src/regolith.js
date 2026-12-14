import { T, V, mat, mesh, batch, rand } from "./kit";
function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z);
  const hash = (u, v) => {
    let n = Math.imul(u, 1597334677) ^ Math.imul(v, 3812015801);
    n = Math.imul(n ^ (n >>> 15), 2246822519);
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  };
  const u = x - a,
    v = z - b,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v);
  return (
    (hash(a, b) * (1 - s) + hash(a + 1, b) * s) * (1 - t) +
    (hash(a, b + 1) * (1 - s) + hash(a + 1, b + 1) * s) * t
  );
}
export function ground(x, z) {
  const clearing =
    T.MathUtils.smoothstep(Math.hypot(x, z), 100, 305) *
    T.MathUtils.smoothstep(Math.abs(x), 3, 86);
  const distance = Math.hypot((x + 89) * 0.81, z + 81);
  const d =
    distance +
    noise(x * 0.053, z * 0.053) * 6 +
    noise(x * 0.23, z * 0.23) * 1.3 -
    3;
  const bench = (43 - d) / 6.4;
  const pit =
    bench > 0
      ? -3.65 *
        (Math.floor(bench) + T.MathUtils.smoothstep(bench % 1, 0.63, 0.99))
      : 0;
  const rim = Math.exp(-Math.abs(d - 45) * 0.37) * 1.8;
  const hills =
    77 * Math.pow(noise(x * 0.007, z * 0.008), 1.7) +
    24 * noise(x * 0.018, z * 0.018) +
    10 * noise(x * 0.05, z * 0.05) +
    4 * noise(x * 0.132, z * 0.132);
  const rock =
    0.27 * noise(x * 0.18, z * 0.18) + 0.16 * noise(x * 0.51, z * 0.51);
  const track = Math.abs(Math.abs(x + 14.5) - 1.74);
  return (
    clearing * hills +
    pit +
    rim +
    rock -
    0.24 +
    (noise(x * 0.038, z * 0.038) - 0.45) * 0.65 -
    0.12 * Math.exp(-track * 4)
  );
}
function tex(n, repeat) {
  const m = new T.TextureLoader().load("/" + n + ".jpg");
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.repeat.set(repeat, repeat);
  m.anisotropy = 8;
  return m;
}
export function regolith(scene) {
  const stone = mat(0x999999, 0, 0.93);
  const diffuse = tex("diff", 1),
    normal = tex("nor_gl", 1),
    rough = tex("rough", 1);
  diffuse.colorSpace = T.SRGBColorSpace;
  const make = (span, count, cut) => {
    const g = new T.PlaneGeometry(span, span, count, count);
    g.rotateX(-Math.PI / 2);
    const { position: p, uv } = g.attributes,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        h = ground(x, z);
      p.setY(i, h);
      uv.setXY(i, x / 13, z / 13);
      let a = 1.25 + noise(x / 27, z / 27) * 0.55 + noise(x / 3, z / 3) * 0.13;
      if (h < -0.5) a *= 0.85 + 0.17 * Math.cos(h * 1.66);
      if (Math.abs(Math.abs(x + 14.5) - 1.74) < 0.38 && z < 13 && z > -94)
        a *= 0.48;
      colors.push(a, a, a * 1.03);
    }
    if (cut) {
      const indices = [];
      for (let i = 0; i < g.index.count; i += 3) {
        const tri = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)];
        if (
          tri.some(
            (j) => Math.abs(p.getX(j)) > cut || Math.abs(p.getZ(j)) > cut,
          )
        )
          indices.push(...tri);
      }
      g.setIndex(indices);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const soil = mat(0xdedede, 0, 0.97);
    soil.vertexColors = true;
    soil.map = diffuse;
    soil.normalMap = normal;
    soil.normalScale.set(0.85, 0.85);
    soil.roughnessMap = rough;
    soil.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 vec3 fine=texture2D(map,vMapUv).rgb;
 vec3 coarse=texture2D(map,mat2(.19,-.16,.16,.19)*vMapUv).rgb;
 float luminance=dot(mix(fine,coarse,.36),vec3(.27,.58,.15));
 diffuseColor.rgb*=vec3(1.,.988,.972)*luminance;`,
      );
    };
    mesh(scene, g, soil).castShadow = !cut;
  };
  make(300, 640, 0);
  make(1500, 500, 150);
  const geometry = new T.IcosahedronGeometry(1, 1);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, p.getY(i) * (0.65 + noise(x * 6, z * 6) * 0.72));
  }
  geometry.computeVertexNormals();
  stone.flatShading = true;
  batch(scene, geometry, stone, 6200, (o, i, b) => {
    const x = rand() * 270 - 147,
      z = rand() * 210 - 165,
      r = 0.043 + rand() ** 8 * (Math.abs(x) > 65 ? 1.55 : 0.49);
    o.position.set(x, ground(x, z) - r * 0.11, z);
    o.scale.set(r, r * (0.27 + rand() * 0.52), r * 0.77);
    o.rotation.set(0.3 * rand(), 6 * rand(), rand() * 0.3);
    b.setColorAt(i, new T.Color().setScalar(0.12 + 0.82 * rand()));
  });
  return stone;
}
