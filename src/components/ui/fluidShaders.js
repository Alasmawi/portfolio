// Shaders for CosmicFluid: a Stable Fluids solver (Stam 1999, as laid out
// for the GPU in GPU Gems ch. 38 and popularised on the web by Pavel
// Dobryakov's WebGL Fluid Simulation), plus two passes of our own:
//
//   FORM     pulls the dye toward the shapes the page asks for (the hero's
//            mass, the bodies beside the cards, the card in focus, the
//            Contact flood minus its islands), slowly, so the fluid carries
//            it and it never just snaps into place.
//   DISPLAY  turns the dye into a window onto space: a soft-thresholded
//            mask with a liquid edge, stars that bend at the rim and smear
//            along the flow, a nebula carried by the fluid, comets.
//
// Dye channels: r = how much space is here (the mask), g = the nebula
// tracer, injected where space forms and carried by the flow.
// Velocity is in simulation texels per second, y up.

export const BASE_VS = `precision highp float;
attribute vec2 aPosition;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
uniform vec2 texelSize;
void main(){
 vUv = aPosition*0.5 + 0.5;
 vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);
 vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y);
 gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const HEAD = `precision highp float; precision highp sampler2D;
varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
`;

const COMMON = `
const vec3 BONE = vec3(0.937, 0.914, 0.867);
const vec3 CARMINE = vec3(0.69, 0.071, 0.169);
const vec3 ROSE = vec3(0.918, 0.373, 0.439);
const vec3 DEEP = vec3(0.016, 0.017, 0.028);
uniform vec4 uKey[4]; uniform float uKeyOn;
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
 mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
float rectD(vec2 p, vec4 r){ return sdBox(p - (r.xy+r.zw)*0.5, (r.zw-r.xy)*0.5, 0.0); }
// Distance to the nearest island round a key item in Contact (negative inside).
float keyD(vec2 p){
 float d = 1e5;
 if (uKeyOn < 0.01) return d;
 for (int i = 0; i < 4; i++){ vec4 r = uKey[i]; if (r.z <= r.x) continue;
  vec2 c = (r.xy+r.zw)*0.5; vec2 h = (r.zw-r.xy)*0.5*uKeyOn + 22.0*uKeyOn;
  d = min(d, sdBox(p-c, h, 0.0)); }
 return d; }
