const vec3 INK=vec3(.012,.026,.024),PINE=vec3(.022,.082,.070),MINT=vec3(.36,.90,.72),WARM=vec3(1.,.86,.66);
const vec3 PEARL=vec3(.925,.950,.938),SAGE=vec3(.640,.780,.735),DEEP=vec3(.02,.36,.30);
vec3 scene(vec2 p){
  float wide=size.x/size.y,x=p.x-wide*.5;
  vec3 color=mix(PEARL,INK,dark);
  float glow=exp(-dot(p-light,p-light)*2.6);
  for(int i=0;i<5;i++){
    float n=float(i);
    // The edge of one sheet. Scrolling moves the phase, so the folds roll and never run out.
    float slope=.34-.17*n,bend=sin(x*(1.15+n*.21)+n*2.1+phase*(1.+n*.24));
    float edge=-.10+n*.245+slope*x*.62+bend*(.135-.012*n)+.035*sin(x*3.1-n*1.7-phase*.7);
    float steep=slope*.62+cos(x*(1.15+n*.21)+n*2.1+phase*(1.+n*.24))*(1.15+n*.21)*(.135-.012*n);
    float d=(p.y-edge)/sqrt(1.+steep*steep);
    float over=smoothstep(-px,px,d);
    // The sheet above casts a shadow just before this edge.
    color*=1.-(1.-over)*exp(min(d,0.)*16.)*mix(.10,.55,dark);
    d=max(d,0.);
    float turn=.5+.5*sin(x*1.7+n*1.9+d*3.2+phase*.5);
    vec3 sheet=mix(mix(PEARL,SAGE,.18+.55*turn*smoothstep(0.,.34,d)),mix(INK,PINE,.25+.95*turn*exp(-d*3.)),dark);
    // Rows follow the edge, columns run away from it.
    float row=abs(fract(d/.046+.5)-.5)*.046,column=abs(fract((x+d*.30)/.21+n*.37)-.5)*.21;
    float rule=max(1.-smoothstep(px*.4,px*1.5,row),(1.-smoothstep(px*.4,px*1.5,column))*.8)*exp(-d*3.1)*step(.02,d);
    sheet=mix(sheet,mix(DEEP,MINT,dark),rule*mix(.24,.17+.42*glow,dark));
    // Light runs along the edge as the page opens, then follows the pointer.
    float lit=smoothstep(0.,.3,reveal*(wide+.5)-p.x-n*.08);
    float rim=exp(-d*260.)+exp(-d*34.)*.30+exp(-d*9.)*.12;
    vec3 ray=mix(MINT,WARM,.45+.45*sin(x*1.3+n*2.4+phase));
    sheet=mix(sheet+ray*rim*(.18+.70*glow)*lit*.8,sheet,1.-dark);
    sheet=mix(sheet,vec3(1.,.995,.975),(1.-dark)*min(1.,rim*1.15)*(.55+.45*glow));
    color=mix(color,sheet,over);
  }
  return color;
}
