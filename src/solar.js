// White-light view. All distances on the disc are in solar radii.
export const solar = /* glsl */ `
 float convection(vec2 p,float footprint){
   // The gap to the second nearest upwelling traces the dark downflow lanes.
   if(footprint>1.25)return 0.;
   vec2 base=floor(p),f=fract(p),best=vec2(9.);
   float heat=0.;
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 k=vec2(float(x),float(y));
     vec2 seed=vec2(hash(base+k),hash(base+k+17.31));
     vec2 delta=k+.5+.41*sin(6.283*seed+time*vec2(.139,.084))-f;
     float v=dot(delta,delta);
     if(v<best.x)heat=seed.x;
     best=vec2(min(best.x,v),min(best.y,max(best.x,v)));
   }
   float lane=smoothstep(.01,.245,best.y-best.x);
   float cap=lane*(.83+.31*heat-.15*best.x);
   return (cap-.68)*(1.-smoothstep(.29,1.25,footprint));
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
   vec2 flow=vec2(noise(p*37.+time*.017),noise(p*61.-time*.022))-.5;
   vec2 s=mat2(.8,.6,-.6,.8)*p+.008*flow;
   float fine=convection(s*516.,footprint*516.);
   float coarse=convection((s+.001*flow)*132.,footprint*132.);
   float grains=(noise(s*241.-flow.y)-.5)*(1.-smoothstep(.55,1.65,footprint*241.));
   float mottling=.64*noise(s*88.+flow.x)+.36*noise(s*32.+flow.y);
   float detail=.19*fine+.082*coarse+.135*grains+.125*(mottling-.5);
   return vec2(detail+.037*flow.x,mottling);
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
   float brightness=.968+contrast*field.x;
   // Bright magnetic faculae are most conspicuous near the limb.
   brightness+=(a+b+c+d+e)*(.073+.39*limb*limb);
   vec3 white=vec3(1.,.996,.98)-vec3(0.,.009,.034)*limb*limb;
   return white*(.30+.70*mu)*brightness*(1.-spots);
 }
`;
