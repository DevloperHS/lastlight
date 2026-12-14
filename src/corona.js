// Relative to the visible limb, in projected solar radii.
export const corona = /* glsl */ `
 float prominence(vec2 n, float h, vec2 axis, vec2 size, float lean) {
   vec2 offset=n-axis;
   if(dot(offset,offset)>.045||h>size.y*1.36)return 0.;
   float rise=h/size.y;
   float x=dot(offset,vec2(-axis.y,axis.x))/size.x;
   if(abs(x)>1.94)return 0.;
   // A thin jet fans out, bends downwind and tears into detached knots.
   // Each active region has its own flow speed and footpoint orientation.
   float travel=time*(.12+.053*axis.y+.037*axis.x);
   float drift=x-lean*rise*(.31+.69*rise);
   vec2 p=vec2(drift,rise);
   vec2 swirls=solarFlow(p*vec2(2.3,2.9)+axis*14.-vec2(0.,travel))-.5;
   vec2 thread=solarFlow(p*vec2(13.,6.)+swirls*1.6-vec2(0.,travel*2.3));
   float w=drift+(.26+.38*rise)*swirls.x+.16*(thread.g-.5);
   float bend=rise+.23*w+.39*swirls.y;
   float spray=exp(-abs(w)/(.12+.24*rise));
   float sheet=exp(-abs(bend+.72*w*w-.60)*9.);
   float filaments=solarFlow(vec2(w*33.-bend*6.,bend*4.-travel*1.8)).g;
   float knots=smoothstep(.22,.82,thread.r+.30*swirls.y);
   float stream=spray*(.22+.95*filaments)*(.43+.91*knots);
   float fringe=sheet*(.06+.89*knots)*(.33+.68*thread.g);
   return (stream+fringe)*(1.-smoothstep(.63,1.34,rise+.18*swirls.y));
 }

 vec3 corona(vec2 n,float h) {
   if(h>1.35)return vec3(0.);
   vec2 pole=vec2(.19612,.98058);
   vec2 tangent=vec2(-n.y,n.x);
   float lat=dot(n,pole),belt=exp(-3.85*lat*lat);
   float wind=h-.014*time;
   float warp=solarFlow(6.1*n+wind*.6).r-.5;
   vec2 field=n+tangent*(.43*lat*dot(tangent,pole)+.17*warp)*h/(.42+h);
   float sheet=solarFlow(field*7.4+wind*.72).r;
   float plumes=solarFlow(field*29.+sheet*1.4+wind*1.72).g;
   float wisps=solarFlow(field*110.+plumes*1.35+wind*3.23).r;
   float rays=(.21+.79*belt)*(.16+.84*sheet)*(.13+.47*plumes+.40*wisps);
   float white=.10*exp(-h*10.)+.31*rays*exp(-h*3.73);

   // A pair of streamer flanks coalesces into a thin plasma sheet.
   float width=.016+.16*exp(-h*6.);
   float distanceToSheet=abs(lat+.083+.075*n.x-.14*warp-.04*h);
   float flank=exp(-abs(distanceToSheet-width)*28.);
   white+=.093*flank*(.42+plumes*.58)*exp(-2.85*h);
   white*=1.-smoothstep(.96,1.35,h);
   vec3 light=vec3(1.,.695,.404)*white;
   light+=vec3(.28,.085,.012)*exp(-h*16.);

   if(h<.16) {
     float tufts=solarFlow(n*302.+time*.12).g;
     float rim=(.18+.31*tufts)*exp(-h*(158.-91.*wisps));
     float loops=prominence(n,h,vec2(.94043,.33999),vec2(.073,.118),.82);
     loops+=.82*prominence(n,h,vec2(-.86481,-.50210),vec2(.043,.061),-.65);
     loops+=.70*prominence(n,h,vec2(-.97980,.20000),vec2(.108,.038),.24);
     loops+=.57*prominence(n,h,vec2(.463,-.8864),vec2(.042,.023),-.20);
     light+=vec3(1.,.31,.054)*rim+vec3(1.,.33,.064)*(.92*loops);
   }
   return light;
 }
`;
