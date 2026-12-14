import { T, V } from "./kit";
import { solar, solarTexture } from "./solar";
import { corona } from "./corona";
import { streamMap } from "./planet-maps.js";
import day from "./preview/day.webp?inline";
import clouds from "./preview/cloud8-lite.webp?inline";
import night from "./preview/night8-lite.webp?inline";
import moon from "./preview/moon.webp?inline";

function progressiveMap(preview, name) {
  const texture = new T.Texture();
  streamMap(preview, "/" + name + ".jpg", image => {
    // WebGL allocates immutable storage for each image size.
    if (texture.image) texture.dispose();
    texture.image = image;
    texture.needsUpdate = true;
  });
  return texture;
}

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
export async function sky(full = false) {
  const scene = new T.Scene();
  const textures = full
    ? await Promise.all(["day", "cloud8", "night8"].map(
        n => new T.TextureLoader().loadAsync("/" + n + ".jpg"),
      ))
    : [
        progressiveMap(day, "day"),
        progressiveMap(clouds, "cloud8-lite"),
        progressiveMap(night, "night8-lite"),
      ];
  textures.forEach((t) => {
    t.wrapS = T.RepeatWrapping;
    t.anisotropy = 4;
  });
  const u = {
    site: 0,
    time: 0,
    ir: false,
    probe: false,
    inSpace: false,
    earthOffset: V(),
    moonOffset: V(),
    solarOffset: V(),
    lunarRock: new T.Texture(),
    stars: new T.Texture(),
    solarField: solarTexture(),
    gain: 0,
    gridPower: 1,
    day: textures[0],
    clouds: textures[1],
    night: textures[2],
    basis: new T.Matrix3(),
    extent: new T.Vector2(),
  };
  const uniforms = Object.fromEntries(
    Object.entries(u).map(([k, value]) => [k, { value }]),
  );
  let starMap;
  function loadStars() {
    return (starMap ??= import("three/addons/loaders/EXRLoader.js")
      .then(({ EXRLoader }) => new EXRLoader().loadAsync("/stars.exr"))
      .then((t) => {
        uniforms.stars.value = t;
      }));
  }
  const ready = full ? loadStars() : Promise.resolve();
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
 uniform float gridPower;
 uniform bool ir,probe,inSpace;
 uniform vec3 earthOffset,moonOffset,solarOffset;
 uniform sampler2D lunarRock;
 vec2 uvSphere(vec3 n){return vec2(.5+atan(n.z,n.x)/6.283185,.5+asin(clamp(n.y,-1.,1.))/3.14159);}
 float hash(vec2 a){vec3 b=fract(a.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
 float noise(vec2 a){vec2 f=fract(a);a=floor(a);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 ${solarGeometry}
 vec3 solarNormal;
 ${solar}
 ${corona}
 // Centers are sent camera-relative, in radii. A nearest entry test handles
 // eclipses in either direction without relying on transparent sphere order.
 float entry(vec2 ray,float radius){
   if(ray.y>1.)return 1.e12;
   float span=sqrt(max(0.,1.-ray.y));
   return ray.x+span>0.?max(0.,ray.x-span)*radius:1.e12;
 }
 // Dim fixed stars for interplanetary flight. Sample unit direction, not
 // screen coordinates, so a turn changes the field but translation cannot.
 float distantStars(vec3 d,float pixel){
   vec3 point=d*195.;
   vec3 cell=floor(point);
   vec2 seed=cell.xy+cell.z*vec2(31.39,11.71);
   float mag=hash(seed);
   if(mag<.975)return 0.;
   vec3 delta=fract(point)-.5;
   float size=max(.11,pixel*128.);
   float flux=exp(-dot(delta,delta)/(size*size));
   return flux*(.18+.61*pow((mag-.975)*40.,5.));
 }
 void main(){
 vec3 d=normalize(basis*vec3(p*extent,-1.));
 vec3 col=vec3(0.);
 float pixel=.7071*sqrt(dot(dFdx(d),dFdx(d))+dot(dFdy(d),dFdy(d)));
 vec3 centre=inSpace?solarOffset:(starCentre-cameraPosition)/starRadius;
 vec2 hit=solarRay(d,centre);
 vec2 lunarHit=solarRay(d,moonOffset);
 float sunRange=entry(hit,starRadius);
 float lunarRange=entry(lunarHit,1098.);
 float earthRange=entry(solarRay(d,earthOffset),3000.);
 float nearest=min(earthRange,min(lunarRange,sunRange));
 if(gain>0.)col=pow(texture2D(stars,uvSphere(d)).rgb,vec3(.48))*gain;
 if(inSpace&&nearest>1.e11){
   float dark=smoothstep(1.1,2.6,length(earthOffset))*smoothstep(1.03,1.65,length(moonOffset));
   float exposure=dark*smoothstep(1.7,7.,length(centre));
   if(exposure>0.)col+=vec3(.83,.89,1.)*distantStars(d,pixel)*exposure;
 }
 if(inSpace&&lunarRange<1.e11&&nearest==lunarRange){
   vec3 n=normalize(d*(lunarRange/1098.)-moonOffset);
   vec3 light=normalize(solarOffset*starRadius-moonOffset*1098.);
   vec2 uv=uvSphere(vec3(-n.z,n.x,-n.y));
   vec3 albedo=texture2D(lunarRock,uv).rgb;
   float lit=max(dot(n,light),0.);
   float view=max(dot(n,-d),.01);
   float scatter=lit/(lit+view);
   float earthshine=max(0.,dot(n,normalize(earthOffset*3000.-moonOffset*1098.)));
   col=albedo*(.105+sqrt(.59*lit+.78*scatter)+vec3(.08,.12,.17)*earthshine);
   if(ir)col=mix(vec3(.07,.023,.12),vec3(1.,.62,.21),lit);
 }
 if(inSpace?nearest==earthRange:site<1.5){
 bool moon=!inSpace&&site>.5;
 vec3 axis=normalize(moon?vec3(-.09,.206,-1.):vec3(.255,-.893,-.445));
 float radius=moon?.043:.901;
 if(inSpace){axis=normalize(earthOffset);radius=1./max(length(earthOffset),1.000001);}
 float proj=dot(d,axis);
 float r=length(cross(d,axis))/radius;
 float h=(r-1.)*(moon?8.:1.);
 float longitude=d.x+.115;
 vec3 lightDir=inSpace?normalize(solarOffset*starRadius-earthOffset*3000.):normalize(vec3(-.355,.145,-.925));
 if(inSpace)longitude=length(d-lightDir);
 float dusk=exp(-longitude*longitude*9.);
 if(proj>0. && r<1.){
 float mu=sqrt(1.-r*r);
 vec3 n=(d*(proj-radius*mu)-axis)/radius;
 vec2 uv=uvSphere(vec3(n.x,.49*n.y+.872*n.z,-.872*n.y+.49*n.z));
 uv.x+=.342+time*.00018;
 // A higher shell for cloud tops moves their projected position toward
 // the observer. The gap to their shadows lengthens at a low sun angle.
 float l=moon?dot(n,normalize(vec3(.83,.32,-.83))):-.51*d.x-.068+.21*h;
 if(inSpace)l=dot(n,lightDir);
 float sun=smoothstep(-.085,.26,l);
 float edge=exp(-abs(l)*14.);
 vec2 cUV=uv+vec2(.025,.036)+vec2(.00011,-.00031)/max(mu,.13);
 float cloud=texture2D(clouds,cUV).r;
 float under=texture2D(clouds,cUV-vec2(.00038,.00016)).r;
 float shadow=texture2D(clouds,cUV-vec2(.0013,.00051)*(1.+1.6*edge)).r;
 float grain=noise(uv*vec2(12800.,6400.));
 float c=clamp(cloud*1.38+(grain-.5)*.12*smoothstep(.01,.22,cloud),0.,1.);
 vec3 surface=texture2D(day,uv).rgb;
 float ocean=smoothstep(.012,.105,surface.b-max(surface.r,surface.g));
 vec3 ground=mix(surface*vec3(.6,.69,.81),vec3(.026,.117,.204)+surface*.15,ocean);
 vec3 reflected=reflect(d,n);
 float glint=clamp(dot(reflected,lightDir),0.,1.);
 ground+=vec3(1.,.74,.42)*ocean*exp((glint-1.)*71.)*(.53+.23*grain);
 float relief=clamp(.71+2.55*(cloud-under)+.11*(grain-.5),.09,1.);
 vec3 highlight=mix(vec3(1.,.799,.628),vec3(.93,.982,1.),smoothstep(-.04,.10,l));
 vec3 tops=mix(vec3(.183,.28,.42),highlight,relief);
 vec3 daylit=mix(ground*(1.-.68*shadow),tops,c);
 vec3 low=vec3(.016,.031,.061)+vec3(.088,.126,.189)*c*(.52+.66*relief);
 // Keep settlement light fixed to the terrain. Thin cloud scatters light
 // upward, thicker banks hide individual points almost completely.
 float lights=max(0.,texture2D(night,uv).r-.083);
 float city=lights*(.46+3.86*grain*grain*grain)*(1.-.83*c);
 vec3 lamps=mix(vec3(1.,.59,.238),vec3(1.,.872,.642),smoothstep(.34,1.22,city));
 // Restoration progresses across the visible hemisphere. Local variation
 // makes neighbouring districts come back online at slightly different times.
 float district=clamp((n.x+.39)*2.64+.074*(grain-.5),0.,1.);
 float wave=smoothstep(.125+.72*district,.27+.72*district,gridPower);
 float power=min(.12,gridPower)+.88*wave;
 col=mix(low,daylit,sun)+(lamps*city+vec3(.43,.251,.152)*lights*c)*(1.-sun)*power;
 col+=vec3(1.,.57,.307)*edge*max(cloud-under*.88,0.)*.56;
 col=mix(col,vec3(.23,.39,.56)*(.31+.69*sun),exp(-mu*5.)*.78);
 if(ir)col=mix(vec3(.97,.38,.09),vec3(.43,.13,.26),c);
 }
 if(proj>0. && h<.22){
 float outer=max(0.,h);
 float inner=max(0.,-h);
 // Broad blue scatter peaks just above the denser amber layer. A narrow
 // airglow layer is easiest to see against the night side.
 float blue=exp(-max(0.,h-.003)*111.-max(0.,.003-h)*43.);
 float amber=exp(-outer*246.-inner*101.);
 float thread=exp(-abs(h)*724.);
 vec3 air=vec3(.084,.302,.693)*blue*(1.-dusk*.72);
 air+=vec3(.12,.334,.374)*exp(-abs(h-.0028)*282.)*(1.-dusk);
 air+=vec3(1.,.357,.064)*amber*dusk*1.23;
 air+=vec3(1.,.812,.506)*thread*(.219+dusk*.76);
 float dist=length(vec2(longitude,h*2.34));
 float glow=exp(-dist*14.)*.44+exp(-dist*68.)*1.15;
 if(!moon)air+=vec3(1.,.651,.313)*glow;
 col+=air*(moon?.22:1.);
 }
 }
 if(inSpace?nearest==sunRange:site>1.5){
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
  let bodies, rock;
  const eye = V();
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
    const shared = !!bodies && !probe;
    uniforms.inSpace.value = shared;
    if (shared) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      u.earthOffset.subVectors(bodies.earth, eye).divideScalar(3000);
      u.moonOffset.subVectors(bodies.moon, eye).divideScalar(1098);
      // Below lunar datum (mine floor), let the local relief occlude the
      // horizon. Looking up from the pit must still reveal open sky.
      if (u.moonOffset.lengthSq() < 1.00002) u.moonOffset.setLength(1.00001);
      u.solarOffset.subVectors(bodies.sun, eye).divideScalar(958.2);
    }
    if (!shared && !bright && dt > 0) loadStars();
    uniforms.gain.value =
      bright || shared ? 0 : Math.min(2, uniforms.gain.value + dt * 0.7);
    renderer.render(scene, camera);
  };
  paint.ready = ready;
  paint.space = (earth, moon, sun) => {
    bodies = earth ? { earth, moon, sun } : null;
    if (bodies && !rock) {
      rock = full ? new T.TextureLoader().load("/moon.jpg") : progressiveMap(moon, "moon");
      rock.wrapS = T.RepeatWrapping;
      rock.anisotropy = 4;
      uniforms.lunarRock.value = rock;
    }
  };
  paint.power = (v) => {
    uniforms.gridPower.value = v;
  };
  return paint;
}
