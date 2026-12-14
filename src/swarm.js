import { T, V, group, put } from "./kit";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rings, angle, orbit } from "./physics";
import { solarGeometry } from "./sky";

// Mask 0 is a photovoltaic blanket, 1 a bright equipment mount, 2 a radiator.
// Keep the gaps between blankets open even on the instanced orbital shells.
function collector(near) {
  const sections = [];
  // Form tight boxes around each mechanical assembly in collector space.
  // A single enclosing box would block the empty corners of the cross.
  const shapes = [];
  let bounds;
  function assembly(label) {
    bounds = new T.Box3();
    shapes.push({ label, bounds });
  }
  function plate(x, y, z, w, h, d, mask = 1, twist = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateZ(twist).translate(x, y, z);
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
    g.setAttribute(
      "finish",
      new T.BufferAttribute(
        new Float32Array(g.attributes.position.count).fill(mask),
        1,
      ),
    );
    sections.push(g);
  }
  assembly("Collector bus");
  plate(0, 0, 0, 4.5, 5.8, 4.2);
  plate(0.46, 0.17, 1.8, 2.85, 3.96, 1.73);
  const n = near ? 8 : 3;
  const step = 32 / n;
  for (const s of [-1, 1]) {
    assembly("Collector wing");
    plate(18 * s, 0, 0, 32, 0.32, 0.37);
    for (let i = 0; i < n; i++) {
      const x = s * (2.65 + (i + 0.5) * step);
      plate(x, 0, -0.35, step - (near ? 0.26 : 0.78), 6.48, 0.12, 0);
      if (near) {
        for (const edge of [-1, 1]) {
          plate(x, edge * 3.25, -0.35, step - 0.22, 0.11, 0.21);
          plate(x + edge * (step / 2 - 0.18), 0, -0.35, 0.095, 6.4, 0.22);
        }
        plate(x + 0.5 * step, 0, 0, 0.53, 0.76, 0.41);
      }
    }
    assembly("Collector radiator");
    plate(0.45 * s, s * 6.4, 0, 1.37, 7.1, 3.1, 2);
    plate(0.45 * s, s * 9.8, 0, 2.64, 0.36, 3.3, 2);
    if (near) {
      plate(1.72 * s, 6.8 * s, 0.4, 0.18, 7.3, 0.15);
      plate(1.22 * s, 10.58 * s, 0.4, 2.13, 0.26, 0.3);
      plate(0, s * 4.4, 0.21, 0.16, 4.38, 0.18, 1, -0.73);
      for (let k = 0; k < 4; k++) {
        plate(0.46 * s, (3.5 + k * 1.65) * s, 0.1, 1.71, 0.14, 3.42);
      }
      assembly("Collector mount");
      plate(2.54 * s, 0.49, 0, 0.65, 2.1, 2.52);
    }
  }
  if (near) {
    assembly("Collector mast");
    plate(-2.28, 5.82, 0.3, 0.14, 7.9, 0.14);
    assembly("Collector antenna");
    plate(-2.28, 9.6, 0.3, 1.19, 0.88, 0.87);
    plate(-2.28, 10.48, 0.3, 2.4, 0.18, 1.7);
    assembly("Collector mast");
    plate(0.35, -11.7, 0, 0.12, 4.7, 0.15);
    assembly("Collector antenna");
    plate(0.35, -13.3, 0, 2.9, 0.13, 0.15);
  }
  if (!near) {
    const g = new T.PlaneGeometry(2, 2);
    g.setAttribute(
      "finish",
      new T.BufferAttribute(new Float32Array(4).fill(3), 1),
    );
    sections.push(g);
  }
  return { geometry: mergeGeometries(sections), shapes };
}

