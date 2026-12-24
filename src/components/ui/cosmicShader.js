// The fragment shader behind CosmicField: deep space seen through a liquid.
//
// The back canvas (uLayer 0) draws the liquid: up to 24 blobs fused with a
// smooth union (the mass, its drips), a spotlight box behind the card in
// focus, and the flood that fills the Contact section from the top. In
// Contact it also paints the carmine ground itself, because the section's
// own background is switched off (index.css) so the space can take it; the
// key items there stay on islands of carmine with a thin rim.
//
// The front canvas (uLayer 1) draws only the load screen: one circle (uIris)
// that opens from a pinhole until it fills the window.
//
// The nav canvas (uLayer 2) is the bar itself: the same sky edge to edge,
// with a carmine pool and a rose rule under the current section's link
// (uNav: its left and right edge, and how much it shows).
//
// The project canvas (uLayer 3, CosmicReveal) is one cloud that grows out of
// the card that was opened until it is the whole ground (uGrow: x, y, radius;
// uGrowLook: rim glow, zoom, how far it has calmed for reading, scrolled).
//
// Inside the space: stars at three depths that drift with the scroll, a
// carmine nebula, and now and then a comet. No highlights, no glare.
//
// Cost: the cloud's shape and the nebula are layered noise, by far the dearest
// part, and also soft, with nothing finer than about 20px. So for the two big
// canvases (0 and 3) FIELD works them out on a small texture, a ninth of the
// page's pixels, and PAINT stretches that over the screen and draws only what
// is sharp at full size: the stars, the comets and Contact's edges.

export const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

