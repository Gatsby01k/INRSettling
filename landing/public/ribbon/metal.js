// Draws one strip of anodised metal with WebGL2. Bare steel takes colour where the
// settlement has reached it: saffron first, teal once it has settled.
import { EYE, LENGTH, MIDDLE, SAMPLES, trace } from './fold.js';

const STRIP = `#version 300 es
precision highp float;
layout(location=0) in vec4 aRing; layout(location=1) in float aIndex;
uniform highp sampler2D uFrames; uniform mat4 uView; uniform vec2 uSize;
out vec3 vP, vN, vB, vT, vS; out float vK;
void main(){
  int i=int(aIndex);
  vec4 a=texelFetch(uFrames,ivec2(i,0),0), n=texelFetch(uFrames,ivec2(i,1),0), b=texelFetch(uFrames,ivec2(i,2),0);
  vP=a.xyz+b.xyz*aRing.x*uSize.x+n.xyz*aRing.y*uSize.y;
  vN=b.xyz*aRing.z+n.xyz*aRing.w; vB=b.xyz; vT=cross(n.xyz,b.xyz);
  vS=vec3(n.w,aRing.x+.5,aRing.w); vK=a.w;
  gl_Position=uView*vec4(vP,1.);
}`;
const COVER = `#version 300 es
precision highp float;
in vec3 vS; uniform sampler2D uRamp; uniform vec2 uHeat; out vec4 o;
void main(){ float t=uHeat.x+uHeat.y*(vS.x-${MIDDLE.toFixed(1)}); o=vec4(mix(vec3(.16,.24,.33),texture(uRamp,vec2(clamp(t,.004,.996),.5)).rgb,smoothstep(0.,.05,t)),1.); }`;
const SCREEN = `#version 300 es
out vec2 vUV; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vUV=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const BLUR = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform vec2 uStep; out vec4 o;
void main(){ vec4 sum=vec4(0.); float total=0.; for(int i=-14;i<=14;i++){ float k=float(i)/6.5, g=exp(-.5*k*k); sum+=texture(uTex,vUV+uStep*float(i))*g; total+=g; } o=sum/total; }`;
const FLOOR = `#version 300 es
precision highp float;
uniform mat4 uView,uLight; uniform vec3 uPlane; out vec3 vL;
void main(){ vec2 c=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.); vec4 p=vec4(c*uPlane.xy,uPlane.z,1.); vL=(uLight*p).xyz*.5+.5; gl_Position=uView*p; }`;
const SHADE = `#version 300 es
precision highp float;
in vec3 vL; uniform sampler2D uTex; uniform vec4 uShade; uniform float uBounce; out vec4 o;
void main(){ vec2 e=smoothstep(vec2(0.),vec2(.06),vL.xy)*smoothstep(vec2(0.),vec2(.06),1.-vL.xy); vec4 m=texture(uTex,vL.xy)*e.x*e.y; float a=uShade.a*m.a; o=vec4(mix(uShade.rgb,pow(m.rgb/max(m.a,.001),vec3(1./2.2))*.62,uBounce)*a,a); }`;
const METAL = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP,vN,vB,vT,vS; in float vK; out vec4 o;
uniform vec3 uEye,uRecord,uScan; uniform vec2 uHeat,uSize; uniform mat4 uLight;
uniform sampler2DShadow uDepth; uniform sampler2D uPrint,uRamp,uMark;
uniform float uTile,uClock,uNight,uFlow,uTurned;
const float PI=3.14159265;
float panel(vec3 d, vec3 l, vec3 up, vec2 size, float soft){
  float z=dot(d,l); if(z<=.02) return 0.; vec2 q=vec2(dot(d,up),dot(d,cross(l,up)))/z;
  vec2 a=smoothstep(size+soft,size-soft,abs(q)); return a.x*a.y;
}
// The room the metal reflects: a wide key light, two slim edge lights and dark flags between them.
vec3 room(vec3 d, float r){
  float drift=sin(uClock*.31)*.13, sky=smoothstep(-.5-r,.95+r,d.y);
  vec3 c=mix(mix(vec3(.075,.10,.14),vec3(.47,.525,.59),sky),mix(vec3(.008,.015,.026),vec3(.04,.072,.115),sky),uNight);
  c*=1.-.68*smoothstep(.30+r,.0,abs(d.y+.10));
  c*=1.-.62*smoothstep(.36+r,.0,abs(d.x-.40-drift))*smoothstep(-.1,.5,d.y);
  vec3 k=normalize(vec3(-.50+drift,.78,.50)), ku=vec3(.85,.2,.45);
  c+=vec3(1.5,1.48,1.43)*panel(d,k,normalize(ku-k*dot(ku,k)),vec2(.38,.25),.20+r);
  vec3 f=normalize(vec3(.62+drift,.62,.48));
  c+=vec3(.95,1.02,1.1)*panel(d,f,normalize(ku-f*dot(ku,f)),vec2(.13,.5),.14+r);
  vec3 a=normalize(vec3(.95,.06+drift*.4,.30));
  c+=vec3(1.5,1.6,1.7)*panel(d,a,normalize(cross(a,vec3(0.,1.,0.))),vec2(.10,1.2),.05+r);
  vec3 b=normalize(vec3(-.96,.02,.28));
  c+=vec3(1.1,1.08,1.02)*panel(d,b,normalize(cross(b,vec3(0.,1.,0.))),vec2(.07,1.2),.05+r);
  float wave=.5+.5*cos(6.2832*((d.x*1.1-d.z*.18+drift*.5)*.95+.12));
  c+=vec3(.66,.69,.73)*wave*wave*smoothstep(.10,.55,d.y)*smoothstep(1.04,.78,d.y)*(1.-.6*uNight);
  c+=vec3(1.2,1.26,1.32)*panel(d,normalize(vec3(.1+drift,.98,-.30)),vec3(1.,0.,0.),vec2(2.2,.08),.07+r);
  return c;
}
float lit(vec3 p, vec3 n){
  vec3 q=(uLight*vec4(p+n*.012,1.)).xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.;
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*2.*PI, s=0.;
  for(int i=0;i<14;i++){ float f=float(i)+.5, r=sqrt(f/14.)*.011, t=a+f*2.39996; s+=texture(uDepth,vec3(q.xy+vec2(cos(t),sin(t))*r,q.z-.0012)); }
  return s/14.;
}
// Compress brightness without shifting hue, so saffron stays saffron under the key light.
vec3 expose(vec3 c){ float m=max(c.r,max(c.g,c.b))+1e-5; vec3 h=c/m; h=mix(h,vec3(1.),smoothstep(1.3,5.,m)*.7); return h*(1.-exp(-1.42*m)); }
void main(){
  vec3 V=normalize(uEye-vP), N=normalize(vN), B=normalize(vB), T=normalize(vT);
  float face=vS.z, plate=smoothstep(.55,.95,abs(face)); bool front=face>0.;
  // Read both faces the right way up, whether the strip was folded over or twisted over.
  bool twisted=!front&&uTurned>.5; float v=twisted?1.-vS.y:vS.y, m=vS.x-uFlow;
  vec4 ink=texture(uPrint,vec2((front||twisted?m:-m)/uTile,v));
  float grain=ink.b-.5;
  N=normalize(N+(B*grain*.17+T*(sin(vS.x*5.1)*.006+sin(vS.x*11.7+1.3)*.004))*plate);
  float NV=clamp(dot(N,V),.001,1.);
  float t=uHeat.x+uHeat.y*(vS.x-${MIDDLE.toFixed(1)})+(vS.y-.5)*.16*abs(uHeat.y);
  float oxide=smoothstep(-.015,.05,t);
  vec3 heat=texture(uRamp,vec2(clamp(clamp(t,0.,1.)+(1.-NV)*.07-.02*grain,.004,.996),.5)).rgb;
  vec3 steel=vec3(.635,.66,.69);
  float etch=ink.r*plate, line=ink.g*plate;
  vec2 ruv=vec2((vS.x-uRecord.x)/uRecord.y,v); if(!front&&!twisted) ruv.x=1.-ruv.x;
  vec2 dx=dFdx(ruv), dy=dFdy(ruv);
  if(uRecord.z>0.&&ruv.x>0.&&ruv.x<1.){
    line*=1.-.82*uRecord.z*smoothstep(0.,.03,ruv.x)*smoothstep(1.,.97,ruv.x)*smoothstep(.2,.26,v)*smoothstep(.8,.74,v);
    // Red is cut into the upper face and green into the underside.
    vec2 cut=textureGrad(uMark,ruv,dx,dy).rg; etch=max(etch,(front?cut.r:cut.g)*plate*uRecord.z);
  }
  // Etching cuts through the colour to bright metal, and darkens bare steel.
  vec3 F0=mix(steel,heat,oxide);
  F0=mix(F0,mix(vec3(.05,.085,.135),vec3(.95,.97,.98),oxide),etch*.94);
  F0*=1.-line*mix(.40,.32,oxide);
  float rough=mix(.10,.16,oxide)+.06*line+.05*etch;
  vec3 spec=vec3(0.); float total=0.;
  for(int i=-4;i<=4;i++){ float k=float(i)/4., w=exp(-2.2*k*k); vec3 n=normalize(N+B*k*mix(.02,.34,plate)); spec+=room(normalize(reflect(-V,n)+vP*vec3(.52,.24,.2)),rough)*w; total+=w; }
  spec=spec/total*(1.+grain*mix(.62,.40,oxide)*plate);
  vec3 F=F0+(1.-F0)*pow(1.-NV,5.)*.85;
  float seen=lit(vP,N), soft=clamp(dot(N,normalize(vec3(-.45,.8,.62)))*.6+.4,0.,1.);
  float ao=1.-.55*clamp(vK*sign(face)*uSize.x*.55,0.,1.)*plate;
  vec3 satin=mix(steel*.23,heat*.56,oxide)*mix(vec3(1.),vec3(.35,.42,.5),uNight);
  satin=mix(satin,mix(vec3(.035,.055,.085),vec3(.74,.765,.785),oxide),etch*.92);
  vec3 c=spec*F*mix(.46,1.,seen)*ao+satin*(soft*mix(.35,1.,seen)+.22)*ao*.62;
  c*=1.-.62*etch*(1.-oxide);
  // A single reading light passes along the strip during preflight.
  float beam=(vS.x-uScan.x)/uScan.y; c+=mix(vec3(.9,.95,1.),heat+.35,oxide)*exp(-beam*beam)*uScan.z*(.35+.65*NV)*plate;
  o=vec4(pow(expose(c),vec3(1./2.2)),1.);
}`;

function program(gl, vertex, fragment) {
  const id = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(id).map(shader => gl.getShaderInfoLog(shader)).join('\n') || gl.getProgramInfoLog(id));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(id, i); at[name] = gl.getUniformLocation(id, name); }
  return { id, at };
}

// Blend the colour stops in OKLab so saffron reaches teal through clean greens, not mud.
const linear = byte => { const v = byte / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
function lab(hex) {
  const n = parseInt(hex.slice(1), 16), r = linear(n >> 16), g = linear(n >> 8 & 255), b = linear(n & 255);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function rgb([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
export const HEAT = [[0, '#f28a00'], [.2, '#fd990a'], [.38, '#e3ae1c'], [.52, '#93b53c'], [.68, '#169f78'], [1, '#00837c']];
function ramp(stops) {
  const out = new Float32Array(1024), tones = stops.map(([at, hex]) => [at, lab(hex)]);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 1;
    while (k < tones.length - 1 && tones[k][0] < t) k++;
    const [a, from] = tones[k - 1], [b, to] = tones[k], f = Math.min(1, Math.max(0, (t - a) / (b - a)));
    out.set([...rgb(from.map((v, j) => v + (to[j] - v) * f)).map(v => Math.max(0, v)), 1], i * 4);
  }
  return out;
}

export function createMetal(canvas, { print, width = .5, thick = .016, shadow = 1024, keep = false, strict = true } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: keep, failIfMajorPerformanceCaveat: strict });
  if (!gl) return null;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const passes = { metal: program(gl, STRIP, METAL), cover: program(gl, STRIP, COVER), blur: program(gl, SCREEN, BLUR), floor: program(gl, FLOOR, SHADE) };

  // Cross-section: two flat faces joined by rolled edges.
  const ring = [], r = thick / width;
  for (let i = 0; i <= 6; i++) ring.push([-.5 + r + (1 - 2 * r) * i / 6, 1, 0, 1]);
  for (let i = 1; i < 6; i++) { const a = Math.PI * (.5 - i / 6); ring.push([.5 - r + r * Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) ring.push([.5 - r - (1 - 2 * r) * i / 6, -1, 0, -1]);
  for (let i = 1; i < 6; i++) { const a = -Math.PI * (.5 + i / 6); ring.push([-.5 + r + r * Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const around = ring.length, points = new Float32Array(SAMPLES * around * 5), faces = new Uint32Array((SAMPLES - 1) * around * 6 + (around - 2) * 6);
  for (let i = 0, o = 0; i < SAMPLES; i++) for (const corner of ring) { points.set([...corner, i], o); o += 5; }
  let count = 0;
  for (let i = 0; i < SAMPLES - 1; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; faces.set([a, a + around, b, b, a + around, b + around], count); count += 6; }
  for (const i of [0, SAMPLES - 1]) for (let j = 1; j < around - 1; j++) { faces.set([i * around, i * around + j, i * around + j + 1], count); count += 3; }
  const strip = gl.createVertexArray(), bare = gl.createVertexArray();
  gl.bindVertexArray(strip);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const texture = (min, wrap, fill) => {
    const id = gl.createTexture(), mip = min === gl.LINEAR_MIPMAP_LINEAR;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, id); fill();
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(12, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return id;
  };
  const empty = (format, w, h, kind, type) => () => gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, kind, type, null);
  const frames = texture(gl.NEAREST, gl.CLAMP_TO_EDGE, empty(gl.RGBA32F, SAMPLES, 3, gl.RGBA, gl.FLOAT));
  const colours = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 1, 0, gl.RGBA, gl.FLOAT, ramp(HEAT)));
  const paper = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print));
  const depth = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => { empty(gl.DEPTH_COMPONENT24, shadow, shadow, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT)(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); });
  const flat = size => texture(gl.LINEAR, gl.CLAMP_TO_EDGE, empty(gl.RGBA8, size, size, gl.RGBA, gl.UNSIGNED_BYTE));
  const target = (colour, attach) => { const id = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, id); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0); attach?.(); return id; };
  const SOFT = 256, GROUND = 512, cast = flat(GROUND), across = flat(SOFT), down = flat(SOFT);
  const toLight = target(flat(shadow), () => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0));
  const toGround = target(cast, () => { gl.bindRenderbuffer(gl.RENDERBUFFER, gl.createRenderbuffer()); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, GROUND, GROUND); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, gl.getParameter(gl.RENDERBUFFER_BINDING)); });
  const toAcross = target(across), toDown = target(down);
  const marks = new Map(), blank = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)));

  const data = new Float32Array(SAMPLES * 12), eye = EYE;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function lamp(aspect, direction) {
    const length = Math.hypot(...direction), z = direction.map(v => v / length), side = Math.hypot(z[2], z[0]);
    const x = [z[2] / side, 0, -z[0] / side], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], centre = [0, 0, -.1];
    const w = Math.max(1.9, aspect * 1.12 + .3), h = 2.1, d = 5;
    return new Float32Array([x[0] / w, y[0] / h, -z[0] / d, 0, x[1] / w, y[1] / h, -z[1] / d, 0, x[2] / w, y[2] / h, -z[2] / d, 0, -dot(x, centre) / w, -dot(y, centre) / h, dot(z, centre) / d, 1]);
  }
  const bind = (unit, id, at) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, id); gl.uniform1i(at, unit); };

  return {
    gl,
    // Upload the lettering for one step; the same key replaces it.
    setRecord(key, source) {
      const old = marks.get(key);
      marks.set(key, texture(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, source)));
      if (old) gl.deleteTexture(old);
    },
    render({ fold, pose, heat = [.35, .23], clock = 0, night = 0, flow = 0, turned = 0, record, scan = [0, 1, 0], floor = -.42, shade = [.09, .22, .36, .27], bounce = .55, blur = .0034, sun = [-.16, .42, .9] }) {
      const scale = pose.scale || 1, size = [width * scale, thick * scale], aspect = canvas.width / canvas.height, near = .5, far = eye + 8;
      trace(fold, pose, data);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frames); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SAMPLES, 3, gl.RGBA, gl.FLOAT, data);
      const view = new Float32Array([eye / aspect, 0, 0, 0, 0, eye, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, -eye * (far + near) / (near - far) + 2 * far * near / (near - far), eye]);
      const high = lamp(aspect, [-.42, .74, .62]), low = lamp(aspect, sun);
      const paint = (pass, fbo, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.useProgram(pass.id); return pass.at; };
      const sheet = () => gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_INT, 0);

      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.bindVertexArray(strip);
      for (const [fbo, light, pixels] of [[toLight, high, shadow], [toGround, low, GROUND]]) {
        const u = paint(passes.cover, fbo, pixels, pixels);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        bind(0, frames, u.uFrames); bind(1, colours, u.uRamp); gl.uniform2fv(u.uHeat, heat); gl.uniform2fv(u.uSize, size); gl.uniformMatrix4fv(u.uView, false, light);
        sheet();
      }
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(bare);
      for (const [fbo, source, x, y] of [[toAcross, cast, blur, 0], [toDown, across, 0, blur * 1.25]]) {
        const u = paint(passes.blur, fbo, SOFT, SOFT);
        bind(0, source, u.uTex); gl.uniform2f(u.uStep, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      let u = paint(passes.floor, null, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uLight, false, low); gl.uniform3f(u.uPlane, aspect * 1.5 + .4, 1.9, floor); gl.uniform4fv(u.uShade, shade); gl.uniform1f(u.uBounce, bounce);
      bind(0, down, u.uTex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(strip);
      u = paint(passes.metal, null, canvas.width, canvas.height);
      bind(0, frames, u.uFrames); bind(1, depth, u.uDepth); bind(2, paper, u.uPrint); bind(3, colours, u.uRamp); bind(4, marks.get(record?.key) || blank, u.uMark);
      gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uLight, false, high); gl.uniform3f(u.uEye, 0, 0, eye);
      gl.uniform2fv(u.uSize, size); gl.uniform2fv(u.uHeat, heat); gl.uniform1f(u.uTile, width * 32 / 3); gl.uniform1f(u.uClock, clock); gl.uniform1f(u.uNight, night); gl.uniform1f(u.uFlow, flow); gl.uniform1f(u.uTurned, turned);
      gl.uniform3fv(u.uScan, scan); gl.uniform3f(u.uRecord, record?.at ?? 0, record?.length ?? LENGTH, record?.mix ?? 0);
      sheet(); gl.bindVertexArray(null);
    },
  };
}
