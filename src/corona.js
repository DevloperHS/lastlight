// Relative to the visible limb, in projected solar radii. The white corona
// uses compressed exposure so it remains visible beside the photosphere.
export const corona = /* glsl */ `
 float prominence(vec2 n, float h, vec2 axis, vec2 size, float lean) {
   vec2 offset=n-axis;
   if(dot(offset,offset)>.045||h>size.y*1.36)return 0.;
   float x=dot(offset,vec2(-axis.y,axis.x));
   float rise=h/size.y;
   vec2 p=vec2(x-lean*h,h);
   float swirls=noise(p*37.+axis*7.-time*.024);
   float thread=noise(p*115.+swirls*1.6+time*.037);
   // Nested arches share footpoints but separate near the apex.
   float w=(p.x+size.x*(.39*(swirls-.5)+.14*(thread-.5)))/size.x;
   float bend=rise*(.83+.12*w+.11*swirls);
   float shell=length(vec2(w,bend));
   float arc=exp(-abs(shell-.90)*12.)+.62*exp(-abs(shell-.71)*17.);
   float knots=noise(vec2(shell*39.,w*3.-time*.14));
   return arc*(.30+.40*thread+.55*knots)*(1.-smoothstep(1.1,1.36,rise));
 }

 vec3 corona(vec2 n,float h) {
   if(h>1.85)return vec3(0.);
   vec2 pole=vec2(.19612,.98058);
   vec2 tangent=vec2(-n.y,n.x);
   float lat=dot(n,pole),belt=exp(-3.85*lat*lat);
   float wind=h-.014*time;
   float warp=noise(6.1*n+wind*.6)-.5;
   vec2 field=n+tangent*(.43*lat*dot(tangent,pole)+.17*warp)*h/(.42+h);
   float sheet=noise(field*7.4+wind*.72);
   float plumes=noise(field*29.+sheet*1.4+wind*1.72);
   float wisps=noise(field*110.+plumes*1.35+wind*3.23);
   float rays=(.21+.79*belt)*(.16+.84*sheet)*(.13+.47*plumes+.40*wisps);
   float white=.081*exp(-h*13.)+.231*rays*exp(-h*3.73);

   // A pair of streamer flanks coalesces into a thin plasma sheet.
   float width=.016+.16*exp(-h*6.);
   float distanceToSheet=abs(lat+.083+.075*n.x-.14*warp-.04*h);
   float flank=exp(-abs(distanceToSheet-width)*28.);
   white+=.093*flank*(.42+plumes*.58)*exp(-2.85*h);
   white*=1.-smoothstep(1.35,1.85,h);
   vec3 light=vec3(.976,.988,1.)*white;

   if(h<.16) {
     float tufts=noise(n*302.+time*.044);
     float rim=(.042+.092*tufts)*exp(-h*(125.-58.*wisps));
     float loops=prominence(n,h,vec2(.94043,.33999),vec2(.078,.107),.51);
     loops+=.84*prominence(n,h,vec2(-.86481,-.50210),vec2(.053,.058),-.47);
     loops+=.62*prominence(n,h,vec2(-.97980,.20000),vec2(.092,.033),.30);
     light+=vec3(1.,.73,.62)*rim+vec3(1.,.55,.42)*(.173*loops);
   }
   return light*min(1.,.289/max(.0001,max(light.r,max(light.g,light.b))));
 }
`;
