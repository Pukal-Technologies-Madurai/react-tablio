vec3 scene(vec2 p){
  float wide=size.x/size.y;vec2 q=rot(-.42)*(p-vec2(wide*.5,.5))*vec2(1.,2.1);
  float glow=exp(-dot(p-light,p-light)*2.2);
  vec2 r=q;for(int i=1;i<5;i++){float n=float(i);r.y+=.34/n*sin(n*1.35*r.x+phase+n*1.3);r.x+=.24/n*cos(n*1.6*r.y+phase*.6+n*2.1);}
  float v=r.y*2.5+r.x*.35,f=.5+.5*sin(v*3.1),s=.5+.5*sin(v*3.1+1.1),thin=.5+.5*sin(v*12.4+r.x*3.);
  float band=exp(-r.y*r.y*1.5);
  vec3 deep=mix(vec3(.004,.010,.030),vec3(.012,.085,.34),f*band);
  vec3 night=deep+vec3(.05,.34,.95)*pow(f,5.)*band*.62+vec3(.62,.90,1.)*pow(f,46.)*band*(.45+.6*glow)+vec3(.62,.28,1.)*pow(s,14.)*band*.32+vec3(.2,.6,1.)*pow(thin,24.)*pow(f,2.)*band*.16;
  night*=mix(.34,.88,smoothstep(.13,.36,p.y)); // calm behind the small text at the top
  vec3 day=mix(vec3(.945,.96,.985),vec3(.66,.79,.955),(1.-f)*band*.95)+vec3(.05,.02,.0)*s;
  day=mix(day,vec3(.80,.74,.97),pow(s,8.)*band*.55);day=mix(day,vec3(1.),pow(f,18.)*band);day-=vec3(.10,.07,.02)*pow(thin,24.)*band*.45;
  // Dimmed in the dark theme, so that text on it stays readable.
  return (mix(day,night,dark))*mix(1.,.9,dark);
}
