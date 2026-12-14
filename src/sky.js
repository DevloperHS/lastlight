import { T, V } from "./kit";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
export async function sky() {
  const scene = new T.Scene();
  const textures = await Promise.all(
    ["day", "clouds", "night"].map((n) =>
      new T.TextureLoader().loadAsync("/" + n + ".jpg"),
    ),
  );
  const u = {
    site: 0,
    time: 0,
    ir: false,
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
 uniform bool ir;
 vec2 uvSphere(vec3 n){return vec2(.5+atan(n.z,n.x)/6.283185,.5+asin(clamp(n.y,-1.,1.))/3.14159);}
 float hash(vec2 a){vec3 b=fract(a.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
 float noise(vec2 a){vec2 f=fract(a);a=floor(a);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(basis*vec3(p*extent,-1.));
 vec3 col=vec3(0.);
 if(gain>0.)col=pow(texture2D(stars,uvSphere(d)).rgb,vec3(.48))*gain;
 if(site<1.5){
 bool moon=site>.5;
 vec3 axis=normalize(moon?vec3(-.09,.206,-1.):vec3(-.14,-.893,-.40));
 float radius=moon?.043:.901;
 float proj=dot(d,axis);
 float r=length(cross(d,axis))/radius;
 float h=(r-1.)*(moon?8.:1.);
 float dawn=exp(-pow(abs(d.x+.39)*2.65,2.));
 if(proj>0. && r<1.){
 vec3 n=(d*(proj-sqrt(max(0.,radius*radius*(1.-r*r))))-axis)/radius;
 vec2 uv=uvSphere(vec3(n.x,.78*n.y+.625*n.z,-.625*n.y+.78*n.z));uv.x=fract(uv.x+.46+time*.00013);
 float c=texture2D(clouds,uv).r;
 c=clamp(c*.98+.28*texture2D(clouds,uv*7.).r+.12*noise(uv*600.),0.,1.);
 float l=moon?dot(n,normalize(vec3(.8,.32,-.98))):.42*(d.x+.28)+h*.9;
 vec3 ground=texture2D(day,uv).rgb*vec3(.62,.81,1.15);
 vec3 lit=mix(ground,vec3(.96,.96,1.),c);
 vec2 cuv=vec2(.515,.745)+vec2(d.x+.35,d.y+.23)*.16;
 float lights=texture2D(night,cuv).r;
 vec3 cities=vec3(1.,.62,.22)*max(0.,lights-.085)*(.7+3.1*pow(noise(cuv*4800.),3.))*(1.-c*.52);
 col=lit*(.056+smoothstep(-.18,.43,l)*.86)+cities*(1.-smoothstep(-.02,.18,l));
 col+=vec3(.96,.36,.08)*dawn*c*exp(h*9.)*.74;
 if(ir)col=mix(vec3(.97,.38,.09),vec3(.43,.13,.26),c);
 }
 if(proj>0. && h<.09){
 float b=exp(-abs(h)*(h>0.?92.:20.));
 vec3 air=vec3(.14,.46,1.)*b;
 air=mix(air,vec3(1.,.34,.065)*exp(-abs(h)*123.)*1.32+vec3(.13,.23,.47)*b,dawn);
 air+=vec3(1.,.86,.55)*exp(-abs(h)*360.)*dawn;
 col+=air*(moon?.17:1.);
 }
 }
 if(site>1.5){
 vec2 q=d.xy/max(.001,-d.z)/.337;
 float r=length(q);
 if(r<1.){
 float mu=sqrt(1.-r*r);
 vec2 s=q*(1.+.3*(1.-mu))*237.;
 float g=noise(s+time*.37+noise(s*.34-time*.17))*.65+noise(s*2.-time*.5)*.35;
 float spots=smoothstep(.77,.93,noise(q*8.+.05*g))*smoothstep(.6,.96,noise(q*37.+g*.2));
 col=vec3(1.,.996,.979)*(.30+.70*mu)*(.92+.15*g-.64*spots);
 }else{
 float a=atan(q.y,q.x);
 float ray=noise(vec2(a*193.,r*2.))*.32+noise(vec2(a*13.+r*1.3,r*3.))*.68;
 col+=vec3(.88,.93,1.)*(.17*exp(-(r-1.)*24.)+.13*ray*ray*exp(-(r-1.)*4.2));
 }
 if(ir)col*=.24;
 }
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  plane.frustumCulled = false;
  scene.add(plane);
  const paint = (renderer, camera, site, time, ir, bright, dt) => {
    const a = Math.tan((camera.fov * Math.PI) / 360);
    camera.updateMatrixWorld();
    u.basis.setFromMatrix4(camera.matrixWorld);
    u.extent.set(a * camera.aspect, a);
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
