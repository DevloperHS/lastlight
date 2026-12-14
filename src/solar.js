import {
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
} from "three";

// R and G store independent flow fields. B stores the distance between
// convection fronts, A the temperature of the nearest cell. Do the nine
// candidate comparisons only once per texel, never per frame.
export function solarTexture() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 37827;
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
    data[i + 1] = (seed >>> 16) & 255;
  }
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      let near = 99,
        far = 99,
        heat = 0;
      for (let j = (y >> 3) - 1; j <= (y >> 3) + 1; j++) {
        for (let i = (x >> 3) - 1; i <= (x >> 3) + 1; i++) {
          const k = ((j & 31) * 32 + (i & 31)) * 4;
          const dx = x - i * 8 - 0.25 - data[k] * 0.0255;
          const dy = y - j * 8 - 0.25 - data[k + 1] * 0.0255;
          const r = dx * dx + dy * dy;
          if (r < near) {
            far = near;
            near = r;
            heat = data[k + 4096];
          } else if (r < far) far = r;
        }
      }
      const at = (y * 256 + x) * 4;
      data[at + 2] = Math.min(255, (far - near) * 13);
      data[at + 3] = heat;
    }
  }
  const map = new DataTexture(data, 256, 256);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// A warm photographic grade mixes the continuum with emission detail.
export const solar = /* glsl */ `
 uniform sampler2D solarField;
 vec2 solarFlow(vec2 p){
   return textureLod(solarField,p/256.,0.).rg;
 }

 float sunspot(vec2 p,float radius,float width){
   float r=length(p);
   float aa=width*.65/radius;
   float rho=r/radius;
   if(rho>1.27+aa)return 0.;
   vec2 ray=p/max(.00001,r);
   float edge=noise(ray*4.7+radius*219.);
   // The penumbral filaments curve along their local radial direction.
   vec2 radial=ray+vec2(ray.y,-ray.x)*(.16*rho+.043*edge);
   float fibrils=mix(.5,noise(radial*23.),1.-smoothstep(.025,.23,aa));
   float core=1.-smoothstep(.33-aa,.49+aa,rho+.20*(edge-.5));
   float penumbra=1.-smoothstep(.84-aa,1.05+aa,rho+.19*(edge-.5)+.23*(fibrils-.5));
   return (.54*core+(.194+.225*fibrils)*penumbra)/(1.+aa*aa*.7);
 }

 // Bipolar regions have one coherent leading spot and a dispersed trailing group.
 float activeRegion(vec2 p,float pixel,float mottling,out float plage){
   plage=0.;
   if(abs(p.x)>.20 || abs(p.y)>.118)return 0.;
   vec2 u=p*vec2(7.,13.);
   plage=exp(-2.3*dot(u,u))*smoothstep(.37,.73,mottling);
   p+=.008*(vec2(noise(p*138.),noise(p*119.+7.))-.5);
   float depth=sunspot(p+vec2(.054,.007),.024,pixel);
   depth=max(depth,sunspot(p+vec2(.036,.012),.013,pixel));
   depth=max(depth,sunspot(p-vec2(.041,.008),.012,pixel));
   depth=max(depth,sunspot(p-vec2(.068,.024),.008,pixel));
   depth=max(depth,sunspot(p-vec2(.019,-.016),.005,pixel));
   return max(depth,sunspot(p-vec2(.081,.011),.004,pixel));
 }

 // Three scales of convection fade separately as the optical footprint
 // expands. A distant disc keeps the large cells without crawling speckles.
 vec2 solarCells(vec2 p,float footprint){
   vec2 advection=vec2(.057,-.038)*time;
   vec2 swirl=solarFlow(p*11.+advection)-.5;
   vec2 flow=solarFlow(p*35.+swirl*1.6-advection)-.5;
   vec2 s=mat2(.8,.6,-.6,.8)*p+.037*swirl+.010*flow;
   vec2 convection=solarFlow(s*92.+flow+advection)-.5;
   float lod=log2(max(.001,footprint*690.));
   vec4 medium=textureLod(solarField,s*3.14+.009*convection,lod);
   // At docking distance resolve turbulent filaments inside the large cells.
   // The same sample contains independent grain in RG. Shear the fine layer
   // along the local flow without rescaling surface features as we approach.
   float closeup=1.-smoothstep(.00043,.00165,footprint);
   vec2 shear=vec2(.0039,-.0018)*convection.x+vec2(.0012,.0007)*convection.y;
   vec4 fine=textureLod(solarField,(s+.002*flow+shear)*12.9,lod+2.);
   float filament=1.-abs(solarFlow(s*42.+convection*.85).r*2.-1.);
   float mottling=.50+.49*convection.y+.31*flow.x+.20*swirl.y;
   float broad=.19*(medium.b-.72)+.10*(medium.a-.5)+.25*(fine.b-.72);
   float striae=.26*(medium.r-.5)+.13*(medium.g-.5)+.18*(fine.a-.5)
       +.23*(fine.r-.5)+.12*(fine.b-.70);
   float detail=mix(broad,striae,.88*closeup)
       +.13*(mottling-.5)+.095*(filament-.5)+.079*convection.x;
   return vec2(detail,mottling);
 }

 vec3 photosphere(vec2 q,float mu,float pixel){
   // Carry each surface feature on the sphere as the observer changes sides.
   // Faster equatorial rotation is time-compressed with the orbital motion.
   vec2 xy=mat2(.98058,.19612,-.19612,.98058)*q;
   float lat=asin(clamp(xy.y,-1.,1.));
   float turn=.0036*time*(1.-.21*xy.y*xy.y);
   float lon=atan(xy.x,solarNormal.z+1.e-7)-turn;
   const float tau=6.2831853;
   vec2 p=vec2(mod(lon+3.14159265,tau)-3.14159265,lat);
   float footprint=pixel/max(.17,mu);
   vec2 field=solarCells(p,footprint);
   // Blend charts at the antimeridian, well away from the active regions.
   if(p.x>2.93)field=mix(field,solarCells(p-vec2(tau,0.),footprint),smoothstep(2.93,3.14159,p.x));
   float a,b,c,d,e;
   float spots=activeRegion(p-vec2(-.42,.26),footprint,field.y,a);
   spots=max(spots,activeRegion((p-vec2(.32,-.24))*vec2(1.66,-1.25),footprint*1.45,field.y,b));
   spots=max(spots,activeRegion((p-vec2(1.17,.38))*vec2(-1.23,1.9),footprint*1.6,field.y,c));
   spots=max(spots,activeRegion((p-vec2(2.31,-.33))*vec2(-.93,1.17),footprint,field.y,d));
   spots=max(spots,activeRegion((p-vec2(-2.19,.18))*vec2(1.29,1.6),footprint*1.4,field.y,e));
   float limb=1.-mu;
   float contrast=(1.-smoothstep(1.36,1.57,abs(lat)))*(.5+.5*mu);
   float faculae=(a+b+c+d+e)*(.23+.32*limb*limb);
   float heat=contrast*field.x+faculae;
   // Keep the green channel on the measured limb curve. Cooler
   // channels fall off more quickly so the rim reads as incandescent.
   vec3 continuum=vec3(.77+.39*mu,.944*(.30+.70*mu),.033+.63*mu*mu);
   vec3 emission=continuum+heat*vec3(.69,1.11,1.68)*(.40+.60*mu);
   return max(vec3(0.),emission)*(1.-spots);
 }
`;