const COMMON = `precision highp float;
uniform vec2 uRes; uniform float uScale; uniform float uTime; uniform float uScroll;
uniform vec3 uB[24]; uniform float uK;
uniform vec4 uCard; uniform float uCardR;
uniform vec4 uRed; uniform float uFlood;
uniform vec4 uKey[4]; uniform float uKeyOn;
uniform float uLayer; uniform float uComets; uniform vec3 uNav; uniform vec2 uPtr;
uniform float uIntro; uniform float uIT; uniform vec3 uHero; uniform vec4 uName; uniform float uFade;
uniform vec3 uGrow; uniform vec4 uGrowLook;
float gStar = 1.0; // how bright the stars are; an open project thins them behind its words
const vec3 BONE = vec3(0.937, 0.914, 0.867);
const vec3 CARMINE = vec3(0.69, 0.071, 0.169);
const vec3 ROSE = vec3(0.918, 0.373, 0.439);
const vec3 DEEP = vec3(0.018, 0.019, 0.03);
// Contact's ground under the space: the carmine, taken well down so it holds
// the section without competing with what is in it.
const vec3 WINE = vec3(0.26, 0.035, 0.07);
const vec3 INK = vec3(0.055, 0.059, 0.071);

float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
 mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float smin(float a, float b, float k){ float h = max(k-abs(a-b),0.0)/k; return min(a,b) - h*h*k*0.25; }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
float rectD(vec2 p, vec4 r, float grow, float rad){ return sdBox(p - (r.xy+r.zw)*0.5, (r.zw-r.xy)*0.5 + grow, rad); }

float stars(vec2 q, float cell, float rad, float seed, float px){
 vec2 g = q/cell; vec2 ci = floor(g); vec2 f = (fract(g)-0.5)*cell;
 float hs = hash(vec3(ci, seed));
 vec2 off = (vec2(hash(vec3(ci, seed+3.1)), hash(vec3(ci, seed+5.7)))-0.5)*cell*0.7;
 float s = 1.0 - smoothstep(rad - px*0.5, rad + px, length(f-off));
 float tw = 0.85 + 0.15*sin(uTime*(0.3+hs*0.8) + hs*50.0);
 return s*step(0.78, hs)*tw*(0.45+0.55*hash(vec3(ci, seed+9.0))); }

// A comet now and then: a short streak with a fading tail, one at a time
// per lane, each lane on its own long period, so they come if you wait.
float comets(vec2 p, vec2 view){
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
  c = max(c, (1.0 - smoothstep(0.4, 1.4, dist))*h*h*fade);
 }
 return c; }

// Depth: each layer sits at its own distance, so it drifts at its own rate
// with the scroll and with the pointer (uPtr, -1..1): far ones barely move,
// near ones move most. The lens bends the near layers more than the far.
float nebula(vec2 p, vec2 lens){
 vec2 qn = p + lens*0.6 + vec2(0.0, uScroll*0.03) + uPtr*vec2(1.0, 0.6)*7.0;
 return noise(vec3(qn*0.0022, uTime*0.012))*0.65 + noise(vec3(qn*0.006, uTime*0.02+4.0))*0.35; }
// dust in front of everything: dark, soft, moving fastest
float dustAt(vec2 p, vec2 lens){
 vec2 qd = p + lens*1.3 + vec2(0.0, uScroll*0.16) + uPtr*vec2(1.0, 0.6)*34.0;
 return noise(vec3(qd*0.0035, uTime*0.01 + 9.0))*0.7 + noise(vec3(qd*0.009, 3.0))*0.3; }
vec3 skyWith(vec2 p, vec2 lens, float depth, float px, vec2 view, float neb, float dust){
 vec2 P = uPtr*vec2(1.0, 0.6);
 vec3 s = DEEP;
 vec2 qf = p + lens*0.4 + vec2(0.0, uScroll*0.02) + P*4.0;
 s += gStar*BONE*stars(qf, 84.0, 0.6, 7.0, px)*0.3;
 s += CARMINE*smoothstep(0.42, 0.88, neb)*0.36 + ROSE*smoothstep(0.72, 0.98, neb)*0.12;
 s += gStar*BONE*stars(p + lens*0.8 + vec2(0.0, uScroll*0.06) + P*12.0, 110.0, 1.25, 1.0, px)*1.2;
 vec2 qc = p + lens + vec2(0.0, uScroll*0.11) + P*22.0;
 s += gStar*BONE*stars(qc, 56.0, 0.85, 2.0, px)*0.55;
 s += BONE*comets(p + lens*0.8, view)*uComets*0.9;
 s *= 1.0 - 0.45*smoothstep(0.5, 0.82, dust);
 // seen through a thick liquid: darker near the walls, deeper in the middle
 return s*(0.4 + 0.6*smoothstep(0.0, 0.5, depth));
}
vec3 sky(vec2 p, vec2 lens, float depth, float px, vec2 view){
 return skyWith(p, lens, depth, px, view, nebula(p, lens), dustAt(p, lens)); }

// ---- the nebula: a cloud with eroded, wispy edges -------------------------
float fbm(vec3 x){ float v = 0.0; float a = 0.5;
 for (int i = 0; i < 4; i++){ v += a*noise(x); x = x*2.03 + 1.7; a *= 0.5; }
 return v; }
// Domain-warped noise in page space (so wisps travel with the page), slowly
// evolving: the texture that erodes the cloud's edge and thins its body.
float cloud(vec2 pp, float t){
 vec2 w = vec2(fbm(vec3(pp*0.004, t*0.03)), fbm(vec3(pp*0.004 + 5.2, t*0.03 + 1.7)));
 return fbm(vec3(pp*0.006 + w*1.8, 2.0 + t*0.02)); }
// A free-standing cloud of radius R round c, for the load screens.
float nebMask(vec2 p, vec2 c, float R, float t){
 float dd = length((p - c)*vec2(0.85, 1.0))/max(R, 1.0);
 return smoothstep(0.0, 0.55, (1.0 - dd) + (cloud(p, t) - 0.47)*1.2); }
float ease(float x){ x = clamp(x, 0.0, 1.0); return 1.0 - pow(1.0 - x, 3.0); }`;

