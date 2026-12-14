import { T, V, cell, group } from "./kit.js";

// Bay coordinates in metres. Feed lines are bonded to the panel backs and
// truss rails. The activation wave is a diagnostic view of their power flow.
const flowVertex = `
  attribute vec3 circuit;
  varying vec3 link;
  void main() {
    link=circuit;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`;
const flowFragment = `
  uniform float clock,age;
  varying vec3 link;
  void main(){
    float station=link.x, height=link.y;
    float start=2.10+station*1.73;
    float online=smoothstep(start,start+.15,age);
    float spark=exp(-pow(abs(age-start)*6.,2.));
    // Short packets move from the panel tips to their junctions. Their
    // combined fronts then travel down the bus toward the central converter.
    float front=age-4.05-(1.-station)*1.45-(1.-height)*.72;
    float running=online*smoothstep(-.10,.12,age-4.05-station*1.25-(1.-height)*.72);
    float pulse=pow(.5+.5*cos(6.283185*front/.94),7.);
    float surge=exp(-pow(abs(front-1.47)*5.,2.));
    float current=running*(.32+8.*pulse+14.*surge);
    float edge=.04+.04*cos(clock*3.);
    vec3 light=vec3(.014,.018,.023);
    if(link.z<.5){
      light+=online*(.19+spark*3.)*vec3(.13,.76,1.);
      light+=current*vec3(1.,.56,.14);
    }else if(link.z<1.5){
      light+=online*(.44+spark*6.)*vec3(.12,.69,1.);
      light+=current*1.9*vec3(1.,.65,.18);
    }else if(link.z<2.5){
      light+=mix(vec3(.04,1.6,2.5)*(1.+edge*9.),vec3(.3,2.,.8),online);
    }else{
      float flux=smoothstep(6.9,7.9,age);
      light+=(online*.17+spark)*vec3(.32,.9,1.);
      light+=flux*(5.+2.*cos(7.*front))*vec3(1.,.82,.44);
    }
    gl_FragColor=vec4(light,1.);
  }`;

const sides = [-1, 1];
const black = 0x343943,
  silver = 0xbabec0,
  copper = 0xbc853e,
  porcelain = 0xe2ded0;
const radius = 540,
  pitch = 16.35,
  count = 16;

