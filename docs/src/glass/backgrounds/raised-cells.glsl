float tall(vec2 c){return .12+1.5*pow(noise(c*.23+vec2(phase*.35,3.)),1.6)+.30*hash(c);}
vec3 scene(vec2 p){
  float wide=size.x/size.y,s=.125;vec2 k=p-vec2(wide*.5,.5);
  vec2 g=vec2(k.x*.577+k.y,-k.x*.577+k.y)/s+40.;
  float z=2.1;vec2 q=g+z*.72;vec2 cell=floor(q);float hit=0.,h=0.;vec2 at=vec2(0.);
  for(int i=0;i<16;i++){
    h=tall(cell);
    if(z<=h){break;}
    vec2 left=q-cell;float step_=min(left.x,left.y),zn=z-step_/.72;
    if(zn<=h){at=q-(z-h)*.72-cell;hit=1.;break;}
    z=zn;q-=step_;
    if(left.x<left.y){cell.x-=1.;q.x=cell.x+1.;hit=2.;}else{cell.y-=1.;q.y=cell.y+1.;hit=3.;}
  }
  float glow=exp(-dot(p-light,p-light)*2.2),pick=step(.93,hash(cell+9.));vec3 color;
  if(hit==1.){
    vec2 m=min(at,1.-at);float edge=min(m.x,m.y),line=exp(-edge*42.);
    vec3 night=vec3(.030,.052,.052)*(.55+h*.75)+vec3(.45,.95,.80)*line*(.10+.55*glow)+pick*vec3(.10,.62,.47)*(.35+.65*glow);
    vec3 day=vec3(.885,.925,.915)+.055*h+vec3(.12)*line;day=mix(day,vec3(.50,.83,.73),pick*.8);
    color=mix(day,night,dark);
  }else{
    float down=clamp((h-z)/1.1,0.,1.);
    vec3 night=(hit==2.?vec3(.010,.022,.024):vec3(.018,.036,.038))*(1.-.75*down)+vec3(.35,.85,.7)*exp(-(h-z)*28.)*(.05+.20*glow);
    vec3 day=(hit==2.?vec3(.69,.775,.755):vec3(.80,.865,.85))*(1.-.22*down)+.08*exp(-(h-z)*20.);
    color=mix(day,night,dark);
  }
  // Dimmed in the dark theme, so that text on it stays readable.
  return (color)*mix(1.,.85,dark);
}
