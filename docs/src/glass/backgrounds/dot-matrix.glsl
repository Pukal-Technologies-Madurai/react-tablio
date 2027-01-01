vec3 scene(vec2 p){
  float wide=size.x/size.y,s=.0185;vec2 q=p-vec2(wide*.5,.5),id=floor(q/s),f=(fract(q/s)-.5)*s,c=(id+.5)*s;
  float h=sin(c.x*2.3+phase*1.2+1.4*sin(c.y*2.6))*.5+sin(c.y*4.4-c.x*2.1+phase)*.32+.25*sin(length(c-vec2(.5,-.2))*7.-phase*2.);
  float level=smoothstep(-.95,.80,h),r=s*(.05+.43*level),dot_=smoothstep(r+px*.7,r-px*.7,length(f));
  float glow=exp(-dot(p-light,p-light)*2.6);
  vec3 tone=mix(mix(vec3(.16,.32,.95),vec3(.10,.86,.70),smoothstep(-.7,.5,c.x+h*.3)),vec3(.98,.88,.50),smoothstep(.55,1.15,c.x+h*.35));
  vec3 night=mix(vec3(.010,.014,.022)+tone*level*.045,tone*(.10+.42*level*level+.5*glow*level),dot_);
  night*=mix(.45,1.,smoothstep(.13,.34,p.y)); // calm behind the small text at the top
  vec3 day=mix(vec3(.955,.965,.965),mix(vec3(.90,.93,.94),tone*.75+.22,.25+.55*level),dot_*(.45+.5*level));
  // Dimmed in the dark theme, so that text on it stays readable.
  return (mix(day,night,dark))*mix(1.,.45,dark);
}
