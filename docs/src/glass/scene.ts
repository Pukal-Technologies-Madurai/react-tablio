/** Draws the background, and then the glass that lies on it. Glass is not a color or a border: it is seen by how it bends
 *  what is behind it. So the background goes into a texture first, and every pane and button reads that texture through
 *  its own curved surface. That is two passes for the whole page, much faster than a browser filter on each pane. */
export const maxPanes = 8, maxKeys = 28;
const vertex = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
/** The picture behind the page. A background is a GLSL function; see backgrounds/shared.glsl. */
const ground = (background: string) => `#version 300 es
precision highp float;
uniform vec2 size;uniform vec2 light;uniform float phase;uniform float dark;uniform float reveal;uniform float px;uniform float calm;
out vec4 result;
${background}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size.y;
  // On pages for reading the drawing fades into the page color.
  result=vec4(mix(mix(vec3(.902,.937,.914),vec3(.024,.043,.039),dark),scene(p),calm),1.);
}`;
const glass = `#version 300 es
precision highp float;
uniform sampler2D ground;uniform vec2 size;uniform vec2 light;uniform float dark;uniform float px;uniform float strength;
uniform vec4 panes[${maxPanes}];uniform float radii[${maxPanes}];uniform vec4 keys[${maxKeys}];uniform float keyRadii[${maxKeys}];
out vec4 result;
// How far a point is outside a box with round corners. Negative inside.
float outside(vec2 p,vec4 box,float radius){vec2 q=abs(p-box.xy-box.zw*.5)-box.zw*.5+radius;return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;}
// Which way the surface leans, and how much: 0 in the flat middle, 1 at the edge.
vec3 lean(vec2 p,vec4 box,float curve){
  vec2 middle=p-box.xy-box.zw*.5,q=max(abs(middle)-box.zw*.5+curve,0.);
  float far=length(q);
  return vec3(far>0.?sign(middle)*q/far:vec2(0.),min(1.,far/curve));
}
// The curved edge of a pane shows what lies further inside, turned around like in a drop of water.
vec2 bent(vec3 way,float curve,float depth){float t=way.z;return -way.xy*mix(t*t,1.-sqrt(max(0.,1.-t*t)),.55)*curve*depth;}
vec3 read(vec2 p,float level){return textureLod(ground,vec2(p.x*size.y/size.x,1.-p.y),level).rgb;}
vec3 soft(vec2 p,float blur){
  // Eight reads around the place, each already averaged a little, make a smooth blur.
  float level=max(0.,log2(blur*px*size.y*.8));vec2 r=vec2(blur*px,0.),s=r.xx*.7071;
  return (read(p,level)*2.+read(p+r,level)+read(p-r,level)+read(p+r.yx,level)+read(p-r.yx,level)+read(p+s,level)+read(p-s,level)+read(p+vec2(s.x,-s.y),level)+read(p+vec2(-s.x,s.y),level))*.1;
}
// Text stays readable by limiting how bright or dark the glass gets. A veil of white or black would hide the picture.
vec3 readable(vec3 c){
  float l=dot(c,vec3(.299,.587,.114));
  float full=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  c=max(vec3(0.),mix(vec3(l),c,mix(1.6,1.,smoothstep(.12,.42,full))));
  float night=l*1.25+.022;night=night<.14?night:.14+.15*(1.-exp((.14-night)/.15));
  float day=(l-.86)*1.25+.86;day=day>.82?day:.82-.15*(1.-exp((day-.82)/.15));
  return clamp(c+(mix(day,night,dark)-l),0.,1.);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size.y,at=p;
  float edge=0.,wet=0.,shade=0.,inPane=0.,split=0.,blur=0.,cover=0.,fine=1./size.y;
  // The light is above the page, a little to the left, and leans toward the pointer.
  vec2 ray=normalize(vec2(-.55,-.85)+clamp((light-p)*.8,-.8,.8));
  // The slider. In its lower half the glass bends only at a narrow edge and has a veil and some frost. In its upper half
  // the curve grows over the whole pane and the veil goes away.
  float bends=min(1.,strength*2.5),full=smoothstep(.45,1.,strength),clear=pow(strength,1.6);
  // Small pieces first: they lie on top, so light passes them before it reaches the pane.
  for(int i=0;i<${maxKeys};i++){
    vec4 key=keys[i];
    if(key.z<=0.)break;
    float d=outside(p,key,keyRadii[i]);
    if(d>fine)continue;
    cover=smoothstep(fine,-fine,d);
    float curve=min(mix(12.,26.,bends)*px,min(key.z,key.w)*.48);
    vec3 way=lean(p,key,curve);
    at=p+bent(way,curve,1.7*bends);
    at=mix(at,key.xy+key.zw*.5,.10*full);
    split=way.z;wet=1.;blur=2.5;
    edge=cover*exp(min(d,0.)/(.8*px))*(.22+.78*pow(abs(dot(way.xy,ray)),2.))+.16*pow(way.z,5.);
  }
  vec2 through=at;
  for(int i=0;i<${maxPanes};i++){
    vec4 pane=panes[i];
    if(pane.z<=0.)break;
    shade=max(shade,smoothstep(34.*px,-34.*px,outside(p-vec2(0.,14.*px),pane,radii[i])));
    float d=outside(p,pane,radii[i]);
    if(d>fine)continue;
    inPane=1.;cover=smoothstep(fine,-fine,d);
    float curve=min(mix(mix(10.,26.,bends),88.,full)*px,min(pane.z,pane.w)*.44);
    vec3 way=lean(through,pane,curve);
    at=through+bent(way,curve,1.55*bends);
    // The whole pane enlarges a little, so its middle is glass too.
    at=mix(at,pane.xy+pane.zw*.5,.05*full);
    split=max(split,way.z);blur=max(blur,mix(mix(14.,4.5,strength),1.2,smoothstep(.25,.8,way.z)));
    vec3 here=lean(p,pane,curve);
    edge=max(edge,exp(min(d,0.)/(.8*px))*(.25+.75*pow(abs(dot(here.xy,ray)),2.))+.13*pow(here.z,7.));
  }
  vec3 color=read(p,0.)*(1.-shade*mix(.13,.5,dark));
  if(inPane+wet>0.){
    vec3 around=color;
    // Blue bends more than red. It shows where the surface is steep.
    vec2 fringe=(at-p)*.055*split*split;
    color=split<.05?soft(at,blur):vec3(soft(at-fringe,blur).r,soft(at,blur).g,soft(at+fringe,blur).b);
    color=readable(color);
    color=mix(color,mix(vec3(1.),vec3(.045,.085,.075),dark),.58*(1.-clear)*(1.-.5*split*bends));
    if(wet>0.)color+=mix(vec3(.035),vec3(.035,.045,.042),dark);
    color=mix(color,vec3(1.),min(1.,edge)*mix(.95,.62,dark));
    // The outline is cut smoothly, not pixel by pixel.
    color=mix(around,color,cover);
  }
  // A little noise keeps the dark gradients from banding.
  color+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  result=vec4(color,1.);
}`;

