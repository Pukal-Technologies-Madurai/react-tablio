float land(vec2 q){vec2 w=vec2(noise(q*1.1+phase*.12),noise(q*1.1+7.3));return noise(q*vec2(.95,1.35)+w*1.5)*.72+noise(q*2.6+w*2.)*.2;}
vec3 scene(vec2 p){
  vec2 q=rot(-.35)*(p-vec2(size.x/size.y*.5,.5))*1.55+vec2(3.1,1.7);
  float e=.0022,h=land(q);vec2 g=vec2(land(q+vec2(e,0))-h,land(q+vec2(0,e))-h)/e;
  float glow=exp(-dot(p-light,p-light)*2.4),slope=dot(normalize(vec3(-g*.55,1.)),normalize(vec3(-.5,-.6,.62)));
  float v=h*26.,gap=abs(fract(v)-.5),w=length(g)*26.*1.55*px,line=1.-smoothstep(w*.35,w*1.25,.5-gap);
  float major=step(4.,mod(floor(v+.5),5.));
  vec3 night=mix(vec3(.020,.024,.028),vec3(.090,.066,.050),smoothstep(.25,.85,h))*(.45+1.15*slope);
  night+=mix(vec3(.80,.45,.25),vec3(1.,.80,.55),major)*line*(.17+.30*major+.5*glow);
  vec3 day=mix(vec3(.88,.835,.77),vec3(.965,.945,.91),smoothstep(.2,.8,h))*(.80+.26*slope);
  day=mix(day,vec3(.42,.25,.14),line*(.30+.34*major));
  return mix(day,night,dark);
}
