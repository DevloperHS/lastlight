import * as T from "three";
export { T };
export const V = (...args) => new T.Vector3(...args);
export function put(parent, m, x = 0, y = 0, z = 0) {
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
export const group = (p, ...v) => put(p, new T.Group(), ...v);
export const mat = (color, metalness = 0.35, roughness = 0.43) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export const basic = (color) => new T.MeshBasicMaterial({ color });
export const alloy = mat(0xb4bcca),
  dark = mat(0x252932),
  ivory = mat(0xe7e5de, 0.16),
  gold = mat(0xcb8541, 0.54),
  radiator = ivory.clone();
const cube = new T.BoxGeometry();
export function mesh(p, g, m, ...v) {
  const o = put(p, new T.Mesh(g, m), ...v);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function box(p, m, x, y, z, w, h, d) {
  const o = mesh(p, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export const tube = (p, m, x, y, z, r, h, b = r, n = 32) =>
  mesh(p, new T.CylinderGeometry(r, b, h, n), m, x, y, z);
export function batch(p, g, m, n, place) {
  const o = put(p, new T.InstancedMesh(g, m, n));
  const tmp = new T.Object3D();
  for (let i = 0; i < n; i++) {
    place(tmp, i, o);
    tmp.updateMatrix();
    o.setMatrixAt(i, tmp.matrix);
  }
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function pattern(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
let seed = 33;
export const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const cell = mat(0xffffff, 0.18, 0.58);
cell.envMapIntensity = 0.23;
if (typeof document !== "undefined")
  cell.map = pattern(1024, 512, (c) => {
    c.fillStyle = "#8996a6";
    c.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 64; x++)
      for (let y = 0; y < 32; y++) {
        c.fillStyle = ["#15233c", "#142445", "#10203a", "#1b2944"][
          Math.floor(rand() * 4)
        ];
        c.fillRect(x * 16, y * 16, 15, 15);
      }
    c.fillStyle = "#c9b481";
    for (let i = 0; i < 1024; i += 128) c.fillRect(i, 0, 3, 512);
    for (let i = 0; i < 512; i += 128) c.fillRect(0, i, 1024, 3);
  });
