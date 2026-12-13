// Draws one strip of anodised metal with WebGL2. Bare steel takes colour where the
// settlement has reached it: saffron first, teal once it has settled. The metal is brushed
// along its length, sealed under a clear oxide, and lit by the room in studio.js.
import { EYE, LENGTH, MIDDLE, SAMPLES, drawnBorder, facing, trace } from './fold.js';
import { drawSigns } from './surface.js';
import { SOFT, bake } from './studio.js';

const STRIP = `#version 300 es
precision highp float;
layout(location=0) in vec4 aRing; layout(location=1) in float aIndex;
uniform highp sampler2D uFrames; uniform mat4 uView; uniform vec2 uSize;
out vec3 vP, vN, vB, vT, vS; out vec2 vX;
void main(){
  int i=int(aIndex);
  vec4 a=texelFetch(uFrames,ivec2(i,0),0), n=texelFetch(uFrames,ivec2(i,1),0), b=texelFetch(uFrames,ivec2(i,2),0), x=texelFetch(uFrames,ivec2(i,3),0);
  vP=a.xyz+b.xyz*aRing.x*uSize.x+n.xyz*aRing.y*uSize.y;
  vN=b.xyz*aRing.z+n.xyz*aRing.w; vB=b.xyz; vT=cross(n.xyz,b.xyz);
  vS=vec3(n.w,aRing.x+.5,aRing.w); vX=aRing.w>0.?x.xy:x.zw;
  gl_Position=uView*vec4(vP,1.);
}`;
// How a surface is lit, shared by the strip and the coin it carries: the room it reflects, how
// blurred that is, the key light's shadow and how the picture is exposed.
const LIGHT = `const float PI=3.14159265;
// The room is a picture of every direction, flat about the one that points at the viewer.
// The lamps drift a little, so the room is turned before it is read.
vec3 room(vec3 d, float level){
  d=normalize(d); d.xz=mat2(uDrift.x,-uDrift.y,uDrift.y,uDrift.x)*d.xz;
  vec2 at=d.xy; float z=d.z; if(z<-.6){ at=normalize(at+1e-5)*.8; z=-.6; }
  vec4 seen=textureLod(uRoom,at/(1.+z)*.25+.5,level);
  return seen.rgb*uLamps+uWalls*seen.a;
}
float blurred(float soft){ return soft<${SOFT[1]}?soft/${SOFT[1]}:1.+log2(soft/${SOFT[1]}); }
float lit(vec3 p, vec3 n){
  vec3 q=(uLight*vec4(p+n*.012,1.)).xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.;
  // Eight looks around the point, each turned on from the last by the golden angle.
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*2.*PI, s=0.;
  vec2 arm=vec2(cos(a),sin(a))*.011;
  for(int i=0;i<8;i++){ s+=texture(uDepth,vec3(q.xy+arm*sqrt((float(i)+.5)/8.),q.z-.0012)); arm=mat2(-.7373688,.6754903,-.6754903,-.7373688)*arm; }
  return s/8.;
}
// Compress brightness without shifting hue, so saffron stays saffron under the key light.
vec3 expose(vec3 c){ float m=max(c.r,max(c.g,c.b))+1e-5; vec3 h=c/m; h=mix(h,vec3(1.),smoothstep(1.4,6.,m)*.72); return h*(1.-exp(-1.42*m)); }
`;
// How settled the strip is at a point along it. Left alone, a strip runs evenly from steel
// through saffron to teal. A payment under way says more: the strip is warm up to one line
// (uWarm: where, how warm, how much of that shows) and settled between two others (uCool: from,
// to, how settled, how much). Every such line leans across the strip as the border does.
const SETTLED = `uniform vec2 uHeat; uniform vec3 uWarm; uniform vec4 uCool;
float heatAt(float s, float lean){
  float t=uHeat.x+uHeat.y*(s-${MIDDLE.toFixed(1)})+lean*abs(uHeat.y), at=s+lean;
  t=mix(t,uWarm.y,uWarm.z*(1.-smoothstep(-.012,.012,at-uWarm.x)));
  return mix(t,uCool.z,uCool.w*smoothstep(-.012,.012,at-uCool.x)*(1.-smoothstep(-.012,.012,at-uCool.y)));
}`;
// What the strip looks like from a lamp: how settled it is, whether it is coloured at all, and
// how far in front of the page it stands.
const COVER = `#version 300 es
precision highp float;
in vec3 vP, vS; ${SETTLED} uniform float uFloor; out vec4 o;
void main(){ float t=heatAt(vS.x,0.); o=vec4(clamp(t,0.,1.),smoothstep(0.,.05,t),clamp((vP.z-uFloor)*.5,0.,1.),1.); }`;
const SCREEN = `#version 300 es
out vec2 vUV; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vUV=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const blur = taps => `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform vec2 uStep; out vec4 o;
void main(){ vec4 sum=vec4(0.); float total=0.; for(int i=-${taps};i<=${taps};i++){ float k=float(i)/${(taps / 2.15).toFixed(2)}, g=exp(-.5*k*k); sum+=texture(uTex,vUV+uStep*float(i))*g; total+=g; } o=sum/total; }`;
const FLOOR = `#version 300 es
precision highp float;
uniform mat4 uView,uLight; uniform vec3 uPlane; out vec3 vL;
void main(){ vec2 c=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.); vec4 p=vec4(c*uPlane.xy,uPlane.z,1.); vL=(uLight*p).xyz*.5+.5; gl_Position=uView*p; }`;
// The shadow on the page. Close to the page it is tight and dark; under a part of the strip
// that stands away it spreads and thins. The metal also throws some of its colour back.
const SHADE = `#version 300 es
precision highp float;
in vec3 vL; uniform sampler2D uNear,uFar,uHalo,uRamp; uniform vec4 uShade; uniform float uBounce,uSpill; out vec4 o;
vec3 tone(vec4 m){ float a=max(m.a,.001); return pow(mix(vec3(.16,.24,.33),texture(uRamp,vec2(clamp(m.r/a,.004,.996),.5)).rgb,clamp(m.g/a,0.,1.)),vec3(1./2.2)); }
void main(){
  vec2 e=smoothstep(vec2(0.),vec2(.06),vL.xy)*smoothstep(vec2(0.),vec2(.06),1.-vL.xy); float edge=e.x*e.y;
  vec4 near=texture(uNear,vL.xy)*edge, far=texture(uFar,vL.xy)*edge, halo=texture(uHalo,vL.xy)*edge;
  float away=smoothstep(.08,.5,far.b/max(far.a,.001)*2.);
  float a=uShade.a*mix(near.a*1.1,far.a,away), spill=uSpill*halo.a*(1.-.5*a);
  vec3 lent=tone(halo), c=mix(uShade.rgb,lent*.62,uBounce);
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  o=vec4(c*a*(1.-spill)+lent*spill,a+spill-a*spill)*(1.+grain*.03);
}`;
const METAL = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 vP,vN,vB,vT,vS; in vec2 vX; out vec4 o;
uniform vec3 uEye,uRecord,uScan,uWalls,uBorder,uReveal; uniform vec2 uSize,uDrift; uniform vec3 uTrade; uniform mat4 uLight;
${SETTLED}
uniform sampler2DShadow uDepth; uniform sampler2D uPrint,uRamp,uMark,uRoom;
uniform float uTile,uFlow,uTurned,uLamps,uGap,uGlow,uLater,uQuiet,uSide;
${LIGHT}
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
// The print holds two letterings: red for the side a payment is funded from, alpha for the
// side it is delivered to.
float lettered(vec4 ink, float side){ return mix(ink.r,ink.a,side); }
// A record holds three: red is cut into the upper face, green into the underside, and blue is
// what the upper face says later, once the payment it records is matched.
float written(vec3 cut, bool front, float later){ return front?mix(cut.r,cut.b,later):cut.g; }
// Brushing: fine lines that run the length of the strip, never two alike.
float brushed(float y, float lines){
  float i=floor(y*lines), f=fract(y*lines);
  return (mix(hash(i),hash(i+1.),f*f*(3.-2.*f))-.5)*(1.-smoothstep(.22,.55,lines*fwidth(y)));
}
void main(){
  vec3 V=normalize(uEye-vP), G=normalize(vN), B=normalize(vB), T=normalize(vT);
  float face=vS.z, plate=smoothstep(.55,.95,abs(face)); bool front=face>0.;
  // Read both faces the right way up, whether the strip was folded over or twisted over.
  bool twisted=!front&&uTurned>.5; float v=twisted?1.-vS.y:vS.y, m=vS.x-uFlow;
  vec2 at=vec2((front||twisted?m:-m)/uTile,v), ax=dFdx(at), ay=dFdy(at);
  vec4 ink=texture(uPrint,at);
  float grain=(ink.b-.5)+brushed(vS.y+.004*sin(vS.x*2.3),150.)*.5+brushed(vS.y,46.)*.2;
  float t=heatAt(vS.x,(vS.y-.5)*.16);
  float oxide=smoothstep(-.015,.05,t);
  // A payment is delivered beyond the border (uBorder: where it is, which way a payment runs
  // across it, how plainly it is drawn), and the lettering changes sides there: sharply, along
  // a slanted line. Which side is the rupee's depends on which way the payment runs.
  float along=uBorder.y*(vS.x-uBorder.x)+(vS.y-.5)*.16, fine=max(.0026,fwidth(along)), past=smoothstep(-fine,fine,along), side=mix(1.-past,past,front?uTrade.x:uTrade.y);
  // A strip that tells a payment keeps one rule of small print and gives up the other.
  float ruled=1.-uQuiet*smoothstep(.76,.8,v);
  float etch=lettered(ink,side)*plate*ruled, line=ink.g*plate;
  // The border is cut there too: one fine line from rule to rule, on that slant. A coin
  // lying across it is one currency on this side and another on that.
  float border=(1.-smoothstep(fine*.5,fine*1.25,abs(along)))*smoothstep(.052,.07,v)*smoothstep(.948,.93,v)*uBorder.z*smoothstep(.02,.008,fine);
  // How steeply the lettering falls away, read from the print itself: across one pixel of
  // the screen or one of the print, whichever is the larger.
  vec2 reach=max(1./vec2(textureSize(uPrint,0)),.7*vec2(length(vec2(ax.x,ay.x)),length(vec2(ax.y,ay.y))));
  float coarse=log2(max(reach.x*float(textureSize(uPrint,0).x),reach.y*float(textureSize(uPrint,0).y)));
  vec2 fall=vec2(lettered(textureLod(uPrint,at+vec2(reach.x,0.),coarse),side)-lettered(textureLod(uPrint,at-vec2(reach.x,0.),coarse),side),lettered(textureLod(uPrint,at+vec2(0.,reach.y),coarse),side)-lettered(textureLod(uPrint,at-vec2(0.,reach.y),coarse),side))/(2.*reach);
  vec2 rise=vec2(dot(fall,ax),dot(fall,ay))*plate*ruled;
  vec2 ruv=vec2((vS.x-uRecord.x)/uRecord.y,v); if(!front&&!twisted) ruv.x=1.-ruv.x;
  // A record has the middle of the strip to itself, and a little more at each end: the line
  // work stands back, the coins go and the border does not cross it. A strip that is all
  // record is kept clear from end to end.
  float lead=.11/uRecord.y, held=max(uTrade.z,uRecord.z*smoothstep(-lead,-.2*lead,ruv.x)*smoothstep(1.+lead,1.+.2*lead,ruv.x));
  float band=smoothstep(.2,.26,v)*smoothstep(.8,.74,v), cleared=held*band, away=max(cleared,uTrade.z*band);
  line*=1.-.82*cleared; etch*=1.-away; rise*=1.-away; border*=1.-held;
  if(uRecord.z>0.&&ruv.x>0.&&ruv.x<1.){
    // The later writing takes over along a line that leans as the border does (uLater: how
    // far along the strip the match has come back).
    vec2 rx=dFdx(ruv), ry=dFdy(ruv), far=max(1./vec2(textureSize(uMark,0)),.7*vec2(length(vec2(rx.x,ry.x)),length(vec2(rx.y,ry.y))));
    float later=smoothstep(-.012,.012,vS.x+(vS.y-.5)*.16-uLater);
    #define CUT(by) written(textureGrad(uMark,ruv+by,rx,ry).rgb,uSide>0.?front:!front,later)
    // A record can show only behind something that carries it along (uReveal: where that is,
    // which way it goes, and whether to wait for it at all).
    float shown=mix(1.,smoothstep(-.02,.02,uReveal.y*(uReveal.x-vS.x)),uReveal.z);
    float cut=CUT(vec2(0.))*plate*uRecord.z*shown;
    if(cut>etch){
      etch=cut; fall=vec2(CUT(vec2(far.x,0.))-CUT(vec2(-far.x,0.)),CUT(vec2(0.,far.y))-CUT(vec2(0.,-far.y)))/(2.*far);
      rise=vec2(dot(fall,rx),dot(fall,ry))*plate*uRecord.z*shown;
    }
  }
  etch=max(etch,.85*border*plate);
  // A letter is cut into the metal, so its walls turn the light: one side of every stroke
  // catches a lamp and the other falls dark.
  vec3 px=dFdx(vP), py=dFdy(vP), r1=cross(py,G), r2=cross(G,px); float det=dot(px,r1);
  vec3 wall=sign(det)*(rise.x*r1+rise.y*r2)/(abs(det)+1e-9)*uSize.x*.0042;
  wall*=min(1.,1.3/(length(wall)+1e-5));
  vec3 N=normalize(G+(B*grain*.15+T*(sin(vS.x*5.1)*.012+sin(vS.x*11.7+1.3)*.008))*plate+wall);
  float NV=clamp(dot(N,V),.001,1.);
  vec3 dye=texture(uRamp,vec2(clamp(clamp(t,0.,1.)+(1.-NV)*.07-.02*grain,.004,.996),.5)).rgb;
  vec3 steel=vec3(.5,.525,.56);
  // Etching cuts through the colour to bright metal, and darkens bare steel.
  vec3 F0=mix(steel,dye,oxide);
  F0=mix(F0,mix(vec3(.05,.085,.135),vec3(.95,.97,.98),oxide),etch*.94);
  F0*=1.-line*mix(.40,.32,oxide);
  float soft=mix(.085,.115,oxide)+.04*line+.16*etch, spread=mix(.02,.21,plate)*(1.-.55*etch);
  // The lamps are near, so what a point reflects depends on where it is on the strip.
  vec3 place=vP*vec3(.52,.24,.2), base=vec3(0.), coat=vec3(0.); float total=0., level=blurred(soft);
  for(int i=-2;i<=2;i++){ float k=float(i)/2., w=exp(-2.*k*k); base+=room(reflect(-V,normalize(N+B*k*spread))+place,level)*w; total+=w; }
  base/=total;
  // An engraved line is a groove; it shows a different part of the room than the face it is cut in.
  if(line>.02) base=mix(base,room(reflect(-V,normalize(N+T*.32))+place,level),line*.6);
  // The seal over the colour is smooth, so it shows the lamps nearly as they are.
  coat=room(reflect(-V,normalize(mix(G,N,.45)+wall*.4))+place,blurred(.042));
  vec3 around=room(N,blurred(.95));
  // Where the strip lies over itself, a face reflects the strip and not the room.
  float tn=heatAt(vX.y,0.), cover=vX.x*plate, met=cover*smoothstep(.08,.65,NV);
  vec3 other=mix(steel,texture(uRamp,vec2(clamp(tn,.004,.996),.5)).rgb,smoothstep(-.015,.05,tn))*mix(.62,.16,cover)*uGap;
  base=mix(base,other,met); coat=mix(coat,other,met); around=mix(around,other*1.3,cover*.85);
  float key=mix(.5,1.,lit(vP,G));
  float glance=pow(1.-NV,5.);
  vec3 F=F0+(1.-F0)*glance*.85;
  // The sealed oxide over the colour reflects a little of everything, more at a glancing angle.
  float seal=(.04+.96*glance)*oxide*(1.-etch)*plate*.9;
  float satin=mix(.05,.14,oxide)*(1.+1.4*etch);
  vec3 c=(base*key*(1.+grain*mix(.5,.34,oxide)*plate)*F+around*F0*satin*mix(.7,1.,key))*(1.-seal)+coat*key*seal;
  c*=1.-.5*etch*(1.-oxide);
  // A lamp does not burn out the colour a record is cut in: there the cut metal stays the
  // brightest thing, so the record can be read in any light. It eases off well past its ends.
  float span=.9/uRecord.y, kept=max(uTrade.z,uRecord.z*smoothstep(-span,0.,ruv.x)*smoothstep(1.+span,1.,ruv.x))*oxide*plate*(1.-etch);
  float most=max(c.r,max(c.g,c.b)); c*=mix(1.,min(1.,(1.35+.22*max(most-1.35,0.))/max(most,1e-4)),kept);
  // A single reading light passes along the strip during preflight.
  float beam=(vS.x-uScan.x)/uScan.y; c+=mix(vec3(.9,.95,1.),dye+.35,oxide)*exp(-beam*beam)*uScan.z*(.35+.65*NV)*plate;
  if(uGlow>.5){ float peak=max(c.r,max(c.g,c.b)); o=vec4(mix(c/max(peak,1e-4),vec3(1.),.45)*(1.-exp(-.55*max(peak-1.7,0.))),1.); return; }
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  o=vec4(pow(expose(c),vec3(1./2.2))+noise/255.,1.);
}`;
// The coin a payment travels in, turned on a lathe: every part of its outline is a ring of
// quads around it. Six-sided while it holds digital dollars and round once it holds rupees:
// `uRound` runs from one to the other, and the faces, the rim and the edge all follow.
const COIN = `#version 300 es
precision highp float;
layout(location=0) in vec4 aLathe; layout(location=1) in vec2 aBend;
uniform mat4 uView, uModel; uniform float uRound, uRadius;
out vec3 vP, vN; out vec2 vF; out float vRho, vPart;
const float SIXTH=1.04719755;
void main(){
  float a=aLathe.x*6.28318531, s=mod(a-1.57079633,SIXTH)-SIXTH*.5, k=1.05*cos(SIXTH*.5);
  float r=mix(k/cos(s),1.,uRound), dr=mix(k*sin(s)/(cos(s)*cos(s)),0.,uRound);
  vec2 dir=vec2(cos(a),sin(a)), outward=normalize(r*dir+dr*vec2(sin(a),-cos(a)));
  vec2 at=dir*r*aLathe.y*uRadius;
  vP=(uModel*vec4(at,aLathe.z,1.)).xyz; vN=mat3(uModel)*vec3(outward*aBend.x,aBend.y);
  vF=at/uRadius; vRho=aLathe.y; vPart=aLathe.w;
  gl_Position=uView*vec4(vP,1.);
}`;
// The coin as a lamp sees it, or as the glow does: in the glow it only hides what is behind it.
const COIN_COVER = `#version 300 es
precision highp float;
in vec3 vP; uniform float uFloor,uBlack; out vec4 o;
void main(){ o=uBlack>.5?vec4(0.,0.,0.,1.):vec4(0.,0.,clamp((vP.z-uFloor)*.5,0.,1.),1.); }`;
// Its body is anodised the ink of the page; the rim, the edge and the raised sign are cut back
// to bright metal, so the sign reads at any angle. `uFace` says which sign is up.
const COIN_FACE = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; in vec2 vF; in float vRho, vPart; out vec4 o;
uniform vec3 uEye,uWalls,uX,uY; uniform vec2 uDrift; uniform mat4 uLight; uniform float uLamps,uFace,uRelief;
uniform sampler2D uSign,uRoom; uniform sampler2DShadow uDepth;
${LIGHT}
float height(vec2 q){ vec2 t=texture(uSign,q).rg; return mix(t.r,t.g,uFace); }
void main(){
  vec3 V=normalize(uEye-vP), G=normalize(vN), N=G;
  float field=1.-step(.5,vPart), rim=step(.5,vPart)*(1.-step(1.5,vPart)), edge=step(1.5,vPart);
  vec2 q=vec2(vF.x,-vF.y)*.5+.5, e=vec2(1.5/512.,0.);
  float h=height(q)*field;
  if(field>0.){ vec2 g=vec2(height(q+e.xy)-height(q-e.xy),height(q+e.yx)-height(q-e.yx))/(2.*e.x)*.5; N=normalize(G-(uX*g.x-uY*g.y)*uRelief); }
  float sign_=smoothstep(.3,.62,h), polish=max(max(rim,edge),sign_);
  vec3 F0=mix(vec3(.032,.055,.095),vec3(.9,.92,.95),polish);
  float NV=clamp(dot(N,V),.001,1.), glance=pow(1.-NV,5.);
  vec3 F=F0+(1.-F0)*glance*.85, place=vP*vec3(.52,.24,.2);
  float key=mix(.4,1.,lit(vP,G));
  vec3 c=room(reflect(-V,N)+place,blurred(mix(.16,.05,polish)))*F*key+room(N,blurred(.95))*F0*.14;
  // A clear lacquer over the dark body shows the lamps sharply, more at a glancing angle.
  c+=room(reflect(-V,G)+place,blurred(.035))*(.035+.6*glance)*(1.-polish)*key;
  // The bevel of the sign and the step of the rim fall dark where they turn from the lamps.
  c*=1.-.35*smoothstep(.06,.3,h)*(1.-sign_)*field;
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  o=vec4(pow(expose(c),vec3(1./2.2))+noise/255.,1.);
}`;
// The glow of the brightest reflections, added to the picture as a lens would add it.
const BLOOM = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform float uGain; out vec4 o;
void main(){ o=vec4(texture(uTex,vUV).rgb*uGain,0.); }`;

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