// The load screen and the nav bar: one pass at full size.
export const FRAG = `${COMMON}
// ---- load screens (front canvas, uLayer 1) ---------------------------------
// uIntro picks one: 0 a star ignites and the space unfurls from it; 1 space
// pours in from the top like ink in water; 2 a flight through stars that
// slows and pulls back to the cloud; 3 the name alone, then the space grows
// from beside it (the name, uName, is drawn by CosmicField over this layer).
// Each ends as the cloud on the hero (uHero: x, y, r), then
// the whole layer fades (uFade) onto the live page beneath.
vec4 introColor(vec2 p, float px, vec2 view){
 float T = uIT; vec2 C = view*0.5; vec2 H = uHero.xy; float HR = uHero.z*1.25;
 vec3 col = INK; float m = 0.0; float a = 1.0;
 if (uIntro < 0.5){
  float g = exp(-length(p - C)/(1.5 + 24.0*smoothstep(0.25, 1.1, T)))*smoothstep(0.15, 0.9, T)*(1.0 - 0.8*smoothstep(1.2, 2.2, T));
  float k = ease((T - 0.9)/1.4);
  m = nebMask(p, mix(C, H, k), mix(6.0, HR, k), T)*smoothstep(0.85, 1.25, T);
  col = mix(INK, sky(p, vec2(0.0), m, px, view), m) + BONE*g*0.9;
 } else if (uIntro < 1.5){
  float front = view.y*(-0.15 + 1.3*ease(T/1.7));
  float n = fbm(vec3(p.x*0.007, p.y*0.004 - T*0.5, T*0.15));
  float pm = smoothstep(0.0, 0.3, (front - p.y)/view.y*2.5 + (n - 0.47)*1.3);
  float hm = nebMask(p, H, HR, T);
  m = mix(pm, hm, smoothstep(1.5, 2.4, T));
  col = mix(INK, sky(p, vec2(0.0), m, px, view), m);
 } else if (uIntro < 2.5){
  float z = mix(8.0, 1.0, ease(T/2.1));
  float streak = 1.0 - smoothstep(0.6, 2.0, T);
  vec3 s = vec3(0.0);
  for (int j = 0; j < 4; j++){ float fj = float(j);
   s += sky(C + (p - C)/(z*(1.0 + 0.05*fj*streak)), vec2(0.0), 1.0, px, view); }
  s *= 0.25*(1.0 + streak*0.6);
  m = mix(1.0, nebMask(p, H, HR, T), smoothstep(1.4, 2.4, T));
  col = mix(INK, s, m);
 } else {
  vec2 nc = (uName.xy + uName.zw)*0.5; vec2 bs = max(uName.zw - uName.xy, vec2(1.0));
  // The name itself, its space and the comet are page elements laid over
  // this layer (CosmicField); here only the cloud, growing beside the name
  // from 1.2 s and settling on the hero.
  float k = ease((T - 1.2)/1.6);
  m = nebMask(p, mix(nc, H, k), mix(20.0, HR, k), T)*smoothstep(1.0, 1.5, T);
  col = mix(INK, sky(p, vec2(0.0), m, px, view), m);
 }
 a *= 1.0 - uFade;
 return vec4(max(col, 0.0)*a, a); }

void main(){
 vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uScale;
 float px = 1.0/uScale; vec2 view = uRes/uScale;
 if (uLayer > 1.5){
  // The bar: sky throughout. Behind the current link the sky gives way to a
  // void: a soft pocket of pure black, the stars bending round its edge and a
  // faint rose trace where it begins. A faint line closes the bar.
  float cx = (uNav.x + uNav.y)*0.5; float hw = max((uNav.y - uNav.x)*0.5, 1.0);
  vec2 vc = vec2(cx, view.y*0.5);
  float e = length((p - vc)/vec2(hw + 22.0, view.y*0.36));
  vec2 lens = (p - vc)/max(length(p - vc), 1.0)*7.0*exp(-(e - 1.0)*(e - 1.0)*6.0)*uNav.z;
  vec3 col = sky(p, lens, 1.0, px, view);
  col = mix(col, vec3(0.0), (1.0 - smoothstep(0.55, 1.0, e))*uNav.z);
  col += ROSE*exp(-(e - 0.98)*(e - 0.98)*70.0)*0.05*uNav.z;
  col *= 0.72 + 0.28*smoothstep(0.0, view.y*0.7, view.y - p.y);
  col = mix(col, BONE, 0.14*(1.0 - smoothstep(0.0, 1.0, view.y - p.y - 0.5)));
  gl_FragColor = vec4(max(col, 0.0), 1.0); return;
 }
 gl_FragColor = introColor(p, px, view);
}`;

