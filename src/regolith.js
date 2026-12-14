import { T, mat, mesh, batch } from "./kit.js";

// A local seed keeps the survey site stable when another model gains detail.
let seed = 0x4c524f;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const table = Float32Array.from({ length: 65536 }, rand);
const smooth = T.MathUtils.smoothstep;
function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z);
  const u = x - a,
    v = z - b,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v);
  const row = (b & 255) << 8,
    next = ((b + 1) & 255) << 8;
  const i = a & 255,
    j = (a + 1) & 255;
  return (
    (table[row + i] * (1 - s) + table[row + j] * s) * (1 - t) +
    (table[next + i] * (1 - s) + table[next + j] * s) * t
  );
}

// Spatial bins limit the cost of sampling the same impact profiles for
// terrain generation, debris grounding and the drone's altitude limit.
const bins = new Map(),
  scars = [];
const key = (x, z) => x + z * 4096;
function impact(x, z, r, depth) {
  const scar = { x, z, r, depth };
  scars.push(scar);
  for (
    let a = Math.floor((x - r * 1.9) / 20);
    a <= Math.floor((x + r * 1.9) / 20);
    a++
  )
    for (
      let b = Math.floor((z - r * 1.9) / 20);
      b <= Math.floor((z + r * 1.9) / 20);
      b++
    ) {
      const k = key(a, b);
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k).push(scar);
    }
}
impact(-52, -17, 10.4, 0.27);
impact(-35, -12, 3.75, 0.34);
impact(-24, 8, 2.4, 0.23);
impact(-28, -22, 3.2, 0.28);
impact(12, 8, 2.5, 0.18);
impact(87, -30, 14, 0.31);
impact(-124, 12, 24, 0.23);
impact(-101, -168, 22, 0.28);
impact(-56, -176, 10, 0.33);
for (let i = 0; i < 1300; i++) {
  const span = i < 540 ? 150 : 580;
  const x = (2 * rand() - 1) * span,
    z = (2 * rand() - 1) * span;
  const r = (i < 540 ? 0.85 : 4) + rand() ** 5 * span * 0.055;
  if (Math.abs(x) < 10 + r * 1.7) continue;
  if (x > -44 - r * 1.6 && x < 66 + r * 1.6 && z > -118 - r && z < 12 + r)
    continue;
  if (x > 0 && x < 185 && z < -74 && z > -240) continue;
  if ((x + 89) ** 2 + (z + 81) ** 2 < (60 + r * 1.7) ** 2) continue;
  impact(x, z, r, 0.14 + rand() * 0.18);
}

function impacts(x, z) {
  const group = bins.get(key(Math.floor(x / 20), Math.floor(z / 20)));
  if (!group) return 0;
  let h = 0;
  for (let i = 0; i < group.length; i++) {
    const c = group[i],
      dx = (x - c.x) / c.r,
      dz = (z - c.z) / c.r;
    const d2 = dx * dx + dz * dz;
    if (d2 > 3.4) continue;
    const d = Math.sqrt(d2) * (0.93 + 0.14 * noise(dx * 3.2, dz * 3.2));
    const bowl = -c.depth * (1 - smooth(d, 0.08, 1.01));
    const lip = 0.08 * (1 - smooth(Math.abs(d - 1), 0, d < 1 ? 0.24 : 0.48));
    const apron =
      0.026 *
      noise(x * 0.68, z * 0.68) *
      smooth(d, 0.75, 1.1) *
      (1 - smooth(d, 1.1, 1.72));
    h += c.r * (bowl + lip + apron);
  }
  return h;
}
function pitHeight(x, z) {
  const u = (x + 89) * 0.825,
    v = z + 81;
  if (Math.abs(u) > 56 || Math.abs(v) > 56) return 0;
  const d =
    Math.sqrt(u * u + v * v) +
    6 * (noise(x * 0.046, z * 0.046) - 0.5) +
    1.4 * (noise(x * 0.25, z * 0.25) - 0.5) +
    0.053 * u;
  // Continuous switchback grade, with talus at the foot of each bench.
  const b = Math.max(0, Math.min(6.24, (43 - d) / 6.47));
  const turn = Math.atan2(v, u) / (Math.PI * 2);
  const phase = b + turn,
    level = Math.floor(phase),
    f = phase - level;
  const stair =
    level - turn + smooth(f, 0.52 + 0.19 * noise(x * 0.081, z * 0.081), 0.982);
  const rim =
    (1 - smooth(Math.abs(d - 45), 0.4, 6.3)) *
    (0.9 + 1.54 * noise(x * 0.16, z * 0.16));
  const terraces =
    b + (stair - b) * smooth(b, 0, 0.7) * (1 - smooth(b, 5.65, 6.24));
  return (
    rim -
    3.65 * terraces +
    0.37 * smooth(b, 0, 0.4) * (noise(x * 0.56, z * 0.56) - 0.5)
  );
}

