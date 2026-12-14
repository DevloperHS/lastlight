import {
  T,
  V,
  mat,
  mesh,
  box,
  tube,
  group,
  dark,
  alloy,
  ivory,
  pattern,
  rand,
} from "./kit";
import { skin, weld, line, foil, strut } from "./fabrication";

const tiles = mat(0xffffff, 0.24, 0.84);
tiles.map = pattern(1024, 1024, (c) => {
  c.fillStyle = "#080b10";
  c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 51; j++)
    for (let i = -1; i < 48; i++) {
      const x = i * 22 + (j % 2) * 11,
        y = j * 19;
      c.fillStyle = "hsl(218,7%," + (10 + rand() * 10) + "%)";
      c.beginPath();
      for (let k = 0; k < 6; k++)
        c.lineTo(
          x + 11.8 * Math.sin((k * Math.PI) / 3),
          y + 11.8 * Math.cos((k * Math.PI) / 3),
        );
      c.fill();
    }
});
tiles.map.repeat.set(1, 2);
export function stainless() {
  const m = mat(0xbbbcc1, 0.93, 0.26);
  const map = pattern(1024, 2048, (c) => {
    c.fillStyle = "#adb0ae";
    c.fillRect(0, 0, 1024, 2048);
    for (let i = 0; i < 16; i++) {
      const y = i * 128;
      c.fillStyle = "hsl(220,3%," + (60 + rand() * 22) + "%)";
      c.fillRect(0, y, 1024, 128);
      for (let j = 0; j < 95; j++) {
        c.fillStyle = rand() > 0.5 ? "#0000000d" : "#ffffff11";
        c.fillRect(0, y + rand() * 127, 1024, 1);
      }
      c.fillStyle = "#5c5e61";
      c.fillRect(0, y, 1024, 2);
      c.fillRect(64 + rand() * 800, y, 2, 128);
      c.fillStyle = "#cccccc";
      c.fillRect(0, y + 2, 1024, 2);
    }
    for (let i = 0; i < 13500; i++) {
      c.fillStyle = rand() > 0.5 ? "#ffffff10" : "#1522330a";
      c.fillRect(rand() * 1024, rand() * 2048, rand() * 3, rand() * 28);
    }
  });
  m.map = map;
  m.bumpMap = map;
  m.bumpScale = 0.009;
  return m;
}
export function skinStage(o, steel) {
  const shell = group(o);
  mesh(
    shell,
    new T.CylinderGeometry(4.524, 4.524, 26, 64, 1, true, 0.505, 2.51),
    tiles,
    0,
    -9,
    0,
  );
  for (let j = 0; j < 14; j++) {
    const y = -21 + j * 1.87;
    tube(shell, alloy, 0, y, 0, 4.54, 0.024, 4.54, 64);
  }
  for (const s of [-1, 1]) {
    for (const [y, h, w] of [
      [-21.75, 11.6, 4.25],
      [14.1, 6.1, 2.2],
    ]) {
      const fin = new T.Shape();
      fin.moveTo(0, 0);
      fin.lineTo(w * 0.93, h * 0.08);
      fin.lineTo(w, h * 0.39);
      fin.lineTo(0.29, h);
      fin.lineTo(0, h * 0.95);
      const geom = new T.ExtrudeGeometry(fin, {
        depth: 0.36,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      const body = mesh(
        shell,
        geom,
        s === 1 ? tiles : skin,
        s * (y > 0 ? 3.46 : 4.28),
        y,
        -0.85,
      );
      body.scale.x = s;
      body.rotation.y = s * 0.21;
      body.rotation.z = y > 0 ? s * 0.27 : 0;
      for (let i = 0; i < 5; i++) {
        const t = i * 0.16;
        const cross = box(
          body,
          alloy,
          w * (0.46 - t * 0.31),
          h * (0.16 + t),
          0.46,
          w * (0.87 - t * 0.75),
          0.026,
          0.03,
        );
        cross.rotation.z = 0.06;
      }
      for (let j = 0; j < 4; j++)
        tube(body, dark, 0, h * (0.13 + j * 0.245), 0, 0.29, h * 0.205);
    }
    for (let j = 0; j < 4; j++)
      tube(shell, alloy, s * 3.76, 4.9 + j * 2.12, 2.57, 0.19, 1.41);
  }
  const a = -0.67;
  for (let j = 0; j < 3; j++) {
    const x = 4.57 * Math.sin(a + j * 0.045),
      z = 4.57 * Math.cos(a + j * 0.045);
    tube(shell, j === 0 ? dark : alloy, x, -9, z, 0.085, 25);
    for (let k = 0; k < 10; k++)
      tube(shell, dark, x, -20 + k * 2.4, z, 0.11, 0.095);
  }
  for (let j = 0; j < 20; j++) {
    const a = (j * Math.PI) / 10,
      x = Math.sin(a) * 4.46,
      z = Math.cos(a) * 4.46;
    const rib = box(shell, dark, x, -21.18, z, 0.092, 1.54, 0.16);
    rib.rotation.y = a;
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    for (let i = 0; i < 7; i++)
      tube(
        shell,
        alloy,
        2.7 * Math.sin(a),
        -22.58 - i * 0.22,
        2.7 * Math.cos(a),
        0.795 + i * 0.058,
        0.035,
      );
  }
  weld(shell);
}