// One length of print, in strip units: the print is 32 wide to 3 high, and as high as the strip is wide.
export const printLength = (width = .5) => width * 32 / 3;

export function createMetal(canvas, { print, width = .5, thick = .016, shadow = 1024, keep = false, strict = true } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: keep, failIfMajorPerformanceCaveat: strict });
  if (!gl) return null;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const passes = { metal: program(gl, STRIP, METAL), cover: program(gl, STRIP, COVER), wide: program(gl, SCREEN, blur(14)), tight: program(gl, SCREEN, blur(4)), floor: program(gl, FLOOR, SHADE), bloom: program(gl, SCREEN, BLOOM), coin: program(gl, COIN, COIN_FACE), coinCover: program(gl, COIN, COIN_COVER) };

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

  // The coin's outline, from the middle of its face out over the rim and down its edge: each
  // part is [radial share, height] at both ends, the way it faces, and which part it is (field,
  // rim, edge, back). Heights are in strip units.
  const COIN_R = .165, COIN_T = .056, rimTop = COIN_T / 2, face = rimTop - .009, back = -COIN_T / 2, SIDES = 96;
  const coinOutline = [
    [0, face, .84, face, 0, 1, 0], [.84, face, .875, rimTop, -.84, .55, 1], [.875, rimTop, .962, rimTop, 0, 1, 1],
    [.962, rimTop, .99, rimTop - .005, .5, .87, 2], [.99, rimTop - .005, 1, rimTop - .015, .87, .5, 2], [1, rimTop - .015, 1, back + .01, 1, 0, 2],
    [1, back + .01, .97, back, .6, -.8, 2], [.97, back, 0, back, 0, -1, 3],
  ];
  const lathe = new Float32Array(coinOutline.length * (SIDES + 1) * 2 * 6), turns = new Uint16Array(coinOutline.length * SIDES * 6);
  coinOutline.forEach(([r0, z0, r1, z1, nr, nz, part], k) => {
    for (let j = 0; j <= SIDES; j++) for (const [end, r, z] of [[0, r0, z0], [1, r1, z1]]) lathe.set([j / SIDES, r, z, part, nr, nz], ((k * (SIDES + 1) + j) * 2 + end) * 6);
    for (let j = 0; j < SIDES; j++) { const a = (k * (SIDES + 1) + j) * 2; turns.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], (k * SIDES + j) * 6); }
  });
  const coinShape = gl.createVertexArray();
  gl.bindVertexArray(coinShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, lathe, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, turns, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const texture = (min, wrap, fill) => {
    const id = gl.createTexture(), mip = min === gl.LINEAR_MIPMAP_LINEAR;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, id);
    if (fill() !== false && mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(12, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return id;
  };
  const empty = (format, w, h, kind, type) => () => gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, kind, type, null);
  const frames = texture(gl.NEAREST, gl.CLAMP_TO_EDGE, empty(gl.RGBA32F, SAMPLES, 4, gl.RGBA, gl.FLOAT));
  const colours = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 1, 0, gl.RGBA, gl.FLOAT, ramp(HEAT)));
  const paper = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print));
  const signs = texture(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawSigns(512)));
  // Every copy of the room is given as it is; the smaller ones are blurred, not just shrunk.
  const room = texture(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, () => {
    const copies = bake();
    for (const [level, { size, data }] of copies.entries()) gl.texImage2D(gl.TEXTURE_2D, level, gl.RGBA16F, size, size, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, copies.length - 1);
    return false;
  });
  const depth = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => { empty(gl.DEPTH_COMPONENT24, shadow, shadow, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT)(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); });
  const flat = (w, h = w) => texture(gl.LINEAR, gl.CLAMP_TO_EDGE, empty(gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE));
  const deep = (w, h) => { const id = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, id); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); return id; };
  const target = (colour, attach) => { const id = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, id); if (colour) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0); attach?.(); return id; };
  const GROUND = 512, FAR = 256, HALO = 128, cast = flat(GROUND), nearA = flat(GROUND), nearB = flat(GROUND), farA = flat(FAR), farB = flat(FAR), haloA = flat(HALO), haloB = flat(HALO);
  const toLight = target(null, () => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); });
  const toGround = target(cast, () => gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep(GROUND, GROUND)));
  const to = new Map([nearA, nearB, farA, farB, haloA, haloB].map(colour => [colour, target(colour)]));
  // The glow is drawn at a quarter of the size of the picture, whatever that is.
  const glow = { w: 0, h: 0, a: flat(1), b: flat(1), depth: deep(1, 1) };
  glow.toA = target(glow.a, () => gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, glow.depth)); glow.toB = target(glow.b);
  const marks = new Map(), blank = texture(gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)));

  const data = new Float32Array(SAMPLES * 16), looks = data.subarray(SAMPLES * 12), eye = EYE;
  let folded = NaN;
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
    // Upload the lettering for one step; the same key replaces it. A canvas goes up as it is
    // held, four channels to a pixel: asked for three, a browser repacks every pixel first.
    setRecord(key, source) {
      const old = marks.get(key);
      marks.set(key, texture(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)));
      if (old) gl.deleteTexture(old);
    },
    // `night` runs from 0, the lit page, to 1, the dark one, and sets the shadow, the light the
    // strip throws back and its glow unless a scene names them.
    // `trade` says, for the upper face and the underside, whether a payment is delivered in
    // rupees (1) or funded in them (0). `calm` keeps the coins off a strip that is all record.
    // `warm` and `cool` colour the strip up to the lines a payment has reached, `border` is
    // where its lettering changes sides (by default, where an even strip turns teal), `later`
    // the line past which a record's upper face shows its later writing, and `quiet` how far
    // the strip has given up its second rule of small print.
    render({ fold, pose, heat = [.35, .23], warm = [0, 0, 0], cool = [0, 0, 0, 0], border = drawnBorder(heat), later = 1e3, quiet = 0, clock = 0, night = 0, flow = 0, turned = 0, trade = [1, 1], calm = 0, record, side = 1, reveal = [0, 1, 0], coin = null, scan = [0, 1, 0], floor = -.42, shade, bounce, blur: soften = .0034, sun = [-.16, .42, .9], spill, bloom }) {
      const dusk = (day, dark) => day + (dark - day) * night;
      shade ??= [dusk(.09, 0), dusk(.22, 0), dusk(.36, 0), dusk(.27, .34)]; bounce ??= dusk(.55, 1); spill ??= dusk(.035, .3); bloom ??= dusk(.32, .8);
      const scale = pose.scale || 1, size = [width * scale, thick * scale], aspect = canvas.width / canvas.height, near = .5, far = eye + 8;
      trace(fold, pose, data);
      // What the faces look at depends on the shape alone, so it is worked out again only
      // when the fold has changed.
      let shape = 0;
      for (let i = 0; i < SAMPLES; i += 3) shape += fold.bend[i] * (i % 11 + 1) + fold.roll[i] * (i % 7 + 3);
      if (shape !== folded) { facing(data, scale, width, looks); folded = shape; }
      // Where the coin lies: on the face `coin.side` names (1 the upper, -1 the underside), at
      // `coin.at` along the strip, its sign read the way that face reads. On the inside of a bend
      // it stands off the metal far enough to clear it; `lift` raises it further. `flip` turns it
      // half round where the strip has turned over, so that its sign still stands upright.
      let model = null, coinX, coinY;
      if (coin && coin.size > 0) {
        const at = Math.min(SAMPLES - 1.001, Math.max(0, coin.at / (LENGTH / (SAMPLES - 1)))), i = Math.floor(at), f = at - i, row = SAMPLES * 4;
        const read = offset => [0, 1, 2, 3].map(k => data[offset + i * 4 + k] * (1 - f) + data[offset + (i + 1) * 4 + k] * f);
        const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
        const [px, py, pz, curve] = read(0), n = unit(read(row)), w = read(row * 2), wn = w[0] * n[0] + w[1] * n[1] + w[2] * n[2];
        const b = unit([w[0] - wn * n[0], w[1] - wn * n[1], w[2] - wn * n[2]]), t = [n[1] * b[2] - n[2] * b[1], n[2] * b[0] - n[0] * b[2], n[0] * b[1] - n[1] * b[0]];
        const way = coin.side ?? -1, grown = scale * coin.size, radius = COIN_R * grown;
        const inside = curve * way > 0 ? 1 / Math.abs(curve) : 0, sag = inside > radius ? inside - Math.sqrt(inside * inside - radius * radius) : inside ? radius : 0;
        const off = thick * scale + COIN_T / 2 * grown + sag + (coin.lift ?? 0) * scale + .0015;
        const half = coin.flip ? -1 : 1;
        coinX = t.map(v => v * way * half); coinY = b.map(v => -v * half);
        const Z = n.map(v => v * way);
        model = new Float32Array([...coinX.map(v => v * grown), 0, ...coinY.map(v => v * grown), 0, ...Z.map(v => v * grown), 0, px + Z[0] * off, py + Z[1] * off, pz + Z[2] * off, 1]);
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frames); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SAMPLES, 4, gl.RGBA, gl.FLOAT, data);
      // The lens can be moved off its axis and its picture enlarged, which is how a strip
      // handed over from another page first stands exactly where that page showed it.
      const { zoom = 1, shiftX = 0, shiftY = 0 } = pose;
      const view = new Float32Array([zoom * eye / aspect, 0, 0, 0, 0, zoom * eye, 0, 0, -shiftX, -shiftY, (far + near) / (near - far), -1, shiftX * eye, shiftY * eye, -eye * (far + near) / (near - far) + 2 * far * near / (near - far), eye]);
      const high = lamp(aspect, [-.42, .74, .62]), low = lamp(aspect, sun);
      const paint = (pass, fbo, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.useProgram(pass.id); return pass.at; };
      const sheet = () => gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_INT, 0);
      const smear = (pass, from, mid, out, pixels, x, y) => {
        for (const [source, colour, dx, dy] of [[from, mid, x, 0], [mid, out, 0, y]]) {
          const u = paint(pass, to.get(colour), pixels, pixels);
          bind(0, source, u.uTex); gl.uniform2f(u.uStep, dx, dy); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };

      // The coin, for a lamp, for the glow or for the picture.
      const coined = (pass, fbo, pixels, lines, matrix, black = 0) => {
        if (!model) return;
        const u = paint(pass, fbo, pixels, lines);
        gl.bindVertexArray(coinShape);
        gl.uniformMatrix4fv(u.uView, false, matrix); gl.uniformMatrix4fv(u.uModel, false, model); gl.uniform1f(u.uRound, coin.round ?? 1); gl.uniform1f(u.uRadius, COIN_R);
        if (pass === passes.coin) {
          bind(0, signs, u.uSign); bind(1, room, u.uRoom); bind(2, depth, u.uDepth);
          gl.uniformMatrix4fv(u.uLight, false, high); gl.uniform3f(u.uEye, 0, 0, eye); gl.uniform3fv(u.uX, coinX); gl.uniform3fv(u.uY, coinY);
          gl.uniform1f(u.uFace, coin.face ?? 0); gl.uniform1f(u.uRelief, .032); gl.uniform2f(u.uDrift, Math.cos(drift), Math.sin(drift)); gl.uniform1f(u.uLamps, dusk(1, .9));
          gl.uniform3f(u.uWalls, dusk(1, .016), dusk(1.02, .03), dusk(1.05, .05));
        } else { gl.uniform1f(u.uFloor, floor); gl.uniform1f(u.uBlack, black); }
        gl.drawElements(gl.TRIANGLES, turns.length, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(strip);
      };
      const metalled = (fbo, pixels, lines, glowing) => {
        const u = paint(passes.metal, fbo, pixels, lines);
        bind(0, frames, u.uFrames); bind(1, depth, u.uDepth); bind(2, paper, u.uPrint); bind(3, colours, u.uRamp); bind(4, marks.get(record?.key) || blank, u.uMark); bind(5, room, u.uRoom);
        gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uLight, false, high); gl.uniform3f(u.uEye, 0, 0, eye);
        gl.uniform2fv(u.uSize, size); gl.uniform2fv(u.uHeat, heat); gl.uniform3fv(u.uWarm, warm); gl.uniform4fv(u.uCool, cool); gl.uniform3fv(u.uBorder, border); gl.uniform1f(u.uLater, later); gl.uniform1f(u.uQuiet, quiet); gl.uniform1f(u.uSide, side); gl.uniform3fv(u.uReveal, reveal); gl.uniform1f(u.uTile, printLength(width)); gl.uniform1f(u.uFlow, flow); gl.uniform1f(u.uTurned, turned); gl.uniform3f(u.uTrade, trade[0], trade[1], calm);
        gl.uniform2f(u.uDrift, Math.cos(drift), Math.sin(drift)); gl.uniform1f(u.uLamps, dusk(1, .9)); gl.uniform1f(u.uGap, dusk(1, .8)); gl.uniform1f(u.uGlow, glowing);
        gl.uniform3f(u.uWalls, dusk(1, .016), dusk(1.02, .03), dusk(1.05, .05));
        gl.uniform3fv(u.uScan, scan); gl.uniform3f(u.uRecord, record?.at ?? 0, record?.length ?? LENGTH, record?.mix ?? 0);
        sheet();
      };
      const w = Math.max(1, canvas.width >> 2), h = Math.max(1, canvas.height >> 2), drift = Math.sin(clock * .31) * .1;
      if (w !== glow.w || h !== glow.h) {
        Object.assign(glow, { w, h });
        for (const id of [glow.a, glow.b]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
        gl.bindRenderbuffer(gl.RENDERBUFFER, glow.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      }

      // Everything that is drawn aside comes first, so the picture itself is drawn in one go.
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.bindVertexArray(strip);
      for (const [fbo, light, pixels] of [[toLight, high, shadow], [toGround, low, GROUND]]) {
        const u = paint(passes.cover, fbo, pixels, pixels);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        bind(0, frames, u.uFrames); gl.uniform2fv(u.uHeat, heat); gl.uniform3fv(u.uWarm, warm); gl.uniform4fv(u.uCool, cool); gl.uniform2fv(u.uSize, size); gl.uniform1f(u.uFloor, floor); gl.uniformMatrix4fv(u.uView, false, light);
        sheet();
        coined(passes.coinCover, fbo, pixels, pixels, light);
      }
      // The strip once more, small, keeping only what glows.
      gl.bindFramebuffer(gl.FRAMEBUFFER, glow.toA); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      metalled(glow.toA, w, h, 1);
      coined(passes.coinCover, glow.toA, w, h, view, 1);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(bare);
      smear(passes.tight, cast, nearA, nearB, GROUND, soften * .42, soften * .52);
      smear(passes.wide, cast, farA, farB, FAR, soften, soften * 1.25);
      smear(passes.wide, farB, haloA, haloB, HALO, soften * 2.6, soften * 3.2);
      for (const [source, fbo, x, y] of [[glow.a, glow.toB, 1.1 / w, 0], [glow.b, glow.toA, 0, 1.1 / h]]) {
        const u = paint(passes.wide, fbo, w, h);
        bind(0, source, u.uTex); gl.uniform2f(u.uStep, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      // The page behind the strip, the strip, and its glow over both.
      let u = paint(passes.floor, null, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uLight, false, low); gl.uniform3f(u.uPlane, aspect * 1.5 + .4, 1.9, floor); gl.uniform4fv(u.uShade, shade); gl.uniform1f(u.uBounce, bounce); gl.uniform1f(u.uSpill, spill);
      bind(0, nearB, u.uNear); bind(1, farB, u.uFar); bind(2, haloB, u.uHalo); bind(3, colours, u.uRamp); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(strip);
      metalled(null, canvas.width, canvas.height, 0);
      coined(passes.coin, null, canvas.width, canvas.height, view);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(bare);
      u = paint(passes.bloom, null, canvas.width, canvas.height);
      bind(0, glow.a, u.uTex); gl.uniform1f(u.uGain, bloom); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    },
  };
}
