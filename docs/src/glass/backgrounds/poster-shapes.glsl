float ring(float d,float w){return smoothstep(w+px,w-px,abs(d));}
vec3 scene(vec2 p){
  float wide=size.x/size.y;vec2 q=p-vec2(wide*.5,.5);float t=phase*.25;
  vec3 color=mix(vec3(.955,.94,.905),vec3(.012,.012,.014),dark);
  vec2 grid=abs(fract(p/.0833)-.5);color=mix(color,mix(vec3(.80,.78,.74),vec3(.085,.085,.095),dark),smoothstep(.5-px*9.,.5,max(grid.x,grid.y)));
  vec3 pink=mix(vec3(.98,.56,.86),vec3(1.,.55,.92),dark),yellow=vec3(1.,.83,.12),orange=vec3(1.,.38,.08),blue=vec3(.10,.66,1.),green=vec3(.06,.62,.48);
  vec2 a=rot(-.22)*(q-vec2(-.03,-.46-t*.2));a.y=max(a.y-.02,0.)*.62;float r=length(a);
  for(int i=0;i<3;i++)color=mix(color,pink,ring(r-(.08+float(i)*.075),.011));
  vec2 b=q-vec2(.74,.56);r=length(b);
  color=mix(color,yellow,ring(r-.36,.026));color=mix(color,pink,ring(r-.27,.026));color=mix(color,orange,ring(r-.18,.026));color=mix(color,blue,smoothstep(.09+px,.09-px,r));
  vec2 c=rot(.42)*(q-vec2(-.66,.66));float ray=abs(c.x)-max(0.,(c.y+.72)*.30),low=step(-.72,c.y);
  color=mix(color,orange,smoothstep(px,-px,ray)*low);color=mix(color,yellow,smoothstep(px,-px,abs(c.x)-max(0.,(c.y+.50)*.20))*step(-.5,c.y));
  vec2 e=rot(-.3)*(q-vec2(-.72,-.17));float wave=e.y-.055*sin(e.x*15.+phase*2.);
  float inx=smoothstep(.36,.355,abs(e.x));for(int i=0;i<3;i++)color=mix(color,i==1?green:blue,ring(wave-float(i)*.062,.013)*inx);
  // Dimmed in the dark theme, so that text on it stays readable.
  return (mix(color,color*(.80+.2*exp(-dot(p-light,p-light)*2.)),dark))*mix(1.,.85,dark);
}
