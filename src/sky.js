import { T, V } from "./kit";
import { solar } from "./solar";
import { corona } from "./corona";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

// Both rendering passes use the same ray test in the swarm's local frame.
// Result components are the forward distance and squared impact parameter,
// both expressed in radii. The latter stays accurate near tangency.
export const solarGeometry = /* glsl */ `
 const vec3 starCentre=vec3(0.,0.,-3000.);
 const float starRadius=958.2;
 vec2 solarRay(vec3 d,vec3 centre){
   vec3 perpendicular=cross(d,centre);
   return vec2(dot(d,centre),dot(perpendicular,perpendicular));
 }
`;
export async function sky() {
  const scene = new T.Scene();
  const textures = await Promise.all(
    ["day", "cloud8", "night8"].map((n) =>
      new T.TextureLoader().loadAsync("/" + n + ".jpg"),
    ),
  );
  textures.forEach((t) => {
    t.wrapS = T.RepeatWrapping;
    t.anisotropy = 4;
  });
  const u = {
    site: 0,
    time: 0,
    ir: false,
    probe: false,
    stars: new T.Texture(),
    gain: 0,
    day: textures[0],
    clouds: textures[1],
    night: textures[2],
    basis: new T.Matrix3(),
    extent: new T.Vector2(),
  };
  const uniforms = Object.fromEntries(
    Object.entries(u).map(([k, value]) => [k, { value }]),
  );
  const ready = new EXRLoader().loadAsync("/stars.exr").then((t) => {
    uniforms.stars.value = t;
  });
  const plane = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
      fragmentShader: `
 varying vec2 p;
 uniform mat3 basis;
 uniform vec2 extent;
 uniform sampler2D day,clouds,night,stars;
 uniform float time,gain,site;
 uniform bool ir,probe;
 vec2 uvSphere(vec3 n){return vec2(.5+atan(n.z,n.x)/6.283185,.5+asin(clamp(n.y,-1.,1.))/3.14159);}
 float hash(vec2 a){vec3 b=fract(a.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
 float noise(vec2 a){vec2 f=fract(a);a=floor(a);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 ${solarGeometry}
 vec3 solarNormal;
 ${solar}
 ${corona}
 void main(){
 vec3 d=normalize(basis*vec3(p*extent,-1.));
 vec3 col=vec3(0.);
 if(gain>0.)col=pow(texture2D(stars,uvSphere(d)).rgb,vec3(.48))*gain;
 if(site<1.5){
 bool moon=site>.5;
 vec3 axis=normalize(moon?vec3(-.09,.206,-1.):vec3(.255,-.893,-.445));
 float radius=moon?.043:.901;
 float proj=dot(d,axis);
 float r=length(cross(d,axis))/radius;
 float h=(r-1.)*(moon?8.:1.);
 float dusk=exp(-pow(abs(d.x+.12)*2.48,2.));
 if(proj>0. && r<1.){
 float mu=sqrt(1.-r*r);
 vec3 n=(d*(proj-radius*mu)-axis)/radius;
 vec2 uv=uvSphere(vec3(n.x,.49*n.y+.872*n.z,-.872*n.y+.49*n.z));
 uv.x+=.342+time*.00018;
 vec2 cUV=uv+vec2(.025,.036);
 float c=texture2D(clouds,cUV).r;
 float under=texture2D(clouds,cUV-vec2(.00054,.00018)).r;
 float shadow=texture2D(clouds,cUV-vec2(.0025,.00063)).r;
 float fine=noise(cUV*6700.)*.63+noise(cUV*14500.)*.37;
 c=clamp(c*1.26+(fine-.5)*.19*smoothstep(.01,.22,c),0.,1.);
 float l=moon?dot(n,normalize(vec3(.83,.32,-.83))):-.5*d.x-.07+.23*h;
 float sun=smoothstep(-.085,.28,l);
 float edge=exp(-abs(l)*12.);
 vec3 ground=texture2D(day,uv).rgb*vec3(.42,.57,.77);
 float relief=clamp(.61+1.9*(c-under)+.27*(fine-.5),.12,1.14);
 vec3 shade=vec3(.28,.38,.52)*(.27+.73*relief);
 vec3 highlight=mix(vec3(1.,.59,.32),vec3(.95,.975,1.),smoothstep(.0,.22,l));
 vec3 tops=mix(shade,highlight,relief*.79);
 vec3 daylit=mix(ground*(1.-.77*shadow),tops,c);
 vec3 low=vec3(.017,.036,.061)+vec3(.043,.062,.084)*c;
 vec3 lights=texture2D(night,uv).rgb;
 float city=max(0.,lights.r-.114)*(.34+pow(fine,4.)*5.8)*(1.-.89*c);
 col=mix(low,daylit,sun)+vec3(1.,.648,.28)*city*1.01*(1.-sun);
 col+=vec3(.82,.32,.08)*edge*max(c-under*.72,0.)*.92;
 col=mix(col,vec3(.21,.38,.56)*(.32+.68*sun),exp(-mu*5.)*.74);
 if(ir)col=mix(vec3(.97,.38,.09),vec3(.43,.13,.26),c);
 }
 if(proj>0. && h<.22){
 float outer=max(0.,h);
 float inner=max(0.,-h);
 float blue=exp(-outer*85.-inner*27.);
 float amber=exp(-outer*213.-inner*90.);
 float thread=exp(-abs(h)*605.);
 vec3 air=vec3(.105,.39,.82)*blue*(1.-dusk*.5);
 air+=vec3(1.,.38,.069)*amber*dusk*1.48;
 air+=vec3(1.,.85,.57)*thread*(.26+dusk*.91);
 float dist=length(vec2(d.x+.115,h*2.34));
 float glow=exp(-dist*13.)*.45+exp(-dist*56.)*.85;
 if(!moon)air+=vec3(1.,.63,.29)*glow;
 col+=air*(moon?.22:1.);
 }
 }
 if(site>1.5){
 vec3 centre=(starCentre-cameraPosition)/starRadius;
 vec2 hit=solarRay(d,centre);
 float pixel=.7071*sqrt(dot(dFdx(d),dFdx(d))+dot(dFdy(d),dFdy(d)));
 if(dot(centre,centre)<=1.){
   col=vec3(1.,.996,.979);
 }else if(hit.x>0. && hit.y<1.){
   float mu=sqrt(1.-hit.y);
   float distanceToSurface=hit.x-mu;
   solarNormal=normalize(d*distanceToSurface-centre);
   col=photosphere(solarNormal.xy,mu,pixel*distanceToSurface);
 }else if(hit.x>0. && hit.y<9.){
   vec3 axis=normalize(centre);
   vec3 pole=abs(axis.y)<.999?vec3(0.,1.,0.):vec3(0.,0.,1.);
   vec3 right=normalize(cross(axis,pole));
   vec3 up=cross(right,axis);
   col+=corona(normalize(vec2(dot(d,right),dot(d,up))),sqrt(hit.y)-1.);
 }
 if(ir)col*=.24;
 }
 col=max(col,vec3(0.));
 vec3 lin=sRGBTransferEOTF(vec4(col,1.)).rgb;
 if(probe){
   if(site<.5){
     vec3 limb=normalize(vec3(-.115,-.026,-1.));
     lin+=vec3(1.,.72,.42)*6.*exp(-length(d-limb)*28.);
     lin+=vec3(.24,.34,.52)*pow(max(0.,dot(d,normalize(vec3(.255,-.893,-.445)))),2.);
   }else{
     lin=mix(lin,vec3(.24,.228,.21),smoothstep(-.02,.08,-d.y));
   }
 }
 gl_FragColor=vec4(lin,1.);
 }`,
    }),
  );
  plane.frustumCulled = false;
  scene.add(plane);
  const paint = (
    renderer,
    camera,
    site,
    time,
    ir,
    bright,
    dt,
    probe = false,
  ) => {
    const a = Math.tan((camera.fov * Math.PI) / 360);
    camera.updateMatrixWorld();
    u.basis.setFromMatrix4(camera.matrixWorld);
    u.extent.set(a * camera.aspect, a);
    uniforms.probe.value = probe;
    uniforms.time.value = time;
    uniforms.site.value = site;
    uniforms.ir.value = ir;
    uniforms.gain.value = bright
      ? 0
      : Math.min(2, uniforms.gain.value + dt * 0.7);
    renderer.render(scene, camera);
  };
  paint.ready = ready;
  return paint;
}