// A visualisation of incident flux, with the propagation slowed down so a
// pilot can follow the energy all the way from the Sun to the converter.
// One instanced strip per wing, plus the collimated downlink. All travel
// happens on the GPU. No per-frame particle arrays or point lights.
function extraction(root, uniforms) {
  const origins = [],
    ends = [],
    timing = [];
  const centre = V(0, 0, -3000).sub(root.position);
  uniforms.localSun = { value: centre };
  function ray(from, to, start, duration, strength) {
    origins.push(...from.toArray());
    ends.push(...to.toArray());
    timing.push(start, duration, strength);
  }
  for (let i = -count; i <= count; i++) {
    if (!i) continue;
    const a = (i * pitch) / radius;
    const x = radius * Math.sin(a);
    const y = radius * (1 - Math.cos(a));
    for (const sign of sides) {
      const spread = Math.sin(32.1 * i + sign * 4.21);
      // Land at the collector tip on the sunward side of each wing.
      const tip = V(
        x - sign * Math.sin(a) * 37.49,
        y + sign * Math.cos(a) * 37.49,
        -0.43,
      );
      const normal = tip.clone().sub(centre);
      normal.x += 1.58 * x + 38 * spread;
      normal.y += sign * (440 + 140 * spread);
      const from = normal.setLength(958.2).add(centre);
      const delay = (Math.abs(i) / count) * 1.25;
      ray(
        from,
        tip,
        2.4 + delay + spread * 0.19,
        1.65 - spread * 0.19,
        i % 2 ? 0.43 : 0.93,
      );
    }
  }
  // Aim directly at the receiver in the terrestrial orbital frame.
  ray(V(0, 0, 2.28), V(-6991, -4299, 61940).sub(root.position), 7.68, 15, 2);
  const geometry = new T.InstancedBufferGeometry();
  // Subdivide for near-plane clipping and for a stable apparent beam width
  // when the eye is moving almost along the axis of the outgoing line.
  const strip = new T.PlaneGeometry(2, 1, 1, 48);
  geometry.index = strip.index;
  geometry.setAttribute("position", strip.attributes.position);
  geometry.setAttribute("uv", strip.attributes.uv);
  for (const [name, values] of Object.entries({
    origin: origins,
    tip: ends,
    schedule: timing,
  }))
    geometry.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(values), 3),
    );
  geometry.instanceCount = timing.length / 3;
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      attribute vec3 origin, tip, schedule;
      varying vec3 cycle;
      varying vec2 st;
      varying vec3 point;
      varying vec3 eye;
      void main(){
        cycle=schedule;
        st=vec2(position.x,uv.y);
        point=mix(origin,tip,uv.y);
        eye=cameraPosition-modelMatrix[3].xyz;
        vec3 side=cross(tip-origin,eye-point);
        side*=inversesqrt(max(.0001,dot(side,side)));
        bool outflow=schedule.z>1.;
        float distanceToEye=length(eye-point);
        float width=outflow ? 6.5 : mix(6.5,2.4,uv.y);
        width=max(width,distanceToEye*(outflow ? .0025 : .0035));
        width=min(width,distanceToEye*.12);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point+side*position.x*width,1.);
      }`,
    fragmentShader: `
      uniform float age;
      uniform vec3 localSun;
      varying vec3 cycle;
      varying vec2 st;
      varying vec3 point;
      varying vec3 eye;
      void main(){
        bool outflow=cycle.z>1.;
        float u=st.y, w=abs(st.x);
        float elapsed=age-cycle.x-cycle.y*u;
        if(elapsed<0.)discard;
        // Sky geometry writes no depth. Mask far-side flux during a flyby.
        vec3 radial=eye-localSun;
        vec3 path=point-eye;
        vec3 nearest=radial+path*clamp(-dot(radial,path)/max(.001,dot(path,path)),0.,1.);
        if(dot(nearest,nearest)<957.9*957.9)discard;
        float period=outflow ? .67 : 1.11+.12*sin(cycle.x*7.);
        float phase=fract(elapsed/period);
        float tail=exp(-phase*9.);
        float head=exp(-pow(min(phase,1.-phase)*28.,2.));
        float spark=tail*1.4+head*3.;
        float focus=pow(1.-w,3.);
        float core=exp(-w*w*140.);
        float aura=exp(-w*w*6.)*(1.-w);
        float edge=exp(-pow(abs(w-.19)*8.,2.));
        float gain=min(1.,cycle.z)*smoothstep(0.,.022,elapsed)
          *smoothstep(2.,22.,length(path));
        float contact=outflow?0.:smoothstep(.95,1.,u);
        vec3 warm=vec3(1.,.42,.065);
        vec3 cold=vec3(.17,.67,1.);
        vec3 colour=outflow?cold:warm;
        // A warm low-exposure edge preserves filament contrast even when
        // projected directly against the brightest part of the solar disc.
        vec3 light=colour*(.22+.35*focus+.69*spark);
        light+=vec3(1.,.97,.87)*core*(1.6+4.*spark+contact);
        float opacity=.62*core+.46*edge+.19*aura+.35*aura*spark;
        gl_FragColor=vec4(light,clamp(opacity*gain,0.,1.));
      }`,
  });
  material.forceSinglePass = true;
  const rays = new T.Mesh(geometry, material);
  rays.frustumCulled = false;
  rays.renderOrder = 1;
  root.add(rays);
  return rays;
}

function busGeometry(target, uniforms) {
  const batches = [[], [], [], []],
    pose = new T.Object3D(),
    anchor = new T.Matrix4();
  function local(frame) {
    frame.updateMatrix();
    anchor.copy(frame.matrix);
  }
  function part(x, y, z, w, h, d, finish = black, angle = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, angle);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    const type = Array.isArray(finish) ? 2 : finish === cell ? 1 : 0;
    batches[type].push([
      new T.Matrix4().multiplyMatrices(anchor, pose.matrix),
      finish,
    ]);
  }
  // Cylindrical pivots and socket heads share a single indexed mesh.
  function barrel(x, y, z, r, length, finish, facing = true) {
    pose.position.set(x, y, z);
    pose.rotation.set(facing ? Math.PI / 2 : 0, 0, 0);
    pose.scale.set(r, length, r);
    pose.updateMatrix();
    batches[3].push([
      new T.Matrix4().multiplyMatrices(anchor, pose.matrix),
      finish,
    ]);
  }
  function finish() {
    for (const [type, items] of batches.entries()) {
      if (!items.length) continue;
      const geometry =
        type === 3 ? new T.CylinderGeometry(1, 1, 1, 8) : new T.BoxGeometry();
      if (type === 2)
        geometry.setAttribute(
          "circuit",
          new T.InstancedBufferAttribute(
            new Float32Array(items.flatMap((item) => item[1])),
            3,
          ),
        );
      const material =
        type === 2
          ? new T.ShaderMaterial({
              uniforms,
              vertexShader: flowVertex,
              fragmentShader: flowFragment,
            })
          : new T.MeshStandardMaterial({
              map: type === 1 ? cell.map : null,
              color: 0xffffff,
              metalness: type === 1 ? 0.32 : 0.68,
              roughness: type === 1 ? 0.29 : 0.49,
              emissive: type === 1 ? 0x070d1c : 0x000000,
            });
      if (type === 0 || type === 3) {
        // The camera sees the shadow face. Approximate warm interreflection
        // from neighbouring gold blankets, confined to dock hardware.
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <emissivemap_fragment>",
            `
            #include <emissivemap_fragment>
            // Local imperfections on the shadow side of brushed sheet.
            vec3 grain=fract(vDockGrain);
            grain+=dot(grain,grain.yzx+31.32);
            float fleck=fract((grain.x+grain.y)*grain.z);
            float fade=1.-smoothstep(.6,2.,length(fwidth(vDockGrain)));
            totalEmissiveRadiance+=diffuseColor.rgb*vec3(.145,.121,.099)*
              (.4+.6*abs(normal.z))*(1.+.31*fade*(fleck-.5));
            `,
          );
          shader.vertexShader =
            "varying vec3 vDockGrain;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `
             #include <begin_vertex>
             vDockGrain=(instanceMatrix*vec4(position,1.)).xyz*vec3(3.,22.,7.);
            `,
            );
          shader.fragmentShader =
            "varying vec3 vDockGrain;\n" + shader.fragmentShader;
        };
      }
      const mesh = new T.InstancedMesh(geometry, material, items.length);
      const color = new T.Color();
      items.forEach(([matrix, finish], i) => {
        mesh.setMatrixAt(i, matrix);
        if (type === 0 || type === 3) mesh.setColorAt(i, color.setHex(finish));
      });
      target.add(mesh);
    }
  }
  return { part, barrel, local, finish };
}

export function dock(scene) {
  const root = group(scene, -340, 110, -1510);
  root.visible = false;
  const uniforms = { clock: { value: 0 }, age: { value: -1 } };
  const rays = extraction(root, uniforms);
  const fixed = busGeometry(root, uniforms),
    add = fixed.part;
  const contacts = (scene.userData.colliders ??= []);
  function solid(object, x, y, z, w, h, d, label = "Collector") {
    contacts.push({
      object,
      center: V(x, y, z),
      half: V(w / 2, h / 2, d / 2),
      label,
    });
  }
  for (let i = -count; i <= count; i++) {
    const a = (i * pitch) / radius;
    const frame = group(
      root,
      radius * Math.sin(a),
      radius * (1 - Math.cos(a)),
      0,
    );
    frame.rotation.z = a;
    fixed.local(frame);
    const u = Math.abs(i) / count;
    // Service trunk with exposed diagonals running through each cradle.
    for (const s of sides) {
      const y = 5.44 * s;
      solid(frame, 0, y, 0, pitch, 1.65, 2.5, "Power rail");
      add(0, y, 0, pitch, 1.4, 1.3, black);
      for (const edge of sides)
        add(0, y + 0.65 * edge, 0.86, pitch, 0.17, 0.34, silver);
      for (let j = 0; j < 12; j++) {
        const x = ((j - 5.5) * pitch) / 12;
        add(x, y, 0.87, 1.84, 0.14, 0.19, copper, j % 2 ? 0.7 : -0.7);
        add(x, y, 1.16, pitch / 12 - 0.015, 0.56, 0.12, [
          Math.abs(i + x / pitch) / count,
          0,
          1,
        ]);
      }
      add(s * 5.55, 0, 0, 1.3, 10.7, 1.6, silver);
      add(s * 5.55, 0, 0.86, 0.85, 9.9, 0.22, black);
      solid(frame, s * 5.55, 0, 0, 1.4, 10.7, 2.4, "Docking frame");
      if (Math.abs(i) <= 3) {
        // Twin actuator rods, expansion joints and octagonal lock collars.
        const x = s * 5.55,
          low = i % 2 ? -0.63 : 0.17;
        for (const off of [-0.23, 0.23]) {
          fixed.barrel(x + off, 0, 1.09, 0.084, 8.16, porcelain, false);
          fixed.barrel(x + off, low, 1.09, 0.155, 2.61, copper, false);
        }
        for (const pos of [-3.96, low - 1.3, low + 1.3, 3.96]) {
          add(x, pos, 1.23, 0.89, 0.24, 0.34, silver);
          fixed.barrel(x, pos, 1.47, 0.114, 0.23, black);
        }
        // Cable bundles step around each clamp and into their service box.
        for (let k = 0; k < 3; k++) {
          const off = k * 0.12;
          add(
            s * (6.47 + off),
            0.52,
            1.12,
            0.078,
            6.1,
            0.08,
            k === 1 ? copper : black,
          );
          add(
            s * (6.21 + off),
            -2.76,
            1.12,
            0.079,
            0.75,
            0.08,
            k === 1 ? copper : black,
            -s * 0.78,
          );
        }
        add(s * 6.58, 3.74, 0.67, 1.07, 1.42, 0.98, black);
        add(s * 6.57, 3.75, 1.23, 0.89, 1.18, 0.17, silver);
        add(s * 6.59, 3.85, 1.36, 0.65, 0.48, 0.12, copper);
        for (const dy of [-0.34, -0.47])
          add(s * 6.59, 3.75 + dy, 1.36, 0.58, 0.058, 0.12, black);
      }
      if (i !== 0) {
        add(0, s * 8, 0, 1.5, 5.8, 1.35, copper);
        add(0, s * 24, -0.7, 0.82, 31, 1.05, silver);
        solid(frame, 0, s * 24, -0.1, 11.8, 31, 1.5);
        for (let j = 0; j < 8; j++) {
          const row = s * (10.68 + j * 3.83);
          add(0, row, -0.22, 11.8, 3.81, 0.17, black);
          for (const side of sides) {
            add(side * 3.03, row, 0.01, 5.57, 3.62, 0.13, cell);
            add(side * 5.87, row, 0, 0.1, 3.77, 0.22, silver);
            add(
              side * 3.04,
              row + 1.84,
              0.1,
              5.6,
              0.065,
              0.15,
              j % 2 ? silver : copper,
            );
          }
          add(0, row, 0.18, 0.62, 3.75, 0.1, [u, (j + 1) / 8, 0]);
          if (Math.abs(i) <= 3) {
            for (const side of sides) {
              // Narrow ties and diagonal heel braces on the first bays.
              add(side * 3.03, row, 0.12, 0.054, 3.72, 0.065, porcelain);
              if (j === 0) {
                add(
                  side * 3.21,
                  s * 9.36,
                  0.41,
                  4.67,
                  0.13,
                  0.15,
                  silver,
                  side * s * 0.51,
                );
                fixed.barrel(side * 4.94, s * 10.38, 0.43, 0.215, 0.35, black);
              }
            }
          }
        }
        add(0, s * 8.22, 0.3, 9.8, 1.05, 0.38, silver);
        add(0, s * 7.47, 0.78, 0.64, 2.66, 0.12, [u, 0.055, 0]);
      }
    }
    if (i !== 0) {
      add(0, 0, 0, 8.34, 8.33, 1.87, black);
      solid(frame, 0, 0, 0, 9.9, 9.9, 3);
      for (const s of sides) {
        add(s * 2.73, 0, 1.1, 2.37, 7.38, 0.46, porcelain);
        for (let k = -4; k <= 4; k++)
          add(s * 2.73, k * 0.79, 1.4, 2.24, 0.16, 0.13, black);
        add(s * 4.66, 0, 0.14, 1.55, 1.8, 1.7, copper);
        if (Math.abs(i) <= 3) {
          for (const sign of sides) {
            add(s * 2.74, sign * 3.69, 1.63, 2.5, 0.18, 0.16, silver);
            fixed.barrel(s * 4.29, sign * 0.62, 1.1, 0.243, 0.45, silver);
            fixed.barrel(s * 4.29, sign * 0.62, 1.37, 0.146, 0.18, black);
            const offset = sign * (2.35 + 0.2 * Math.sin(i * 7));
            add(s * 0.87, offset, 1.81, 0.79, 1.55, 0.37, black);
            for (let vent = 0; vent < 6; vent++)
              add(
                s * 0.87,
                offset - 0.54 + 0.22 * vent,
                2.02,
                0.65,
                0.098,
                0.09,
                silver,
              );
          }
          add(s * 2.73, 0, 1.62, 0.118, 7.48, 0.22, silver);
          add(s * 2.98, 0, 1.62, 0.066, 7.48, 0.12, copper);
          add(s * 2.55, 0, 1.7, 0.088, 7.48, 0.15, black);
          for (let k = -3; k <= 3; k++) {
            add(s * 2.73, k * 1.02, 1.74, 0.74, 0.11, 0.12, black);
            fixed.barrel(s * 2.73, k * 1.02, 1.84, 0.07, 0.12, porcelain);
          }
        }
      }
      add(0, 0, 1.17, 2.5, 7.73, 1.05, copper);
      add(0, 0, 1.74, 0.74, 9.94, 0.17, [u, 0.05, 1]);
    } else {
      // The inner edges mark exactly one clear square berth.
      for (let j = 0; j < 4; j++) {
        const edge = group(root);
        edge.rotation.z = (j * Math.PI) / 2;
        fixed.local(edge);
        add(0, 4.82, 1.21, 10.19, 0.67, 0.75, black);
        add(0, 4.56, 1.66, 9.25, 0.135, 0.085, [0, 0, 2]);
        add(0, 4.94, 1.62, 9.04, 0.086, 0.11, copper);
        for (const s of sides) {
          add(s * 3.85, 5.4, 1.41, 1.05, 1.77, 0.85, silver);
          add(s * 3.85, 5.41, 1.88, 0.83, 1.36, 0.11, black);
          add(s * 3.85, 5.48, 1.99, 0.54, 0.43, 0.21, [0, 0, 2]);
          fixed.barrel(s * 3.85, 5.89, 1.99, 0.143, 0.25, copper);
          fixed.barrel(s * 3.85, 5.89, 2.13, 0.077, 0.07, black);
          add(s * 3.28, 5.8, 1.76, 0.22, 1.86, 0.23, silver, s * 0.67);
          for (let k = 0; k < 6; k++) {
            const x = s * (0.4 + k * 0.48);
            add(x, 5.92, 1.41, 0.441, 0.31, 0.27, k % 3 ? black : copper);
            fixed.barrel(x, 5.92, 1.58, 0.075, 0.12, silver);
          }
          for (let k = 0; k < 8; k++)
            add(
              s * (0.47 + k * 0.345),
              4.79,
              1.63,
              0.087,
              0.15,
              0.1,
              porcelain,
            );
        }
      }
    }
  }
  fixed.finish();
  const module = group(root),
    cartridge = busGeometry(module, uniforms);
  const plate = cartridge.part;
  solid(module, 0, 0, 0, 8.42, 8.42, 3.4, "Final satellite");
  plate(0, 0, 0, 8.29, 8.29, 1.64, black);
  for (let side = 0; side < 4; side++) {
    const frame = group(module);
    frame.rotation.z = (side * Math.PI) / 2;
    cartridge.local(frame);
    plate(0, 4, 1, 8.26, 0.24, 0.67, silver);
    plate(0, 3.42, 1, 6.57, 0.85, 0.46, copper);
    for (let j = -6; j <= 6; j++)
      plate(j * 0.484, 3.41, 1.33, 0.38, 0.67, 0.21, porcelain);
    plate(0, 2.88, 1.19, 5.72, 0.15, 0.15, [0, 0, 1]);
    for (const s of sides) {
      plate(s * 3.41, 3.44, 1.05, 0.91, 1.04, 0.89, silver);
      plate(s * 3.41, 3.44, 1.59, 0.48, 0.56, 0.23, black);
      cartridge.barrel(s * 3.41, 3.44, 1.92, 0.19, 0.58, copper);
      cartridge.barrel(s * 3.41, 3.44, 2.23, 0.098, 0.11, silver);
      plate(s * 2.09, 2.43, 1.45, 2.24, 0.21, 0.28, silver, -s * 0.63);
      for (let k = 0; k < 6; k++) {
        const x = s * (0.484 + k * 0.484);
        plate(x, 3.41, 1.5, 0.32, 0.112, 0.16, black);
        cartridge.barrel(x, 3.98, 1.41, 0.065, 0.21, porcelain);
      }
    }
  }
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16;
    const frame = group(module);
    frame.rotation.z = a;
    cartridge.local(frame);
    plate(0, 2.18, 1.37, 0.32, 1.04, 0.86, j % 4 ? copper : silver);
    plate(0, 2.16, 1.85, 0.235, 0.74, 0.135, black);
    plate(0, 2.18, 1.94, 0.132, 0.41, 0.082, j % 4 ? copper : porcelain);
    cartridge.barrel(0, 2.57, 1.92, 0.087, 0.36, silver);
    plate(0, 1.44, 1.62, 0.25, 0.15, 0.49, silver);
    plate(0, 1.68, 1.91, 0.295, 0.26, 0.18, [0, 0.15, 3]);
    plate(0, 0.84, 1.33, 0.16, 1.63, 0.07, [0, 0.1, 3]);
  }
  cartridge.finish();
  const flareMaterial = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 p;
    void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float age;
    void main(){
      float d=length(p);
      float ramp=smoothstep(6.9,7.85,age);
      float flash=exp(-pow(abs(age-7.72)*3.3,2.));
      float light=exp(-d*7.)*2.3+exp(-d*3.8)*flash*3.5;
      light+=exp(-abs(p.y)*200.-abs(p.x)*5.)*(.48+flash*2.);
      gl_FragColor=vec4(vec3(1.,.68,.27)*light*ramp*(1.-smoothstep(.7,1.,d)),1.);
    }`,
  });
  const flare = new T.Mesh(new T.PlaneGeometry(86, 86), flareMaterial);
  module.add(flare);
  flare.position.z = 2.22;
  function update(t, activationSeconds, pos, rotation) {
    uniforms.clock.value = t;
    uniforms.age.value = activationSeconds;
    rays.visible = activationSeconds >= 2.4;
    module.visible = activationSeconds >= 0;
    const u = T.MathUtils.smootherstep(activationSeconds, 0, 2.2);
    if (pos) {
      module.position
        .copy(pos)
        .sub(root.position)
        .multiplyScalar(1 - u);
      module.quaternion.copy(rotation).slerp(new T.Quaternion(), u);
    }
    flare.visible = activationSeconds > 6.9;
  }
  update(0, -1);
  return { root, update, module };
}
