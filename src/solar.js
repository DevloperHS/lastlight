// White-light view. All distances on the disc are in solar radii.
export const solar = /* glsl */ `
 float convection(vec2 p,float footprint){
   // The gap to the second nearest upwelling traces the dark downflow lanes.
   if(footprint>1.25)return 0.;
   vec2 base=floor(p),f=fract(p),best=vec2(9.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 k=vec2(float(x),float(y));
     vec2 seed=vec2(hash(base+k),hash(base+k+17.31));
     vec2 delta=k+.5+.38*sin(6.283*seed+time*.075)-f;
     float v=dot(delta,delta);
     best=vec2(min(best.x,v),min(best.y,max(best.x,v)));
   }
   float lane=smoothstep(.0,.26,best.y-best.x);
   return (lane-.67)*(1.-smoothstep(.36,1.25,footprint));
 }

 float sunspot(vec2 p,float radius,float width){
   float r=length(p);
   float aa=width*.65/radius;
   float rho=r/radius;
   float fibrils=noise(p/max(.0001,r)*13.);
   float core=1.-smoothstep(.29-aa,.53+aa,rho);
   float penumbra=1.-smoothstep(.81-aa,1.06+aa,rho+.24*(fibrils-.5));
   return .45*core+(.24+.13*fibrils)*penumbra;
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

 vec3 photosphere(vec2 q,float mu,float pixel){
   // Tilt the rotation axis and foreshorten the surface toward the limb.
   vec2 uv=mat2(.98058,.19612,-.19612,.98058)*q;
   vec2 p=uv*(2./(1.+mu));
   p.x-=.0016*time*(1.-.22*uv.y*uv.y);
   float footprint=pixel/max(.23,mu);
   vec2 flow=vec2(noise(p*43.+time*.014),noise(p*57.-time*.019))-.5;
   vec2 s=p+.006*flow;
   float fine=convection(s*237.,footprint*237.);
   float cells=noise(s*149.-flow.y);
   float mottling=.62*cells+.38*noise(s*39.+flow.x);
   float a,b,c;
   float spots=activeRegion(p-vec2(-.42,.26),pixel,mottling,a);
   spots=max(spots,activeRegion((p-vec2(.32,-.24))*vec2(1.66,-1.25),pixel*1.45,mottling,b));
   spots=max(spots,activeRegion((p-vec2(.99,.38))*vec2(-1.23,1.9),pixel*1.6,mottling,c));
   float brightness=.99+.105*fine+.116*(mottling-.5)+.023*flow.x;
   brightness+=(a+b+c)*(.052+.26*(1.-mu));
   return vec3(1.,.996,.979)*(.30+.70*mu)*brightness*(1.-spots);
 }

 vec3 corona(vec2 n,float h){
   // Streamers bend gradually toward the equator. Sample a continuous
   // direction field to avoid an angular seam in the west limb.
   vec2 pole=vec2(.19612,.98058);
   float lat=dot(n,pole);
   float belt=exp(-3.6*lat*lat);
   vec2 tangent=vec2(-n.y,n.x);
   float sweep=.33*lat*dot(tangent,pole)+.12*(noise(n*6.)-.5);
   vec2 field=n+tangent*sweep*h/(.52+h);
   float fan=noise(field*8.+h*.61);
   float veil=noise(field*32.+fan*1.15+h*1.6);
   float strands=noise(field*129.+veil*1.7+h*3.);
   float stream=(.28+.72*belt)*fan*(.19+.62*veil+.19*strands);
   float halo=.138*exp(-h*74.)+.051*exp(-h*12.);
   return vec3(.96,.978,1.)*(halo+.189*stream*exp(-h*3.9));
 }
`;