// Evaluate reflections at each bus, with a different polished facet clocking
// on each vehicle. The sky is drawn without depth so each fragment checks
// its own line of sight to the moving limb.
const material = new T.ShaderMaterial({
  uniforms: { screenSize: { value: new T.Vector2() } },
  vertexShader: /* glsl */ `
    uniform vec2 screenSize;
    attribute float finish;
    attribute float clocking;
    varying vec3 ray;
    varying vec3 spot;
    varying vec3 radiance;
    ${solarGeometry}
    void main(){
      mat4 body=modelMatrix*instanceMatrix;
      vec3 centre=body[3].xyz;
      vec3 world=(body*vec4(position,1.)).xyz;
      ray=world-cameraPosition;
      vec3 l=normalize(starCentre-centre);
      vec3 view=normalize(cameraPosition-centre);
      vec3 n=normalize(mat3(body)*normal);
      vec3 mount=normalize(mat3(body)*vec3(cos(clocking),sin(clocking),.85));
      float alignment=max(0.,dot(reflect(-l,mount),view));
      float phase=.5+.5*dot(view,l);
      float lit=max(0.,dot(n,l));
      float flash=pow(alignment,125.)*6.;
      vec3 metal=vec3(.98,.94,.85)*(.041+.135*lit+flash);
      vec3 film=vec3(.31,.44,.72)*(.012+.052*lit);
      vec3 cooling=vec3(.86,.9,.92)*(.058+.25*lit);
      radiance=(finish<.5?film:(finish<1.5?metal:cooling))*(.22+.78*phase);
      spot=vec3(0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      if(finish>2.5){
        spot=vec3(position.xy,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(centre,1.);
        vec2 offset=position.xy*.0043*gl_Position.w/projectionMatrix[1][1];
        ray=centre-cameraPosition+vec3(offset,0.)*mat3(viewMatrix);
        gl_Position.xy+=position.xy*vec2(screenSize.y/screenSize.x,1.)*.0043*gl_Position.w;
        gl_Position.z-=.000005*gl_Position.w;
        radiance=vec3(.87,.93,1.)*(.16+.33*phase+flash);
      }
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 ray;
    varying vec3 spot;
    varying vec3 radiance;
    ${solarGeometry}
    void main(){
      vec3 centre=(starCentre-cameraPosition)/starRadius;
      vec2 hit=solarRay(normalize(ray),centre);
      bool onDisc=hit.x>0. && hit.y<1.;
      if(dot(centre,centre)<=1.) discard;
      if(onDisc && length(ray)>starRadius*(hit.x-sqrt(max(0.,1.-hit.y)))) discard;
      if(spot.z>.5){
        if(onDisc) discard;
        gl_FragColor=vec4(radiance*exp(-3.1*dot(spot.xy,spot.xy)),1.);
        return;
      }
      gl_FragColor=vec4(onDisc?vec3(.00017):radiance,1.);
    }
  `,
});

function fleet(parent, { geometry, shapes }, count, colliders) {
  const clock = new Float32Array(count);
  for (let i = 0; i < count; i++) clock[i] = i * 2.399963;
  geometry.setAttribute("clocking", new T.InstancedBufferAttribute(clock, 1));
  const mesh = put(parent, new T.InstancedMesh(geometry, material, count));
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (renderer) =>
    renderer.getDrawingBufferSize(material.uniforms.screenSize.value);
  // Standalone transform proxies follow the same matrices as the GPU.
  const proxies = Array.from({ length: count }, (_, index) => {
    const object = new T.Object3D();
    object.userData.instance = { mesh, index };
    object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
    for (const { label, bounds } of shapes) {
      colliders.push({
        object,
        gate: mesh,
        label,
        center: bounds.getCenter(V()),
        half: bounds.getSize(V()).multiplyScalar(0.5),
      });
    }
    return object;
  });
  return {
    mesh,
    place(i, matrix) {
      mesh.setMatrixAt(i, matrix);
      proxies[i].matrixWorld.multiplyMatrices(mesh.matrixWorld, matrix);
    },
  };
}

export function swarm(scene) {
  const colliders = (scene.userData.colliders ??= []);
  const centre = group(scene, 0, 0, -3000);
  const shells = rings.map(([r, tilt], j) => {
    const count = 179 + j * 37;
    return {
      r,
      tilt,
      count,
      ...fleet(centre, collector(false), count, colliders),
    };
  });
  const close = fleet(scene, collector(true), 1, colliders);
  const body = new T.Object3D(),
    tangent = V(),
    normal = V(),
    north = V();
  return (t) => {
    close.mesh.visible = !scene.userData.campaign;
    body.position.set(-197 + 92 * (t % 20), 39 - 20 * (t % 20), -930);
    body.rotation.set(0.14, -0.18, -0.31 + 0.014 * Math.sin(0.8 * t));
    body.scale.setScalar(1);
    body.updateMatrix();
    close.mesh.updateWorldMatrix(true, false);
    close.place(0, body.matrix);
    close.mesh.instanceMatrix.needsUpdate = true;
    for (const { r, tilt, mesh, count, place } of shells) {
      mesh.updateWorldMatrix(true, false);
      const offset = angle(r, t);
      north
        .set(...orbit(1, tilt, 0))
        .cross(V(...orbit(1, tilt, Math.PI / 2)))
        .normalize();
      for (let i = 0; i < count; i++) {
        // Fixed slot offsets within each orbital plane preserve the period.
        const seed = i * 137.51 + r * 8;
        const f = offset + ((i + 0.14 * Math.sin(seed)) * 2 * Math.PI) / count;
        body.position.set(...orbit(r, tilt, f)).multiplyScalar(1190);
        normal.copy(body.position).normalize().negate();
        tangent.crossVectors(north, normal);
        body.matrix.makeBasis(tangent, north, normal);
        body.quaternion.setFromRotationMatrix(body.matrix);
        body.rotateZ(0.16 * Math.sin(seed * 3.9) + 0.07 * Math.cos(f + seed));
        body.rotateY(0.063 * Math.sin(seed + f));
        body.scale.setScalar(0.268 + 0.043 * Math.sin(seed * 7.7));
        body.updateMatrix();
        place(i, body.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
