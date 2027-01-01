vec3 scene(vec2 p){
  float wide=size.x/size.y;vec2 c=vec2(wide*.60+.05*sin(phase*.6),1.86-.05*phase*.2),q=p-c;float r=length(q),d=r-1.32,a=atan(q.x,-q.y);
  float hot=exp(-pow((a-(light.x-c.x)/1.32)*1.7,2.)),out_=max(d,0.),in_=max(-d,0.),planet=smoothstep(px,-px,d);
  vec3 warm=mix(vec3(1.,.36,.30),vec3(1.,.78,.42),hot),cool=vec3(.42,.22,.92);
  vec3 night=vec3(.012,.010,.024)+cool*exp(-out_*3.4)*.22*(.35+hot)+warm*exp(-out_*9.)*.55*(.12+hot)+vec3(1.,.93,.82)*exp(-out_*110.)*(.15+1.1*hot);
  float star=step(.9972,hash(floor(p/px/2.)));night+=star*.35*smoothstep(.05,.5,d);
  vec3 ground=vec3(.010,.009,.020)+warm*exp(-in_*26.)*.30*(.1+hot)+cool*exp(-in_*6.)*.07;
  float lon=abs(fract(a/.085)-.5)*.085*r,lat=abs(fract(sqrt(in_)*9.)-.5)/9.*2.*sqrt(in_);
  float grid=max(1.-smoothstep(px*.4,px*1.5,.0425*r-lon),1.-smoothstep(px*.4,px*1.5,sqrt(in_)/9.-lat))*exp(-in_*2.6);
  ground+=mix(cool,warm,hot)*grid*(.12+.30*hot);night=mix(night,ground,planet);
  vec3 sky=mix(vec3(.905,.915,.965),vec3(1.,.90,.83),exp(-out_*2.6)*(.35+.65*hot));sky=mix(sky,vec3(1.,.985,.95),exp(-out_*16.)*(.4+.6*hot));
  vec3 soil=mix(vec3(.80,.79,.89),vec3(.985,.86,.80),exp(-in_*5.)*(.35+.65*hot));soil=mix(soil,vec3(.52,.36,.52),grid*.34);
  return mix(mix(sky,soil,planet),night,dark);
}
