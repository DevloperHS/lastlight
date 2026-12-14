import { T, V } from "./kit";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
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
 vec2 q=d.xy/max(.001,-d.z)/.337;
 float r=length(q);
 if(r<1.){
 float mu=sqrt(1.-r*r);
 vec2 s=q*(1.+.3*(1.-mu))*237.;
 float g=noise(s+time*.37+noise(s*.34-time*.17))*.65+noise(s*2.-time*.5)*.35;
 vec2 spotUV=q+vec2(.002*time,.0);
 float spots=0.;
 for(int i=0;i<12;i++){
 float id=float(i);
 vec2 center=vec2(.38*sin(id*4.8)+.03,.22*cos(id*7.9));
 center+=i<6?vec2(-.21,.19):vec2(.27,-.32);
 vec2 offset=(spotUV-center)*vec2(.93,1.34);
 float radius=.003+.014*hash(vec2(id,7.));
 float d=length(offset)/radius+.7*(g-.5);
 spots+=.69*(1.-smoothstep(.38,.82,d))+.31*(1.-smoothstep(.48,1.76,d));
 }
 float lanes=noise(s*.24+noise(s*.07)+time*.06);
 g=mix(g,lanes,.17);
 col=vec3(1.,.996,.979)*(.30+.70*mu)*(.887+.204*g-.76*spots);
 }else{
 float a=atan(q.y,q.x);
 float bend=a+.23*pow(r-1.,.92)*sin(a*7.);
 float ray=noise(vec2(bend*245.,r*2.))*.24+noise(vec2(bend*17.+r*.8,r*2.))*.76;
 ray*=.36+.94*pow(abs(cos(a+.61)),4.);
 ray+=.25*noise(q*15.)*exp(-9.*(r-1.));
 col+=vec3(.88,.93,1.)*(.215*exp(-(r-1.)*33.)+.28*ray*ray*exp(-(r-1.)*3.2));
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