export type SceneState = { dark: boolean; phase: number; reveal: number; calm: number; strength: number; x: number; y: number };
export type Pane = { left: number; top: number; width: number; height: number; radius: number };

/** Some browsers draw in software without saying so, for example on servers and virtual machines. The name of the renderer tells. */
function inSoftware(gl: WebGL2RenderingContext) {
  // Chromium and Safari hide the name behind an extension. Firefox gives it directly.
  let name = String(gl.getParameter(gl.RENDERER));
  const details = name.startsWith('WebKit') && gl.getExtension('WEBGL_debug_renderer_info');
  if (details) name = String(gl.getParameter(details.UNMASKED_RENDERER_WEBGL));
  return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
}

/** A context only where a graphics card draws it. In software the shader and the lenses would slow the page down. */
const context = (canvas: HTMLCanvasElement) => {
  try {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl || !inSoftware(gl)) return gl;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* No graphics. */ }
  return null;
};

let refracts: boolean | undefined;
/** True where a small lens can also bend the page itself: Chromium on a computer with a graphics card. */
export function canRefract() {
  return refracts ??= typeof ResizeObserver !== 'undefined' && typeof IntersectionObserver !== 'undefined'
    && /Chrom(e|ium)\//.test(navigator.userAgent) && matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-transparency: reduce)').matches
    && Boolean(context(document.createElement('canvas')));
}

