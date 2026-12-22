// The fragment shader behind SymbioteField. One program, two materials, two
// layers:
//
//   uMat    0 contour: outlines that draw themselves on, with echoes outside.
//           1 cosmic: holes in the page with deep space behind them. No glare.
//   uLayer  0 the back canvas: frames, underlines and spotlights (the boxes).
//           1 the front canvas: the orb itself (the blobs).
//
// Everything is in CSS pixels, top-left origin, so the JS can hand it
// getBoundingClientRect() values as they are. The grounds the page paints
// (bone About, carmine Contact) are passed as rects, so a line can turn ink
// where it crosses bone.

export const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

export const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uScale; uniform float uTime; uniform float uScroll;
uniform vec3 uB[16]; uniform float uBlobRev; uniform float uRip;
uniform vec4 uBox[12]; uniform vec4 uBoxP[12];
uniform float uMat; uniform float uLayer; uniform float uK;
uniform vec4 uBone; uniform vec4 uRed;
const vec3 INK = vec3(0.055, 0.059, 0.071);
const vec3 BONE = vec3(0.937, 0.914, 0.867);
const vec3 CARMINE = vec3(0.69, 0.071, 0.169);
const vec3 ROSE = vec3(0.918, 0.373, 0.439);

float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
 mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float smin(float a, float b, float k){ float h = max(k-abs(a-b),0.0)/k; return min(a,b) - h*h*k*0.25; }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
float wob(vec2 p){ return noise(vec3(p*0.011, uTime*0.35)) - 0.5; }
bool inside(vec2 p, vec4 r){ return p.x >= r.x && p.x <= r.z && p.y >= r.y && p.y <= r.w; }

float blobD(vec2 p){ float d = 1e5;
 for (int i = 0; i < 16; i++){ vec3 b = uB[i]; if (b.z < 0.5) continue; d = smin(d, length(p-b.xy)-b.z, uK); }
 return d; }

// How much of an outline is drawn: a sweep along a line, or clockwise from
// the top for anything closer to square.
float sweep(vec2 p, vec4 b, float rev){
 if (rev >= 0.999) return 1.0; if (rev <= 0.001) return 0.0;
 vec2 q = p - b.xy; float m;
 if (b.z > b.w*6.0) m = clamp(q.x/max(b.z,1.0)*0.5+0.5, 0.0, 1.0);
 else if (b.w > b.z*6.0) m = clamp(q.y/max(b.w,1.0)*0.5+0.5, 0.0, 1.0);
 else m = fract(atan(q.x, -q.y)/6.2832 + 1.0);
 return 1.0 - smoothstep(rev-0.015, rev+0.005, m); }

// The space field: on the front layer the orb, on the back the spotlights.
float spaceD(vec2 p){
 if (uLayer > 0.5) return blobD(p) + wob(p)*4.0;
 float d = 1e5;
 for (int i = 0; i < 12; i++){ vec4 b = uBox[i]; if (b.z <= 0.0) continue; vec4 q = uBoxP[i];
  float bd = sdBox(p-b.xy, b.zw, min(q.x, min(b.z, b.w)));
  bd = max(bd, length(p-q.zw) - q.y + 1.0);
  d = smin(d, bd, uK*0.5); }
 return d + wob(p)*3.0; }

float stars(vec2 q, float cell, float rad, float seed, float px){
 vec2 g = q/cell; vec2 ci = floor(g); vec2 f = (fract(g)-0.5)*cell;
 float hs = hash(vec3(ci, seed));
 vec2 off = (vec2(hash(vec3(ci, seed+3.1)), hash(vec3(ci, seed+5.7)))-0.5)*cell*0.7;
 float s = 1.0 - smoothstep(rad - px*0.5, rad + px, length(f-off));
 float tw = 0.6 + 0.4*sin(uTime*(0.6+hs*2.0) + hs*50.0);
 return s*step(0.82, hs)*tw*(0.5+0.5*hash(vec3(ci, seed+9.0))); }