// The soft part of the two big canvases, on the small texture:
// r how deep into the cloud, g nebula, b dust, a the project cloud's light.
export const FIELD = `${COMMON}
float spaceD(vec2 p){
 float d = 1e5;
 for (int i = 0; i < 24; i++){ vec3 b = uB[i]; if (b.z < 0.5) continue; d = smin(d, length(p-b.xy)-b.z, uK); }
 if (uCardR > 0.0){
  float bd = sdBox(p-uCard.xy, uCard.zw, 0.0);
  bd = max(bd, length(p - vec2(uCard.x, uCard.y - uCard.w)) - uCardR);
  d = smin(d, bd, 50.0);
 }
 if (uRed.w > uRed.y){
  // The flood: the Contact section, down to a wavy front that moves with the scroll.
  float front = uFlood + (noise(vec3(p.x*0.003, uTime*0.12, 1.0))-0.5)*30.0*clamp((uFlood - uRed.y)/200.0, 0.0, 1.0);
  float fd = max(rectD(p, uRed, 0.0, 0.0), p.y - front);
  d = smin(d, fd, 70.0);
 }
 return d + (noise(vec3(p*0.005, uTime*0.08))-0.5)*5.0;
}

void main(){
 vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uScale;
 float v; vec2 q = p; float lit = 0.0;
 if (uLayer > 2.5){
  float dist = length((p - uGrow.xy)*vec2(1.0, 0.86));
  float base = (uGrow.z - dist)/150.0 + 0.25;
  if (base < -0.75){ gl_FragColor = vec4(0.0); return; } // beyond the noise's reach
  v = base + (cloud(p + vec2(0.0, uScroll), uTime) - 0.47)*1.3;
  q = uGrow.xy + (p - uGrow.xy)/uGrowLook.y;
  if (v > -0.1) lit = fbm(vec3(q*0.0062 + vec2(0.0, uScroll*0.004), 6.0 + uTime*0.03));
 } else {
  float d = spaceD(p);
  if (d > 110.0){ gl_FragColor = vec4(0.0); return; }
  // The cloud: the blobs give where it is dense; noise in page space erodes
  // the edge into wisps that reach out ~90px and thins patches of the body.
  v = -d/160.0 + 0.25 + (cloud(p + vec2(0.0, uScroll), uTime) - 0.47)*1.2;
 }
 // a little past the edge, so stretching the texture does not dim the rim
 if (v < -0.1){ gl_FragColor = vec4(0.0); return; }
 gl_FragColor = vec4(clamp(v, 0.0, 1.0), nebula(q, vec2(0.0)), dustAt(q, vec2(0.0)), lit);
}`;

// The sharp part, at full size, over the stretched field.
export const PAINT = `${COMMON}
uniform sampler2D uField;
// Distance to the nearest key item's island in Contact (negative inside).
float keyD(vec2 p){
 float d = 1e5;
 if (uKeyOn < 0.01) return d;
 for (int i = 0; i < 4; i++){ vec4 r = uKey[i]; if (r.z <= r.x) continue;
  vec2 c = (r.xy+r.zw)*0.5; vec2 h = (r.zw-r.xy)*0.5*uKeyOn + 22.0*uKeyOn;
  d = min(d, sdBox(p-c, h, 0.0)); }
 return d; }

vec4 growColor(vec2 p, float px, vec2 view, vec4 f){
 float v = f.r;
 float al = smoothstep(0.0, 0.6, v);
 if (al <= 0.002) return vec4(0.0);
 // where the words are it goes dark and the stars thin out, everywhere once scrolled
 float words = max(smoothstep(view.y*0.2, view.y*0.36, p.y), uGrowLook.w)*uGrowLook.z;
 gStar = mix(1.0, 0.1, words);
 vec2 q = uGrow.xy + (p - uGrow.xy)/uGrowLook.y;
 vec3 col = skyWith(q, vec2(0.0), v, px, view, f.g, f.b);
 col += (CARMINE*0.62*smoothstep(0.38, 0.72, f.a) + ROSE*0.16*smoothstep(0.58, 0.8, f.a))*v;
 col *= 1.0 - 0.8*words;
 float rim = al*(1.0 - al)*4.0;
 col += (CARMINE*0.5 + ROSE*0.12*rim)*rim*uGrowLook.x;
 return vec4(max(col, 0.0)*al, al); }

void main(){
 vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uScale;
 float px = 1.0/uScale; vec2 view = uRes/uScale;
 vec4 f = texture2D(uField, gl_FragCoord.xy/uRes);
 if (uLayer > 2.5){ gl_FragColor = growColor(p, px, view, f); return; }
 bool red = p.x >= uRed.x && p.x <= uRed.z && p.y >= uRed.y && p.y <= uRed.w;
 float v = f.r;
 float al = smoothstep(0.0, 0.6, v);
 if (al <= 0.002){ gl_FragColor = red ? vec4(WINE, 1.0) : vec4(0.0); return; }
 vec3 col = skyWith(p, vec2(0.0), v, px, view, f.g, f.b);
 col += CARMINE*0.3*al*(1.0 - al); // the thin wisps carry a little warmth
 if (red){
  float kd = keyD(p);
  // behind each item: a little calmer and darker, fading in over 40px, with
  // only a faint rose glow where it ends, no line
  float calm = (1.0 - smoothstep(-40.0, 6.0, kd))*uKeyOn;
  col = mix(col, DEEP*0.8, calm*0.4);
  col += ROSE*exp(-abs(kd)/7.0)*uKeyOn*0.06;
  gl_FragColor = vec4(mix(WINE, max(col, 0.0), al), 1.0); return; }
 gl_FragColor = vec4(max(col, 0.0)*al, al);
}`;