`;

export const CLEAR_FS = `${HEAD}
uniform sampler2D uTexture; uniform float value;
void main(){ gl_FragColor = value*texture2D(uTexture, vUv); }`;

export const SPLAT_FS = `${HEAD}
uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
void main(){
 vec2 p = vUv - point; p.x *= aspectRatio;
 vec3 s = exp(-dot(p, p)/radius)*color;
 gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + s, 1.0);
}`;

// Advection, with a shift: the page's own scroll, so what the fluid holds
// travels with the content (fully for velocity, mostly for the dye, which
// is what makes the mass lag and stretch).
export const ADVECT_FS = `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texelSize;
uniform float dt; uniform float dissipation; uniform vec2 shift;
void main(){
 vec2 coord = vUv - dt*texture2D(uVelocity, vUv).xy*texelSize - shift;
 float inb = step(0.0, coord.x)*step(coord.x, 1.0)*step(0.0, coord.y)*step(coord.y, 1.0);
 gl_FragColor = texture2D(uSource, coord)*inb/(1.0 + dissipation*dt);
}`;

export const DIVERGENCE_FS = `${HEAD}
uniform sampler2D uVelocity;
void main(){
 float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x;
 float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
 vec2 C = texture2D(uVelocity, vUv).xy;
 if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
 if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
 gl_FragColor = vec4(0.5*(R - L + T - B), 0.0, 0.0, 1.0);
}`;

export const CURL_FS = `${HEAD}
uniform sampler2D uVelocity;
void main(){
 float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y;
 float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
 gl_FragColor = vec4(0.5*(R - L - T + B), 0.0, 0.0, 1.0);
}`;

export const VORTICITY_FS = `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
void main(){
 float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x;
 float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x;
 float C = texture2D(uCurl, vUv).x;
 vec2 force = 0.5*vec2(abs(T) - abs(B), abs(R) - abs(L));
 force /= length(force) + 0.0001; force *= curl*C; force.y *= -1.0;
 vec2 v = texture2D(uVelocity, vUv).xy + force*dt;
 gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`;

export const PRESSURE_FS = `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uDivergence;
void main(){
 float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
 float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
 gl_FragColor = vec4((L + R + B + T - texture2D(uDivergence, vUv).x)*0.25, 0.0, 0.0, 1.0);
}`;

export const GRADIENT_FS = `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uVelocity;
void main(){
 float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
 float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
 vec2 v = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
 gl_FragColor = vec4(v, 0.0, 1.0);
}`;

// Gravity on the liquid's edges only (m(1-m) peaks where the mask is half
// full): the rims sag into drips while the body holds its place.
export const FORCE_FS = `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uDye; uniform float dt; uniform float grav;
void main(){
 vec2 v = texture2D(uVelocity, vUv).xy;
 float m = texture2D(uDye, vUv).r;
 v.y -= grav*m*(1.0 - m)*4.0*dt;
 gl_FragColor = vec4(v, 0.0, 1.0);
}`;

export const FORM_FS = `${HEAD}${COMMON}
uniform sampler2D uSource; uniform vec2 view; uniform float dt; uniform float uTime;
uniform vec3 uC[8]; uniform vec4 uBox; uniform float uBoxOn;
uniform vec4 uRed; uniform float uFlood; uniform float uFill; uniform float uDrain;
float targetAt(vec2 p){
 float t = 0.0;
 for (int i = 0; i < 8; i++){ vec3 c = uC[i]; if (c.z < 1.0) continue;
  t = max(t, 1.0 - smoothstep(-30.0, 30.0, length(p - c.xy) - c.z)); }
 if (uBoxOn > 0.0) t = max(t, (1.0 - smoothstep(-16.0, 16.0, sdBox(p - uBox.xy, uBox.zw, 18.0)))*uBoxOn);
 if (uRed.w > uRed.y){
  float wave = (noise(vec3(p.x*0.003, uTime*0.2, 1.0)) - 0.5)*50.0;
  float fd = max(rectD(p, uRed), p.y - uFlood - wave);
  t = max(t, 1.0 - smoothstep(-30.0, 30.0, fd));
 }
 return t; }
void main(){
 vec2 p = vec2(vUv.x, 1.0 - vUv.y)*view;
 vec4 d = texture2D(uSource, vUv);
 float t = targetAt(p);
 d.r += (t - d.r)*min(1.0, (t > d.r ? uFill : uDrain)*dt);
 float n = noise(vec3(p*0.0035, uTime*0.04));
 d.g += (n*t - d.g)*min(1.0, 0.45*dt);
 gl_FragColor = vec4(clamp(d.r, 0.0, 1.0), clamp(d.g, 0.0, 1.0), 0.0, 1.0);
}`;

export const DISPLAY_FS = `${HEAD}${COMMON}
uniform sampler2D uDye; uniform sampler2D uVelocity;
uniform vec2 view; uniform vec2 dyeTexel; uniform vec2 simScale; uniform float uPx;
uniform float uTime; uniform float uScroll; uniform float uComets; uniform vec4 uRed;
float stars(vec2 q, float cell, float rad, float seed){
 vec2 g = q/cell; vec2 ci = floor(g); vec2 f = (fract(g)-0.5)*cell;
 float hs = hash(vec3(ci, seed));
 vec2 off = (vec2(hash(vec3(ci, seed+3.1)), hash(vec3(ci, seed+5.7)))-0.5)*cell*0.7;
 float s = 1.0 - smoothstep(rad - uPx*0.5, rad + uPx, length(f - off));
 float tw = 0.65 + 0.35*sin(uTime*(0.6+hs*2.0) + hs*50.0);
 return s*step(0.78, hs)*tw*(0.45 + 0.55*hash(vec3(ci, seed+9.0))); }
// A comet now and then: one per lane, each lane on its own long period.
float comets(vec2 p){
 float c = 0.0;
 for (int k = 0; k < 3; k++){
  float fk = float(k); float period = 8.0 + fk*5.3; float dur = 1.3;
  float tt = uTime + fk*3.7; float slot = floor(tt/period); float ph = (tt - slot*period)/dur;
  if (ph > 1.0) continue;
  vec2 st = vec2(view.x*(0.25 + 0.75*hash(vec3(slot, fk, 1.0))), view.y*(0.05 + 0.45*hash(vec3(slot, fk, 2.0))));
  vec2 dir = normalize(vec2(-0.85, 0.5 + 0.3*hash(vec3(slot, fk, 3.0))));
  vec2 head = st + dir*ph*view.x*0.45; float len = 140.0 + 80.0*hash(vec3(slot, fk, 4.0));
  vec2 pa = p - (head - dir*len); float h = clamp(dot(pa, dir)/len, 0.0, 1.0);
  float dist = length(pa - dir*h*len);
  float fade = smoothstep(0.0, 0.12, ph)*(1.0 - smoothstep(0.7, 1.0, ph));
  c = max(c, (1.0 - smoothstep(0.4, 1.4, dist))*h*h*fade); }
 return c; }
void main(){
 vec2 p = vec2(vUv.x, 1.0 - vUv.y)*view;
 bool red = uRed.w > uRed.y && p.x >= uRed.x && p.x <= uRed.z && p.y >= uRed.y && p.y <= uRed.w;
 vec4 d = texture2D(uDye, vUv);
 vec2 o = dyeTexel*2.5;
 float m = (d.r*2.0 + texture2D(uDye, vUv + vec2(o.x, 0.0)).r + texture2D(uDye, vUv - vec2(o.x, 0.0)).r
   + texture2D(uDye, vUv + vec2(0.0, o.y)).r + texture2D(uDye, vUv - vec2(0.0, o.y)).r)/6.0;
 float th = 0.45 + (noise(vec3(p*0.004, uTime*0.08)) - 0.5)*0.05;
 float a = smoothstep(th - 0.05, th + 0.05, m);
 float kd = red ? keyD(p) : 1e5;
 float isl = (1.0 - smoothstep(-0.75, 0.75, kd))*uKeyOn;
 float line = (1.0 - smoothstep(0.0, 1.0, abs(kd)))*uKeyOn;
 if (a <= 0.001){
  if (!red){ gl_FragColor = vec4(0.0); return; }
  gl_FragColor = vec4(CARMINE, 1.0); return;
 }
 float gx = texture2D(uDye, vUv + vec2(dyeTexel.x, 0.0)).r - texture2D(uDye, vUv - vec2(dyeTexel.x, 0.0)).r;
 float gy = texture2D(uDye, vUv - vec2(0.0, dyeTexel.y)).r - texture2D(uDye, vUv + vec2(0.0, dyeTexel.y)).r;
 vec2 g = vec2(gx, gy);
 float depth = clamp((m - th)*3.0, 0.0, 1.0);
 vec2 lens = -g/max(length(g), 1e-4)*(1.0 - depth)*(1.0 - depth)*12.0;
 vec2 v = texture2D(uVelocity, vUv).xy*simScale; v.y = -v.y;
 vec2 q = p + lens;
 vec2 smear = v*0.012;
 vec3 sky = DEEP;
 float neb = noise(vec3(q*0.0022 + vec2(0.0, uScroll*0.0003), uTime*0.03));
 sky += CARMINE*smoothstep(0.55, 0.9, neb)*0.12;
 sky += CARMINE*smoothstep(0.3, 0.8, d.g)*0.34 + ROSE*smoothstep(0.7, 0.98, d.g)*0.08;
 sky += BONE*max(stars(q + vec2(0.0, uScroll*0.05), 110.0, 1.3, 1.0), stars(q - smear + vec2(0.0, uScroll*0.05), 110.0, 1.0, 1.0)*0.4)*1.3;
 sky += BONE*stars(q + vec2(0.0, uScroll*0.12), 56.0, 0.85, 2.0)*0.55;
 sky += BONE*comets(q)*uComets*0.9;
 sky *= 0.55 + 0.45*smoothstep(0.0, 0.5, depth);
 float rim = 1.0 - smoothstep(0.0, 0.035, abs(m - th));
 sky = mix(sky, red ? ROSE : BONE, rim*(red ? 0.35 : 0.12));
 sky = max(sky, 0.0);
 if (red){
  vec3 c = mix(CARMINE, sky, a*(1.0 - isl));
  c = mix(c, ROSE, line*a*0.8);
  gl_FragColor = vec4(c, 1.0); return; }
 gl_FragColor = vec4(sky*a, a);
}`;
