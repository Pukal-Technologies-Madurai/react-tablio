vec3 scene(vec2 p){
  float wide=size.x/size.y;vec2 q=rot(.62)*(p-vec2(wide*.5,.5));
  vec3 color=mix(vec3(.90),vec3(.020,.021,.024),dark);float glow=exp(-dot(p-light,p-light)*2.2);
  for(int i=0;i<9;i++){
    float n=float(i),a=q.x*(1.5+.22*sin(n*1.7))+n*.62+phase*(.7+.1*n);
    float edge=-1.02+n*.235+.15*sin(a)+.05*sin(a*2.1+n),steep=.15*cos(a)*1.5+.05*cos(a*2.1+n)*3.1;
    float d=(q.y-edge)/sqrt(1.+steep*steep),over=smoothstep(-px,px,d);
    color*=1.-(1.-over)*exp(min(d,0.)*mix(13.,10.,dark))*mix(.22,.7,dark);d=max(d,0.);
    float roll=exp(-d*8.),turn=.5+.5*sin(a*.9+1.2);
    vec3 day=mix(vec3(.83,.84,.85),vec3(.985,.985,.98),clamp(.35*turn+.75*roll,0.,1.));
    vec3 night=mix(vec3(.026,.028,.033),vec3(.21,.22,.24),roll*(.35+.65*turn))+vec3(.95,.97,1.)*(exp(-d*300.)*.35+exp(-d*45.)*.09)*(.35+turn*.7+glow);
    color=mix(color,mix(day,night,dark),over);
  }
  // Dimmed in the dark theme, so that text on it stays readable.
  return (color)*mix(1.,.85,dark);
}
