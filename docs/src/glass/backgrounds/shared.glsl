// Placed before every background. A background is a file here with one function `vec3 scene(vec2 p)`, where p is a place in
// the window: 0 to 1 downward, and in the same unit to the right. It can use these uniforms: size, light (the place of the
// pointer), phase (scrolling), dark (0 or 1), reveal (0 to 2 as the page opens) and px (one pixel). Its name is in
// src/appearance.ts and its two small pictures are in public/backgrounds.
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.03;a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
