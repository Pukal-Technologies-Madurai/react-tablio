// Layers of soft hills under an open sky. Large plain shapes with one clear edge each, so glass has something to bend.
vec3 scene(vec2 p){
  float wide=size.x/size.y,x=p.x-wide*.5,t=phase*.35;
  float glow=exp(-dot(p-light,p-light)*1.6);
  vec3 color=mix(mix(vec3(.36,.66,.80),vec3(.80,.90,.88),smoothstep(-.1,.62,p.y)),mix(vec3(.010,.030,.050),vec3(.035,.150,.160),smoothstep(-.1,.62,p.y)),dark);
  color+=mix(vec3(.10,.08,.04),vec3(.05,.12,.10),dark)*glow;
  for(int i=0;i<4;i++){
    float n=float(i),y=.40+n*.155+.085*sin(x*(1.5+n*.35)+n*2.3+t*(1.+n*.4))+.035*sin(x*(3.4-n*.3)+n*4.1-t);
    float d=p.y-y,over=smoothstep(-px,px,d);
    color*=1.-(1.-over)*exp(min(d,0.)*20.)*mix(.10,.35,dark);
    d=max(d,0.);
    float sun=.5+.5*sin(x*(1.5+n*.35)+n*2.3+t*(1.+n*.4)+1.3),grass=fbm(vec2(p.x*60.,(p.y-y)*22.)+n*7.);
    vec3 day=mix(vec3(.10,.42,.27),vec3(.62,.80,.38),clamp(sun*.75+exp(-d*7.)*.45-n*.05,0.,1.));
    vec3 night=mix(vec3(.004,.030,.026),vec3(.030,.300,.200),clamp(sun*.55*exp(-d*3.5)+exp(-d*26.)*.35,0.,1.))+vec3(.30,.75,.55)*exp(-d*160.)*(.10+.5*glow)*sun;
    vec3 hill=mix(day,night,dark)*(.90+.20*grass);
    color=mix(color,hill,over);
  }
  return color;
}