export function createScene(canvas: HTMLCanvasElement, background: string) {
  const gl = context(canvas);
  if (!gl) return null;
  const build = (fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    return program;
  };
  const programs = [build(ground(background)), build(glass)], parallel = gl.getExtension('KHR_parallel_shader_compile');
  // The graphics driver takes up to a third of a second to compile. Asking for the result early would freeze the page that long.
  const compiling = (program: WebGLProgram) => Boolean(parallel) && !gl.getProgramParameter(program, parallel!.COMPLETION_STATUS_KHR);
  const good = (program: WebGLProgram) => Boolean(gl.getProgramParameter(program, gl.LINK_STATUS));
  return {
    waiting: () => programs.some(compiling),
    start: () => programs.every(good) ? start(canvas, gl, programs[0], programs[1], source => { const program = build(ground(source)); return { program, waiting: () => compiling(program), good: () => good(program) }; }) : null,
  };
}

function start(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, drawing: WebGLProgram, surface: WebGLProgram, prepare: (background: string) => { program: WebGLProgram; waiting: () => boolean; good: () => boolean }) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture(), target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // Past the edge of the window the picture is mirrored, so a pane there still has something to show.
  for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, name, value);
  const find = () => Object.fromEntries(['size', 'light', 'phase', 'dark', 'reveal', 'px', 'calm'].map(name => [name, gl.getUniformLocation(drawing, name)]));
  let first = find(), next: ReturnType<typeof prepare> | undefined;
  const second = Object.fromEntries(['size', 'light', 'dark', 'px', 'strength', 'panes', 'radii', 'keys', 'keyRadii'].map(name => [name, gl.getUniformLocation(surface, name)]));
  const fill = (boxes: Pane[], most: number) => {
    const places = new Float32Array(most * 4), radii = new Float32Array(most);
    boxes.slice(0, most).forEach((box, index) => {
      places.set([box.left / innerHeight, box.top / innerHeight, box.width / innerHeight, box.height / innerHeight], index * 4);
      radii[index] = Math.min(box.radius, box.width / 2, box.height / 2) / innerHeight;
    });
    return [places, radii] as const;
  };
  return {
    /** Starts to compile another background. The old one stays until `swap` finds it ready. */
    change(background: string) { if (next) gl.deleteProgram(next.program); next = prepare(background); },
    /** True while a new background is on its way. */
    swap() {
      if (!next) return false;
      if (next.waiting()) return true;
      if (next.good()) { gl.deleteProgram(drawing); drawing = next.program; first = find(); }
      next = undefined;
      return false;
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    resize() {
      // Fine rules need real pixels, but more than 1.5 per CSS pixel cannot be seen behind glass.
      const scale = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(innerWidth * scale); canvas.height = Math.round(innerHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    },
    draw({ dark, phase, reveal, calm, strength, x, y }: SceneState, panes: Pane[], keys: Pane[]) {
      gl.useProgram(drawing); gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.uniform1f(first.phase, phase); gl.uniform1f(first.reveal, reveal); gl.uniform1f(first.calm, calm);
      for (const place of [first, second]) {
        if (place === second) {
          gl.drawArrays(gl.TRIANGLES, 0, 3); gl.generateMipmap(gl.TEXTURE_2D);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(surface);
        }
        gl.uniform2f(place.size, canvas.width, canvas.height); gl.uniform2f(place.light, x / innerHeight, y / innerHeight);
        gl.uniform1f(place.dark, dark ? 1 : 0); gl.uniform1f(place.px, 1 / innerHeight);
      }
      gl.uniform1f(second.strength, strength);
      const [boxes, radii] = fill(panes, maxPanes), [small, smallRadii] = fill(keys, maxKeys);
      gl.uniform4fv(second.panes, boxes); gl.uniform1fv(second.radii, radii); gl.uniform4fv(second.keys, small); gl.uniform1fv(second.keyRadii, smallRadii);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
