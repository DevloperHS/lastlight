import { T, V } from "./kit";

// Work in linear radiance until the very last pass. Depth stays in camera space
// so a shallow recess and the gap between two spacecraft behave differently.
const vertexShader = `
varying vec2 tc;
void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const resolve = `
varying vec2 tc;
uniform sampler2D source, depths, highlights, ascent;
uniform float dissolve;
uniform vec2 pixel;
uniform float zNear,zFar;
uniform int site;
float distanceAt(vec2 p) {
 float d=texture2D(depths,p).r;
 return zNear*zFar/(zFar*(1.-d)+d*zNear);
}
float contact(float z){
 // Paired taps cancel the gradient across a slanted plate.
 float sum=0.;
 vec2 axis=vec2(.819,.574);
 for(int i=0;i<6;i++){
    float radius=(2.+float(i)*1.87)*max(.8,1./(pixel.y*1080.));
    vec2 delta=pixel*axis*radius;
    vec2 dz=(z-vec2(distanceAt(tc+delta),distanceAt(tc-delta)))/max(.0001,z*radius*pixel.y);
    vec2 occ=smoothstep(.08,2.2,abs(dz))*sign(dz)*(1.-smoothstep(4.,28.,abs(dz)));
    sum+=max(0.,occ.x+occ.y);
    axis=mat2(.362,.932,-.932,.362)*axis;
 }
 return 1.-min(.48,sum*.078);
}
vec3 film(vec3 c) {
 // Compress the shoulder without tinting polished steel or white paint.
 c=max(c,vec3(0.));
 float peak=max(max(c.r,c.g),c.b);
 float p=peak<.47?peak:.47+.53*(1.-exp(-1.88*(peak-.47)));
 vec3 mapped=c*p/max(peak,.00001);
 return mix(mapped,vec3(p),.46*smoothstep(1.1,5.,peak));
}
void main(){
 vec3 col=texture2D(source,tc).rgb;
 float z=distanceAt(tc);
 if(z<380.){
   col*=contact(z);
   col=film(col);
 }
 vec3 spill=texture2D(highlights,tc).rgb;
 col+=spill*.085;
 if(dissolve>0.)col=mix(col,texture2D(ascent,tc).rgb,dissolve);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}
`;
const extract = `
varying vec2 tc;
uniform sampler2D source;
uniform vec2 pixel;
void main(){
 vec3 light=vec3(0.);
 for(int x=0;x<2;x++)for(int y=0;y<2;y++){
 vec3 c=texture2D(source,tc+(vec2(float(x),float(y))-.5)*2.*pixel).rgb;
 light+=clamp(c-.87,0.,3.5);
 }
 gl_FragColor=vec4(light*.25,1.);
}
`;
const filter = `
varying vec2 tc;
uniform sampler2D source;
uniform vec2 axis;
void main(){
 vec3 col=.227*texture2D(source,tc).rgb;
 for(int s=-1;s<=1;s+=2){
 vec2 d=axis*float(s);
 col+=.302*(texture2D(source,tc+d*1.38).rgb);
 col+=.0845*(texture2D(source,tc+d*3.23).rgb);
 }
 gl_FragColor=vec4(col,1.);
}
`;
export function optics(renderer, offline, quiet = false) {
  const supported = renderer.extensions.has("EXT_color_buffer_float");
  const type = supported ? T.HalfFloatType : T.UnsignedByteType;
  const raw = new T.WebGLRenderTarget(1, 1, {
    type,
    samples: offline ? 0 : quiet ? 2 : 4,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const small = () =>
    new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const a = small(),
    b = small(),
    pixel = new T.Vector2(),
    axis = new T.Vector2();
  const material = (fragmentShader) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        pixel: { value: pixel },
        axis: { value: axis },
        source: { value: raw.texture },
        depths: { value: raw.depthTexture },
        highlights: { value: a.texture },
        dissolve: { value: 0 },
        ascent: { value: null },
        zNear: { value: 0.15 },
        zFar: { value: 260000 },
        site: { value: 0 },
      },
    });
  let overlap;
  const composite = material(resolve),
    threshold = material(extract),
    blur = material(filter);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), composite);
  quad.frustumCulled = false;
  const camera = new T.Camera();
  function pass(m, target, src) {
    m.uniforms.source.value = src.texture;
    quad.material = m;
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
  }
  return {
    begin() {
      const { width: w, height: h } = renderer.domElement;
      if (raw.width !== w || raw.height !== h) {
        raw.setSize(w, h);
        a.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
        b.setSize(a.width, a.height);
        pixel.set(1 / w, 1 / h);
      }
      renderer.setRenderTarget(raw);
    },
    end(cam, site, blend = 0) {
      pass(threshold, a, raw);
      axis.set(1 / a.width, 0);
      pass(blur, b, a);
      axis.set(0, 1 / a.height);
      pass(blur, a, b);
      composite.uniforms.zNear.value = cam.near;
      composite.uniforms.zFar.value = cam.far;
      composite.uniforms.site.value = site;
      const { ascent, dissolve } = composite.uniforms;
      dissolve.value = 0;
      ascent.value = null;
      if (blend < 0) {
        overlap ??= new T.WebGLRenderTarget(raw.width, raw.height, {
          depthBuffer: false,
          type,
        });
        pass(composite, overlap, raw);
        return;
      }
      if (blend > 0 && overlap) {
        ascent.value = overlap.texture;
        dissolve.value = blend;
      } else if (overlap) {
        overlap.dispose();
        overlap = null;
      }
      pass(composite, null, raw);
    },
  };
}

// Make one radiance probe from the same background pass the pilot sees.
// This preserves Earth’s moving-horizon perspective in the specular response.
export function reflectionProbe(renderer, paint, scene, site) {
  const cube = new T.WebGLCubeRenderTarget(256, {
    type: renderer.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });

  const camera = new T.PerspectiveCamera(-90, 1, 0.1, 10);
  const directions = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  for (let i = 0; i < 6; i++) {
    camera.up.set(...(i === 2 ? [0, 0, -1] : i === 3 ? [0, 0, 1] : [0, 1, 0]));
    camera.lookAt(V(...directions[i]));
    renderer.setRenderTarget(cube, i);
    renderer.clear();
    paint(renderer, camera, site, 0, false, true, 0, true);
  }
  renderer.setRenderTarget(null);
  scene.environment = cube.texture;
  scene.environmentIntensity = site === 0 ? 1.45 : 0.39;
  return cube;
}
