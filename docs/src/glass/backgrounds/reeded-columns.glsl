vec3 field(vec2 q){
  vec3 night=vec3(.012,.020,.040);vec3 day=vec3(.955,.95,.94);
  float a=smoothstep(.62,.0,length((q-vec2(-.62,.30+.06*sin(phase)))*vec2(1.,.8))),b=smoothstep(.70,.0,length((q-vec2(.52,.86))*vec2(.8,1.))),c=smoothstep(.50,.0,length(q-vec2(.72,.10))),e=smoothstep(.45,.0,length(q-vec2(-.10,.92)));
  night+=vec3(.0,.36,.38)*a*1.25+vec3(.85,.24,.14)*b*.95+vec3(.20,.16,.72)*c*1.1+vec3(.95,.56,.12)*e*.5;
  day=mix(day,vec3(.42,.80,.76),a*.8);day=mix(day,vec3(1.,.62,.48),b*.85);day=mix(day,vec3(.66,.68,.97),c*.85);day=mix(day,vec3(1.,.82,.46),e*.7);
  return mix(day,night,dark);
}
vec3 scene(vec2 p){
  float x=p.x-size.x/size.y*.5,w=.092,u=fract(x/w)-.5,id=floor(x/w);
  // Every column is a rounded rod of glass: it shows the colors behind it squeezed and turned around.
  float bulge=u*abs(u)*2.4+u*.8;vec2 q=vec2((id+.5)*w-bulge*.62,p.y+.035*sin(id*1.3+phase));
  vec3 color=field(q);float glow=exp(-dot(p-light,p-light)*2.4),side=pow(abs(u)*2.,5.);
  color*=1.-side*mix(.20,.62,dark);
  color+=exp(-pow((u+.33)*17.,2.))*mix(.10,.07+.24*glow,dark)+exp(-pow((u-.40)*30.,2.))*mix(.14,.05+.12*glow,dark);
  return color*mix(1.,mix(.55,1.,smoothstep(.13,.34,p.y)),dark);
}