void main(){
 vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uScale;
 float px = 1.0/uScale;
 bool bone = inside(p, uBone); bool red = inside(p, uRed);
 vec3 pm = vec3(0.0); float al = 0.0;

 if (uMat < 0.5){
  // Contour. Ink lines on bone, bone lines elsewhere; echoes in the accent.
  vec3 lineC = bone ? INK : BONE;
  vec3 echoC = bone ? CARMINE : red ? INK : ROSE;
  float lw = 1.3; float w = wob(p);
  if (uLayer > 0.5){
   if (uBlobRev > 0.001){
    float d = blobD(p) + w*5.0;
    if (d < uRip + 10.0 && d > -6.0){
     float m = sweep(p, vec4(uB[0].xy, uB[0].z, uB[0].z), uBlobRev);
     float line = (1.0 - smoothstep(lw*0.5, lw*0.5+px, abs(d+lw)))*m;
     float rip = 0.0;
     for (int k = 0; k < 3; k++){ float ph = fract(uTime*0.16 + float(k)/3.0);
      rip = max(rip, (1.0 - smoothstep(lw*0.4, lw*0.4+px, abs(d - 5.0 - ph*uRip)))*(1.0-ph)*0.55); }
     rip *= uBlobRev;
     pm = lineC*line + echoC*rip*(1.0-line); al = max(line, rip);
    }
   }
  } else {
   for (int i = 0; i < 12; i++){ vec4 b = uBox[i]; if (b.z <= 0.0) continue; vec4 q = uBoxP[i]; if (q.y <= 0.001) continue;
    float d = sdBox(p-b.xy, b.zw, min(q.x, min(b.z, b.w))) + w*2.0;
    if (d > 30.0 || d < -6.0) continue;
    float m = sweep(p, b, q.y);
    float line = (1.0 - smoothstep(lw*0.5, lw*0.5+px, abs(d)))*m;
    float echo = (1.0 - smoothstep(lw*0.4, lw*0.4+px, abs(d - 11.0 - w*4.0)))*0.42*m*step(2.0, min(b.z, b.w));
    pm = max(pm, lineC*line + echoC*echo*(1.0-line)); al = max(al, max(line, echo));
   }
  }
 } else {
  // Cosmic. A hole with stars at three depths and a faint carmine nebula.
  float d = spaceD(p);
  if (d > 1.5){ gl_FragColor = vec4(0.0); return; }
  al = 1.0 - smoothstep(-0.75, 0.75, d);
  float depth = clamp(-d/70.0, 0.0, 1.0);
  vec2 lens = vec2(0.0);
  if (depth < 1.0){ float e = 1.5;
   vec2 g = vec2(spaceD(p+vec2(e,0.0)) - spaceD(p-vec2(e,0.0)), spaceD(p+vec2(0.0,e)) - spaceD(p-vec2(0.0,e)));
   lens = g/max(length(g),1e-4)*(1.0-depth)*(1.0-depth)*26.0; }
  vec2 q = p + lens;
  vec3 sky = vec3(0.016, 0.017, 0.024);
  float neb = noise(vec3(q*0.0026 + vec2(0.0, uScroll*0.0004), uTime*0.03))*0.65 + noise(vec3(q*0.007, uTime*0.05+4.0))*0.35;
  sky += CARMINE*smoothstep(0.5, 0.9, neb)*0.2 + ROSE*smoothstep(0.78, 0.98, neb)*0.06;
  sky += BONE*stars(q + vec2(0.0, uScroll*0.06), 64.0, 1.1, 1.0, px)*1.1;
  sky += BONE*stars(q + vec2(0.0, uScroll*0.14), 31.0, 0.8, 2.0, px)*0.75;
  sky += BONE*stars(q + vec2(0.0, uScroll*0.24), 15.0, 0.55, 3.0, px)*0.45;
  sky *= 0.45 + 0.55*smoothstep(0.0, 0.35, depth);
  vec3 rimC = (bone || red) ? INK : BONE;
  sky = mix(sky, rimC, (bone || red ? 0.5 : 0.14)*(1.0 - smoothstep(0.0, 1.1, abs(d+0.6))));
  pm = sky*al;
 }
 pm += (hash(vec3(gl_FragCoord.xy, floor(uTime*24.0))) - 0.5)*0.025*al;
 gl_FragColor = vec4(min(max(pm, 0.0), vec3(al)), al);
}`;
