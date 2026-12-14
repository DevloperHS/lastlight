import { T, V, group, mesh, box, tube, mat, basic } from "./kit";
import { weld, strut } from "./fabrication";

// A small, repeatable tile shared by the anvil clouds, pad steam and exhaust.
function turbulence() {
  let seed = 723;
  const field = new Float32Array(256 * 256);
  for (let n = 4, weight = 0.47; n <= 256; n *= 2, weight *= 0.55) {
    const layer = Float32Array.from({ length: n * n }, () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    const get = (x, y) => layer[(x % n) + n * (y % n)];
    for (let i = 0; i < field.length; i++) {
      const u = ((i % 256) * n) / 256,
        v = ((i >> 8) * n) / 256;
      const x = Math.floor(u),
        y = Math.floor(v),
        a = u - x,
        b = v - y;
      field[i] +=
        weight *
        ((1 - b) * ((1 - a) * get(x, y) + a * get(x + 1, y)) +
          b * ((1 - a) * get(x, y + 1) + a * get(x + 1, y + 1)));
    }
  }
  const map = new T.DataTexture(
    Uint8Array.from(field, (v) => Math.min(255, v * 245)),
    256,
    256,
    T.RedFormat,
  );
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

const skyShader = `
 varying vec3 p;
 uniform sampler2D haze;
 void main(){
   vec3 d=normalize(p);
   float h=max(0.,d.y);
   vec3 sun=normalize(vec3(-.15,.086,-1.));
   float a=length(d-sun);
   vec3 zenith=mix(vec3(.081,.182,.321),vec3(.016,.042,.11),h);
   vec3 horizon=mix(vec3(.87,.535,.312),vec3(1.,.49,.18),exp(-a*3.));
   vec3 sky=mix(zenith,horizon,exp(-h*6.8));
   vec2 coord=d.xz/(h+.08)*.17;
   float field=texture2D(haze,coord).r+.16*texture2D(haze,coord*4.).r;
   float cloud=smoothstep(.5,.83,field)*smoothstep(.01,.08,h);
   float edge=texture2D(haze,coord+vec2(.005,-.004)).r;
   vec3 water=mix(vec3(.11,.136,.21),vec3(.83,.42,.19),clamp(.15+3.*(field-edge)+.18*h,0.,1.));
   sky=mix(sky,water,cloud*.7);
   sky+=vec3(1.,.53,.21)*(.98*exp(-a*7.)+.15*exp(-a*2.));
   sky+=vec3(1.,.75,.45)*(4.*exp(-a*53.)+9.*(1.-smoothstep(.006,.009,a)));
   gl_FragColor=vec4(sky,1.);
 }`;

const steelShader = `
 varying vec3 p,n;
 uniform float fire;
 uniform sampler2D haze;
 void main(){
   vec3 normal=normalize(n);
   float angle=atan(normal.x,normal.z);
   float band=p.y/1.815;
   float seam=abs(fract(band)-.5);
   float grain=texture2D(haze,vec2(angle*.31,band*1.92)).r;
   vec3 v=normalize(cameraPosition-p);
   vec3 r=reflect(-v,normal);
   float shine=dot(r,normalize(vec3(-.65,.12,-1.)));
   float a=angle+.006*sin(band*5.+angle*4.)+.008*grain;
   float frost=smoothstep(15.,15.8,p.y)*(1.-smoothstep(52.,53.,p.y));
   vec3 c=mix(vec3(.025,.034,.048),vec3(.14,.19,.238),.5+.5*cos(3.*a+.4));
   c+=vec3(.45,.29,.14)*pow(max(0.,cos(a+1.04)),12.);
   c+=vec3(2.,1.27,.74)*pow(max(0.,cos(a+1.15)),190.);
   c+=vec3(1.,.69,.42)*pow(max(0.,shine),35.);
   c+=vec3(.21,.27,.36)*pow(max(0.,cos(a-.25)),68.);
   c+=vec3(.14,.16,.22)*frost*(.46+grain);
   c*=.79+.36*grain+.12*sin(23.78*floor(band+.5));
   c*=mix(.54,1.,smoothstep(.0,.047,seam));
   if(p.y>71.&&angle>.51)c*=.076;
   c+=fire*vec3(1.,.26,.039)*exp(-p.y*.20);
   gl_FragColor=vec4(c,1.);
 }`;

function vehicle(scene, uniforms) {
  const ship = group(scene);
  const metal = new T.ShaderMaterial({
    uniforms,
    fragmentShader: steelShader,
    vertexShader: `
      varying vec3 p,n;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=position;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
  });
  const profile = [0, 1, 66, 69, 71, 106].map((y) => new T.Vector2(4.5, y));
  for (let i = 1; i <= 20; i++) {
    const t = i / 20;
    profile.push(new T.Vector2(4.5 * Math.pow(1 - t * t, 0.7), 106 + 13.4 * t));
  }
  mesh(ship, new T.LatheGeometry(profile, 64), metal);
  const detail = group(ship),
    black = mat(0x14191e, 0.31),
    silver = mat(0x929aa3, 0.45);
  for (const [y, h] of [
    [2, 0.68],
    [65, 0.43],
    [68, 2.2],
    [70, 0.32],
    [95, 0.12],
    [106, 0.16],
  ]) {
    tube(detail, black, 0, y, 0, 4.56, h, 4.56, 48);
  }
  for (let i = 0; i < 34; i++) {
    const o = group(detail);
    o.rotation.y = (i * 2 * Math.PI) / 34;
    box(o, silver, 0, 68, 4.55, 0.26, 2.4, 0.13);
    box(o, black, 0, 2.6, 4.51, 0.125, 5.15, 0.1);
  }
  for (const s of [-1, 1]) {
    for (const [y, w, h] of [
      [71, 4.14, 11],
      [107, 2.14, 6.2],
    ]) {
      const shape = new T.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(s * w, 1);
      shape.lineTo(s * w, h * 0.32);
      shape.lineTo(0, h);
      shape.closePath();
      mesh(
        detail,
        new T.ExtrudeGeometry(shape, { depth: 0.37, bevelEnabled: false }),
        s < 0 ? silver : black,
        s * 4.2,
        y,
        0,
      );
      tube(
        detail,
        silver,
        s * 4.27,
        y + h * 0.46,
        0.25,
        0.25,
        0.94 * h,
        0.25,
        8,
      );
    }
    box(detail, black, 5.54 * s, 62, 0, 2.9, 1.62, 2.1);
    for (let j = 0; j < 12; j++)
      box(detail, silver, s * (4.5 + 0.21 * j), 62, 1.05, 0.04, 1.62, 0.08);
    tube(detail, silver, 3.6 * s, 34, 2.74, 0.152, 58, 0.152, 8);
    for (let j = 0; j < 24; j++)
      box(detail, black, 3.6 * s, 7 + j * 2.24, 2.78, 0.38, 0.09, 0.37);
  }
  box(detail, black, -1.78, 90, 4.14, 0.47, 37, 0.21);
  box(detail, silver, -1.78, 90, 4.23, 0.34, 37, 0.16);
  weld(detail);
  return ship;
}

function pad(scene, uniforms) {
  const lattice = group(scene);
  const iron = mat(0x343e49, 0.28),
    rail = mat(0x879299, 0.32),
    tar = mat(0x161e25);
  const lamp = basic(0xffd4a1);
  lamp.color.multiplyScalar(3);
  // Wet hardstand. Slab joints, aggregate and light reflected in the wash
  // change with the tracking camera rather than being fixed to the viewport.
  const apron = mesh(
    scene,
    new T.PlaneGeometry(1900, 1900),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec2 xz;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        xz=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader: `
      varying vec2 xz;
      uniform sampler2D haze;
      uniform float lift,fire;
      void main(){
        vec3 eye=normalize(cameraPosition-vec3(xz.x,0.,xz.y));
        float grain=texture2D(haze,xz*.062).r;
        float wet=smoothstep(.32,.69,texture2D(haze,xz*.011).r+.31*grain);
        vec2 tiles=abs(fract(xz*.112)-.5);
        float joints=smoothstep(.475,.497,max(tiles.x,tiles.y));
        vec3 c=mix(vec3(.045,.049,.064),vec3(.16,.18,.22),grain);
        c*=1.-joints*.45;
        float lane=abs(abs(xz.y-58.)-5.);
        c+=vec3(.26,.186,.071)*(1.-smoothstep(.13,.29,lane));
        vec3 reflected=reflect(-eye,vec3(0.,1.,0.));
        float glint=length(reflected-normalize(vec3(-.15,.086,-1.)));
        c+=vec3(1.,.54,.24)*exp(-glint*17.)*(.19+.81*wet);
        float pool=length(reflected-normalize(vec3(-xz.x,lift+11.,-xz.y)));
        c+=vec3(1.,.285,.077)*fire*(1.+wet)*(.8*exp(-length(xz)*.03-.027*lift)+1.42*exp(-pool*11.));
        c*=.53+.47*smoothstep(0.,13.,length(xz-vec2(22.,-8.)));
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  );
  apron.rotation.x = -Math.PI / 2;
  const tower = group(lattice, 22, 0, -8);
  box(tower, iron, 0, 66, 0, 5, 132, 6);
  for (let s of [-1, 1])
    for (let u of [-1, 1]) {
      const x = 6 * s,
        z = 6 * u;
      box(tower, iron, x, 69, z, 1.21, 138, 1.21);
      tube(tower, rail, x + 1 * s, 65, z, 0.23, 130, 0.23, 8);
      for (let k = 0; k < 12; k++) {
        const y = k * 11.2;
        strut(tower, iron, 0.31, [x, y, z], [-x, y + 11, z]);
        strut(tower, iron, 0.31, [x, y, z], [x, y + 11, -z]);
      }
    }
  for (let k = 0; k < 13; k++) {
    const y = k * 11.2;
    box(tower, iron, 0, y, 0, 14.6, 0.87, 14.6);
    box(tower, rail, 0, y + 1.3, 7, 14.12, 0.089, 0.097);
    for (let i = -6; i <= 6; i += 2)
      box(tower, rail, i, y + 0.8, 7, 0.1, 1, 0.1);
    box(tower, lamp, -5, y + 0.5, 7.35, 0.65, 0.18, 0.16);
    box(tower, lamp, 5, y + 0.5, 7.35, 0.65, 0.18, 0.16);
  }
  tube(tower, iron, 4, 145, 0, 0.12, 19, 0.52, 8);
  for (const y of [40, 87]) {
    box(tower, iron, -10.6, y, 0, 10, 3.2, 3.6);
    strut(tower, iron, 0.46, [-15, y, 0], [-6, y + 9, 0]);
  }
  tube(lattice, iron, 0, 10, 0, 8, 3.8, 8, 40);
  for (let i = 0; i < 8; i++) {
    const f = group(lattice);
    f.rotation.y = (Math.PI * i) / 4;
    strut(f, rail, 1.32, [0, 0, 10], [0, 10, 6]);
  }
  const enamel = mat(0xd2d6cf, 0.13, 0.65);
  for (let i = 0; i < 9; i++) {
    const x = -42 - 14 * i,
      z = -44 + Math.sin(i * 5) * 13;
    const h = [15, 16, 27, 27, 12, 19, 19, 24, 14][i],
      r = h > 22 ? 4.8 : 6.1;
    tube(lattice, enamel, x, h * 0.5, z, r, h, r, 24);
    tube(lattice, rail, x, h + 0.54, z, r * 0.3, 1.12, r, 24);
    for (const y of [1, h * 0.66, h - 0.5])
      tube(lattice, iron, x, y, z, r + 0.07, 0.27, r + 0.07, 24);
    for (let k = 0; k < 3; k++) {
      const a = i * 2 + k * 0.25;
      tube(
        lattice,
        iron,
        x + (r + 0.14) * Math.sin(a),
        h * 0.5,
        z + (r + 0.14) * Math.cos(a),
        0.158,
        h,
        0.158,
        6,
      );
    }
    box(lattice, lamp, x, h + 1.2, z, 0.32, 0.42, 0.32);
  }
  for (let i = 0; i < 20; i++) {
    const h = 5 + 8 * Math.cos(i * 7.5) ** 2,
      x = i * 22 - 201,
      z = -105 + 26 * Math.sin(i * 7.7);
    const w = 9 + 11 * Math.sin(i * 3.72) ** 2;
    box(lattice, i % 3 === 0 ? rail : iron, x, h / 2, z, w, h, 17);
    box(lattice, tar, x, h, z, w + 0.8, 0.48, 18);
    box(lattice, rail, x + 2, h + 0.77, z, 4, 1.3, 2);
    box(lattice, tar, x, 2.52, z + 8.51, 6, 5, 0.19);
    for (let j = -1; j <= 1; j++)
      box(
        lattice,
        j === 1 || i % 3 ? lamp : tar,
        x + j * w * 0.26,
        h - 0.92,
        z + 8.52,
        1.13,
        0.26,
        0.1,
      );
  }
  for (const y of [3, 4.25])
    strut(lattice, rail, 0.42, [-104, y, -26], [-14, y, -26]);
  for (let i = -100; i < -15; i += 8)
    box(lattice, iron, i, 2.1, -26, 0.5, 4.2, 1.66);
  weld(lattice);
}

function plume(scene, ship, uniforms) {
  const flame = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st;
      void main(){
        st=vec2(uv.x*2.-1.,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float t,fire;
      varying vec2 st;
      uniform sampler2D haze;
      void main(){
        // UV extends well above the nozzle plane for a rounded penumbra.
        float along=st.y*1.15-.15;
        float y=max(0.,along);
        float f=texture2D(haze,vec2(st.x*.89,y*1.5-t*1.7)).r;
        float x=abs(st.x+(f-.5)*y*.53);
        float core=exp(-pow(x/(.185+.32*y),2.))*exp(-y*4.);
        float hot=core*(.54+1.26*f);
        vec3 c=vec3(9.,2.7,.52)*hot+vec3(.12,.32,1.)*core*exp(-y*11.)*7.;
        c+=vec3(1.,.21,.024)*exp(-x*3.-y*2.);
        float shoulder=smoothstep(-.046,.004,along-.28*x*x);
        c=c*shoulder+vec3(1.,.39,.12)*exp(-8.*x*x-22.*abs(along))*.37;
        float bounds=smoothstep(-.15,-.04,along)*(1.-smoothstep(.7,1.,y))*(1.-smoothstep(.72,1.,x));
        gl_FragColor=vec4(c,fire*bounds);
      }`,
  });
  const jet = mesh(ship, new T.PlaneGeometry(32, 98.9), flame, 0, -36.55, 0);
  jet.renderOrder = 1;
  const gas = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying vec4 info;
      uniform float t;
      void main(){
        vec4 state=instanceMatrix[3];
        float age=max(0.,t-state.x);
        float r=age*state.z/(1.+age*.14);
        float size=sqrt(age)*state.w;
        vec3 pos=vec3(r*cos(state.y)+age*1.6,size*.24+age*age*.37,r*sin(state.y)*.52);
        vec4 eye=viewMatrix*vec4(pos,1.);
        eye.xy+=position.xy*size;
        gl_Position=projectionMatrix*eye;
        st=uv-.5;
        info=vec4(state.y,age,length(pos),state.w);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec4 info;
      uniform float fire;
      uniform float lift;
      uniform sampler2D haze;
      void main(){
        vec2 p=st*.68+vec2(info.x*.612,info.y*.053);
        float n=texture2D(haze,p).r;
        float density=1.-smoothstep(.15,.48,length(st)+.47*(n-.5));
        float light=texture2D(haze,p+vec2(-.026,.019)).r;
        vec3 fog=mix(vec3(.038,.047,.071),vec3(.78,.54,.395),clamp(.34+st.y-st.x*.82+1.44*(light-n),0.,1.));
        fog+=vec3(2.,.42,.048)*fire*exp(-.061*info.z-.021*lift);
        gl_FragColor=vec4(fog,density*.81*(1.-smoothstep(3.,7.,info.y)));
      }`,
  });
  const clouds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), gas, 90);
  for (let i = 0; i < 90; i++) {
    const m = new T.Matrix4();
    m.elements.splice(
      12,
      4,
      i * 0.055 + 0.1,
      2.39996 * i,
      16 + 12 * Math.sin(i * 4.89),
      26 + 13 * Math.cos(i * 6.03),
    );
    clouds.setMatrixAt(i, m);
  }
  clouds.frustumCulled = false;
  clouds.renderOrder = 2;
  scene.add(clouds);
}

export function launch() {
  const scene = new T.Scene();
  const uniforms = {
    haze: { value: turbulence() },
    fire: { value: 0 },
    lift: { value: 0 },
    t: { value: 0 },
  };
  const sky = mesh(
    scene,
    new T.SphereGeometry(3000, 32, 16),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      fragmentShader: skyShader,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    }),
  );
  sky.renderOrder = -10;
  const key = new T.DirectionalLight(0xffc28c, 3.6);
  key.position.set(-20, 7, -13);
  const ignition = new T.PointLight(0xff6620, 0, 140);
  scene.add(key, ignition, new T.HemisphereLight(0xb9d4ff, 0xb48560, 0.69));
  const ship = vehicle(scene, uniforms);
  pad(scene, uniforms);
  plume(scene, ship, uniforms);
  return (renderer, cam, seconds) => {
    const t = Math.max(0, Math.min(8, seconds)),
      s = Math.max(0, t - 0.86);
    const lift = 2.44 * s * s + 0.108 * s * s * s;
    const fire =
      T.MathUtils.smoothstep(t, 0, 0.57) * (0.966 + 0.034 * Math.sin(t * 69));
    uniforms.t.value = t;
    uniforms.fire.value = fire;
    uniforms.lift.value = lift;
    ship.position.y = 11.93 + lift;
    ignition.position.set(0, ship.position.y - 2, 5);
    ignition.intensity = fire * 2360;
    const track = T.MathUtils.smootherstep(t, 1, 8);
    const shake = fire * (1 - track) * 0.17;
    cam.position.set(-55 + 6 * t, 9 + t * 0.6, 167 - 2 * t);
    cam.lookAt(
      5 - 5 * track + shake * Math.sin(t * 49),
      64 + lift - 13 * track + shake * Math.sin(t * 71),
      0,
    );
    cam.fov = (49 - 19 * track) * Math.max(1, 1.05 / cam.aspect);
    cam.updateProjectionMatrix();
    sky.position.copy(cam.position);
    renderer.render(scene, cam);
  };
}