export function ground(x, z) {
  // Height is measured in the tangent frame of the foundry. Match the
  // smaller radius used by the distant Moon, whose centre is at y = -1100.
  const d2 = x * x + z * z;
  if (d2 >= 1098 * 1098) return -1e6;
  const sphere = Math.sqrt(1098 * 1098 - d2) - 1100;
  if (d2 >= 645 * 645) return sphere;
  const distance = Math.sqrt(d2);
  const az = Math.abs(z),
    ax = Math.abs(x);
  const service = 1 - smooth(ax, 5, 11);
  const pad =
    smooth(x, -3, 7) *
    (1 - smooth(x, 162, 208)) *
    smooth(z, -282, -220) *
    (1 - smooth(z, 15, 48));
  const grading = Math.max(
    service,
    (1 - smooth(ax, 28, 40)) * (1 - smooth(az, 91, 112)),
    pad,
  );
  let range = smooth(distance, 127, 317) * smooth(ax, 7, 106);
  range *= 1 - pad;
  const variations = noise(x * 0.038, z * 0.038) - 0.5;
  let h =
    (noise(x * 0.169, z * 0.169) - 0.5) * 0.33 +
    (noise(x * 0.61, z * 0.61) - 0.5) * 0.14;
  h = h * (1 - grading * 0.74) + variations * (1.48 - grading * 1.28) - 0.055;
  if (range > 0) {
    const u = x + 27 * noise(x * 0.012, z * 0.016),
      v = z + 23 * noise(z * 0.009, x * 0.013);
    const massif = noise(u * 0.0064, v * 0.0083);
    const ridge = 1 - Math.abs(noise(u * 0.013, v * 0.013) * 2 - 1);
    // Offset parallel ridges break up the soft outline of the distant highlands.
    const fracture =
      1 - Math.abs(noise((u + v * 0.56) * 0.036, v * 0.021) * 2 - 1);
    h +=
      range *
      (8 +
        93 * massif * massif +
        23 * ridge * ridge +
        (4 + 13 * massif) * fracture * fracture +
        (2 + 5 * ridge) * noise(x * 0.097, z * 0.127));
  }
  h += pitHeight(x, z) + impacts(x, z);
  if (z < 13 && z > -94) {
    const t = Math.abs(Math.abs(x + 14.5) - 1.77);
    h +=
      -0.043 * (1 - smooth(t, 0.21, 0.37)) +
      0.021 * (1 - smooth(Math.abs(t - 0.38), 0, 0.14));
  }
  // Retain the graded yard, photovoltaic field and stepped quarry. Sink
  // the outer foothills into the spherical limb before fading their texture.
  const bend = smooth(distance, 175, 393) * (1 - pad);
  return sphere * bend + h * (1 - smooth(distance, 346, 610));
}
function tex(name) {
  const texture = new T.TextureLoader().load("/" + name + "-lite.jpg");
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 2;
  return texture;
}
function surface() {
  const m = mat(0xe4e2df, 0, 0.99);
  // Blend the outer slope with the lunar albedo already in the framebuffer.
  // Keep opaque draw order and depth testing across adjoining sectors.
  m.blending = T.CustomBlending;
  m.blendSrc = T.SrcAlphaFactor;
  m.blendDst = T.OneMinusSrcAlphaFactor;
  m.vertexColors = true;
  m.map = tex("diff");
  m.map.colorSpace = T.SRGBColorSpace;
  m.normalMap = tex("nor_gl");
  m.normalScale.set(1.06, 1.06);
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "#include <opaque_fragment>\n gl_FragColor.a=1.-smoothstep(360.,660.,poleDistance);",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      vec2 metres=vMapUv*12.;
      // A circular, feathered edge reveals the global lunar albedo. Keep
      // depth writes for the rover, rocks and structures in the foreground.
      float poleDistance=length(metres);
      if(poleDistance>=660.) discard;

      vec2 scaled=mat2(.31,.21,-.21,.31)*vMapUv;
      vec3 fine=texture2D(map,vMapUv).rgb;
      vec3 rough=texture2D(map,scaled+vec2(.48,.7)).rgb;
      // Coarse ejecta streaks remain visible after the close texture mips out.
      vec2 bands=mat2(.128,-.041,.07,.063)*vMapUv;
      vec3 dust=texture2D(map,bands+.04*rough.rg).rgb;
      float reflectance=dot(.53*fine+.27*rough+.20*dust,vec3(.27,.58,.15));
      reflectance*=clamp(.84+1.06*dust.g,.76,1.48);
      float disturbance=abs(metres.x+14.5)-1.77;
      float t=abs(disturbance)+.034*(rough.r-.3);
      float bed=(1.-smoothstep(.25,.36,t))*smoothstep(-94.,-90.,metres.y)*(1.-smoothstep(12.,14.,metres.y));
      float pitch=(metres.y+.055*abs(disturbance))*3.02;
      float tread=(1.-smoothstep(.04,.23,abs(fract(pitch)-.5)))*(1.-smoothstep(.12,.62,fwidth(pitch)));
      float loosened=(1.-smoothstep(.025,.126,abs(t-.38)))*step(-94.,metres.y)*step(metres.y,13.);
      reflectance*=1.-bed*(.22+.38*tread)+.18*loosened;
      diffuseColor.rgb*=reflectance;`,
    );
  };
  return m;
}

// Uneven grid spacing keeps continuous normals across LOD boundaries and
// avoids a fine grid over the distant mountain skyline.
function axis() {
  const a = [0];
  for (
    let x = 0.5;
    x < 690;
    x += Math.min(
      19,
      0.5 + 0.018 * Math.max(0, x - 30) + 0.053 * Math.max(0, x - 137),
    )
  )
    a.push(x);
  return [
    ...a
      .slice(1)
      .reverse()
      .map((v) => -v),
    ...a,
  ];
}
function bedrock(scene) {
  const coords = axis(),
    n = coords.length;
  // Populate final buffers in place. Building a temporary indexed plane
  // would allocate its entire index list twice and recompute unused normals.
  const count = n * n;
  const vertices = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const texcoords = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const attributes = {
    position: new T.BufferAttribute(vertices, 3),
    normal: new T.BufferAttribute(normals, 3),
    uv: new T.BufferAttribute(texcoords, 2),
    color: new T.BufferAttribute(colors, 3),
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const index = j * n + i,
        x = coords[i],
        z = coords[j],
        h = ground(x, z);
      vertices[index * 3] = x;
      vertices[index * 3 + 1] = h;
      vertices[index * 3 + 2] = z;
      texcoords[index * 2] = x / 12;
      texcoords[index * 2 + 1] = z / 12;
      let albedo =
        1.12 +
        0.74 * noise(x * 0.032, z * 0.032) +
        0.32 * noise(x * 0.23, z * 0.23);
      if (h < -0.6 && (x + 89) ** 2 + (z + 81) ** 2 < 3100) {
        albedo *=
          0.79 +
          0.16 * Math.cos(h * 2.1 + noise(x * 0.15, z * 0.19) * 2) +
          0.12 * noise(x * 0.5, z * 0.5);
      }
      if (z < 4 && Math.abs(x) < 6)
        albedo *= 0.86 + 0.12 * noise(x * 0.28, z * 0.23);
      colors[index * 3] = albedo;
    }
  // Dust is darker in small hollows. Evaluate the local concavity on
  // the generated heights, keeping it independent of the sun direction.
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = 3 * (j * n + i),
        y = k + 1;
      const l = i ? 3 : 0,
        r = i < n - 1 ? 3 : 0;
      const b = j ? 3 * n : 0,
        f = j < n - 1 ? 3 * n : 0;
      const dx =
        (vertices[y - l] - vertices[y + r]) /
        (vertices[k + r] - vertices[k - l]);
      const dz =
        (vertices[y - b] - vertices[y + f]) /
        (vertices[k + f + 2] - vertices[k - b + 2]);
      const up = 1 / Math.sqrt(1 + dx * dx + dz * dz);
      normals[k] = dx * up;
      normals[k + 1] = up;
      normals[k + 2] = dz * up;
      let albedo = colors[k] * (0.71 + 0.29 * up);
      if (i >= 3 && j >= 3 && i < n - 3 && j < n - 3) {
        const bowl =
          (vertices[y + 9] +
            vertices[y - 9] +
            vertices[y + 9 * n] +
            vertices[y - 9 * n]) *
            0.25 -
          vertices[y];
        albedo *=
          1 - 0.46 * smooth(bowl / (coords[i + 3] - coords[i]), 0.018, 0.35);
      }
      colors[k] = colors[k + 1] = colors[k + 2] = albedo;
    }
  // Each sector shares the same vertex buffers and seam normals. Only
  // the indices differ, so off-camera terrain is culled before drawing.
  const soil = surface(),
    step = 128;
  for (let j = 0; j < n - 1; j += step)
    for (let i = 0; i < n - 1; i += step) {
      const sector = new T.BufferGeometry();
      for (const name in attributes)
        sector.setAttribute(name, attributes[name]);
      const w = Math.min(step, n - i - 1),
        h = Math.min(step, n - j - 1);
      const tileIndices = new Uint32Array(6 * w * h);
      let low = Infinity,
        high = -Infinity;
      for (let row = 0; row <= h; row++) {
        let offset = row * w * 6;
        for (let col = 0; col <= w; col++) {
          const index = (j + row) * n + i + col;
          if (row < h && col < w) {
            tileIndices[offset++] = index;
            tileIndices[offset++] = index + n;
            tileIndices[offset++] = index + 1;
            tileIndices[offset++] = index + n;
            tileIndices[offset++] = index + n + 1;
            tileIndices[offset++] = index + 1;
          }
          const y = vertices[index * 3 + 1];
          low = Math.min(low, y);
          high = Math.max(high, y);
        }
      }
      sector.setIndex(new T.BufferAttribute(tileIndices, 1));
      sector.boundingBox = new T.Box3(
        new T.Vector3(coords[i], low, coords[j]),
        new T.Vector3(coords[i + w], high, coords[j + h]),
      );
      sector.boundingSphere = sector.boundingBox.getBoundingSphere(
        new T.Sphere(),
      );
      const tile = mesh(scene, sector, soil);
      // At approach distances a metre of regolith is subpixel. A second
      // index buffer reuses the same vertices, normals, UVs and tile bounds.
      const coarse = [];
      for (let y = 0; y < h; y += 4)
        for (let x = 0; x < w; x += 4) {
          const a = (j + y) * n + i + x,
            b = a + Math.min(4, w - x),
            stepY = n * Math.min(4, h - y);
          coarse.push(a, a + stepY, b, b, a + stepY, b + stepY);
        }
      const simple = new T.BufferAttribute(new Uint32Array(coarse), 1),
        fine = sector.index;
      (scene.userData.lunarTiles ??= []).push({ sector, simple, fine });
      tile.castShadow =
        coords[i] < 160 &&
        coords[i + w] > -165 &&
        coords[j] < 125 &&
        coords[j + h] > -177;
    }
  return soil;
}

// Split, partly buried basalt. Each shard has independently cut bedding
// planes. The smallest fragments use only twenty triangles.
function shard(index) {
  const g = new T.IcosahedronGeometry(1, index < 3 ? 2 : 0);
  const p = g.attributes.position;
  const shades = new Float32Array(p.count * 3);
  const top = 0.28 + rand() * 0.49,
    tilt = rand() * 0.62 - 0.31;
  for (let j = 0; j < p.count; j++) {
    let x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j);
    const irregular =
      0.54 +
      0.16 * noise(x * 12 + y * 7, z * 11 - index) +
      0.66 * noise(x * 3 + index * 4, z * 2.6 + 1.6 * y);
    x *= irregular;
    z *= irregular;
    y *= irregular;
    y = Math.min(y, top + tilt * x - z * 0.19);
    shades.fill(0.17 + 0.89 * smooth(y, -0.12, 0.43), j * 3, j * 3 + 3);
    p.setXYZ(j, x + y * 0.18, y, z + x * 0.19);
  }
  g.setAttribute("color", new T.BufferAttribute(shades, 3));
  g.computeVertexNormals();
  return g;
}
export function regolith(scene) {
  const soil = bedrock(scene);
  const rocks = mat(0xaaa8a4, 0, 0.96);
  rocks.flatShading = true;
  rocks.vertexColors = true;
  const stone = rocks.clone();
  stone.map = soil.map;
  stone.normalMap = soil.normalMap;
  stone.normalScale.set(0.72, 0.72);
  stone.color.set(0xffffff);
  stone.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.rgb *= vec3(dot(texture2D(map, vMapUv).rgb, vec3(.36,.54,.10)));",
    );
  };
  const rubble = [];
  const color = new T.Color();
  for (let family = 0; family < 8; family++) {
    const large = family < 3;
    const shards = batch(
      scene,
      shard(family),
      large ? stone : rocks,
      large ? 245 : 760,
      (o, i, b) => {
        let x, z;
        if (!large && i % 3 === 1 && rubble.length) {
          const anchor = rubble[(i + family * 17) % rubble.length];
          x = anchor.x + (rand() - 0.5) * anchor.r * 4;
          z = anchor.z + (rand() - 0.5) * anchor.r * 4;
        } else if (i % 3 === 0) {
          const c = scars[i % (scars.length - 1)],
            a = rand() * Math.PI * 2,
            r = c.r * (1.06 + rand() * 0.51);
          x = c.x + Math.cos(a) * r;
          z = c.z + Math.sin(a) * r;
        } else {
          x = rand() * 245 - 144;
          z = rand() * 190 - 150;
          if (!large && i % 4 === 1) {
            x = rand() * 52 - 37;
            z = rand() * 88 - 65;
          }
        }
        // Scars extend beyond the local detail cap. Keep their fragments
        // inside the rendered cap even when viewed against the limb.
        const distance = Math.hypot(x, z);
        if (distance > 475) {
          const scale = (295 + 175 * noise(x, z)) / distance;
          x *= scale;
          z *= scale;
        }
        const corridor =
          Math.abs(x) < 6 ||
          Math.abs(x + 14.5) < 2.55 ||
          (x > 10 && x < 65 && z < 6);
        const r =
          (large ? 0.16 + rand() ** 4 * 1.36 : 0.022 + rand() ** 6 * 0.19) *
          (corridor ? 0.19 : 1);
        if (large && r > 0.68) rubble.push({ x, z, r });
        o.position.set(x, ground(x, z) - r * 0.16, z);
        o.scale.set(r, r * (0.42 + 0.63 * rand()), r * (0.35 + 0.71 * rand()));
        o.rotation.set(0.21 * rand(), 6.28 * rand(), 0.34 * rand());
        b.setColorAt(i, color.setScalar(0.19 + 0.57 * rand()));
      },
    );
    if (large) shards.userData.solid = "Rock";
    else shards.castShadow = false;
  }
  return mat(0x898680, 0, 0.96);
}
