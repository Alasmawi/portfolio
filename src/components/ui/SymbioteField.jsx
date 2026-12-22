import { useEffect, useRef } from 'react';
import { FRAG, VERT } from './symbioteShader';

// The symbiote orb in two materials, as an alternative to StrandField. It
// reads the same markers the page already carries (data-strand="hero",
// "logo", "title", "card", "spine"), so no section has to change.
//
// Contour needs room. It draws outlines in the empty space around things:
// a ring with ripples beside the name, an underline under each section
// title, square frames round the cards with an echo outside them, a rail down
// a spine. Each outline draws itself on as its part of the page reaches the
// middle of the window, and lets go of the last one first.
//
// Cosmic needs focus. It is a hole in the page with deep space behind it: a
// window beside the name, then a spotlight behind one card at a time that
// glides to the next, while the other cards dim. Titles get nothing: it
// keeps itself for the thing you are looking at. No highlights, no glare.
//
// Like StrandField, the orb is on a canvas above the page (so it can dock in
// the top bar's logo spot and show over the bone and carmine sections), and
// the frames and spotlights are on one behind it (so they pass under the
// type). The orb's journey is the same: big beside the name, up into the
// logo spot as the page scrolls, back out beside the Contact heading.
//
// The load screen: while <html> is .booting (src/lib/boot.js) the orb is the
// animation, in the middle of the window. Contour draws its ring on; cosmic
// opens a pinhole that widens until space fills the screen. When the page is
// ready it glides to its place beside the name, and for cosmic the page
// appears where the space was.
//
// WebGL, one small shader. Pauses in hidden tabs. With reduced motion: no
// intro, no drift, frames already drawn, a fresh still frame on scroll.

const SECTIONS = ['projects', 'experience', 'education'];
const EXIT_DUR = 1.1; // s, load screen to hero, on the site's curve
const MAX_PIXELS = 1.8e6; // per canvas; the resolution drops before this is passed

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth01 = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
// The site's ease, cubic-bezier(0.16, 1, 0.3, 1), closely enough.
const easeSite = (x) => 1 - Math.pow(1 - clamp01(x), 4);

function makeGL(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || gl.isContextLost()) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('symbiote shader:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const k of ['uRes', 'uScale', 'uTime', 'uScroll', 'uB', 'uBlobRev', 'uRip', 'uBox', 'uBoxP', 'uMat', 'uLayer', 'uK', 'uBone', 'uRed']) {
    U[k] = gl.getUniformLocation(prog, k);
  }
  return { gl, U, canvas, w: 0, h: 0 };
}

const rectOf = (el, pad = 0) => {
  const r = el.getBoundingClientRect();
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, hw: r.width / 2 + pad, hh: r.height / 2 + pad, l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad, w: r.width + 2 * pad, h: r.height + 2 * pad, ok: r.width > 2 && r.height > 2 };
};
const box = (q, rad, imp) => ({ g: [q.cx, q.cy, q.hw, q.hh], r: Math.min(rad, q.hw, q.hh), imp: imp ?? [q.cx, q.t], diag: Math.hypot(q.w, q.h) * 1.05 });
const union = (rs) => {
  const l = Math.min(...rs.map((r) => r.l)), t = Math.min(...rs.map((r) => r.t));
  const r = Math.max(...rs.map((q) => q.r)), b = Math.max(...rs.map((q) => q.b));
  return { cx: (l + r) / 2, cy: (t + b) / 2 };
};

// The page's stops, in order, read fresh each frame: what the back layer
// shows as each one reaches the middle of the window.
function readStops(cosmic) {
  const stops = [{ kind: 'none', el: document.getElementById('hero') }];
  for (const id of SECTIONS) {
    const sec = document.getElementById(id);
    if (!sec) continue;
    const title = sec.querySelector('[data-strand="title"]');
    const spine = sec.querySelector('[data-strand="spine"]');
    const cards = [...sec.querySelectorAll('[data-strand="card"]')].filter((el) => rectOf(el).ok);
    if (!cosmic && title) stops.push({ kind: 'underline', el: title });
    if (spine) stops.push({ kind: 'rail', el: spine });
    else if (cosmic) for (const el of cards) stops.push({ kind: 'card', el });
    else if (cards.length) stops.push({ kind: 'cards', el: sec, items: cards.slice(0, 6) });
  }
  stops.push({ kind: 'none', el: document.getElementById('about') });
  return stops.filter((s) => s.el);
}

// One stop's outlines, in viewport px. Square corners: the site has none.
function boxesFor(stop, cosmic) {
  const { kind, el } = stop;
  if (kind === 'underline') {
    const q = rectOf(el);
    const y = q.b + 14;
    return [{ g: [q.cx, y, q.hw, 0.75], r: 0.75, imp: [q.l, y], diag: q.w }];
  }
  if (kind === 'cards') return stop.items.map((it) => box(rectOf(it, 16), 0));
  if (kind === 'card') return [box(rectOf(el, 24), 0)];
  if (kind === 'rail') {
    const q = rectOf(el);
    const w = cosmic ? 6 : 0.75;
    return [{ g: [q.cx, q.cy, w, q.hh], r: w, imp: [q.cx, q.t], diag: q.h }];
  }
  return [];
}
const centreOf = (stop) => (stop.kind === 'cards' ? union(stop.items.map((el) => rectOf(el))).cy : rectOf(stop.el).cy);

// Mix two stops into the uniforms. Contour lets go of A in the first half of
// the gap and draws B in the second, one outline after another. Cosmic
// glides the spotlight from A's rect to B's.
function compose(A, B, t, cosmic, geo, par) {
  geo.fill(0);
  par.fill(0);
  for (let i = 0; i < 12; i++) geo[i * 4 + 2] = -1;
  const put = (slot, b, rev) => {
    geo.set(b.g, slot * 4);
    par.set([b.r, rev, b.imp[0], b.imp[1]], slot * 4);
  };
  if (cosmic) {
    for (let j = 0; j < 6; j++) {
      const a = A[j];
      const b = B[j];
      if (a && b) {
        for (let i = 0; i < 4; i++) geo[j * 4 + i] = a.g[i] + (b.g[i] - a.g[i]) * t;
        par.set([a.r + (b.r - a.r) * t, a.diag + (b.diag - a.diag) * t, a.imp[0] + (b.imp[0] - a.imp[0]) * t, a.imp[1] + (b.imp[1] - a.imp[1]) * t], j * 4);
      } else if (a) put(j, a, a.diag * Math.pow(1 - t, 1.5));
      else if (b) put(j, b, b.diag * Math.pow(t, 1.5));
    }
    return;
  }
  const rv = (tt, i, n) => {
    const s = Math.min(0.15, 0.6 / Math.max(n - 1, 1));
    return clamp01((tt - i * s) / (1 - (n - 1) * s));
  };
  const tA = clamp01(1 - 2 * t);
  const tB = clamp01(2 * t - 1);
  A.slice(0, 6).forEach((b, i, arr) => put(i, b, rv(tA, i, arr.length)));
  B.slice(0, 6).forEach((b, i, arr) => put(6 + i, b, rv(tB, i, arr.length)));
}

export default function SymbioteField({ material = 'cosmic' }) {
  const backRef = useRef(null);
  const frontRef = useRef(null);

  useEffect(() => {
    const cosmic = material === 'cosmic';
    const back = backRef.current && makeGL(backRef.current);
    const front = frontRef.current && makeGL(frontRef.current);
    if (!back || !front) return undefined; // no WebGL: the page reads fine without it
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (cosmic) root.dataset.symbiote = 'cosmic';

    const B = new Float32Array(48);
    const geo = new Float32Array(48);
    const par = new Float32Array(48);
    const mount = performance.now();
    const orb = { x: 0, y: 0, r: 0, ready: false };
    const exit = { booting: root.classList.contains('booting'), t0: -1, from: null };
    let fs = 0; // the smoothed stop position
    let focused = null;
    let raf = 0;
    let last = 0;
    let t = 0;
    let drawn = false;

    const size = (L) => {
      const w = window.innerWidth;
      const h = L.canvas.clientHeight || window.innerHeight;
      const s = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
      const W = Math.max(1, Math.round(w * s));
      const H = Math.max(1, Math.round(h * s));
      if (L.canvas.width !== W || L.canvas.height !== H) {
        L.canvas.width = W;
        L.canvas.height = H;
        L.gl.viewport(0, 0, W, H);
      }
      L.w = w;
      L.h = h;
    };

    // Where the orb is and how big: the load screen, beside the name, docked
    // in the logo spot, or out beside the Contact heading.
    const place = (w, h, now) => {
      const phone = w < 768;
      if (root.classList.contains('booting')) {
        const Rb = phone ? Math.min(w * 0.3, 130) : Math.min(h * 0.2, 190);
        const T = (now - mount) / 1000;
        if (!cosmic) return { x: w / 2, y: h / 2, r: Rb, rev: clamp01(T / 1.2) };
        const open = Rb * 0.35;
        const r = T < 0.9 ? 0.5 + (open - 0.5) * easeSite(T / 0.9) : open + (Math.hypot(w, h) * 0.6 - open) * smooth01((T - 0.9) / 0.6);
        return { x: w / 2, y: h / 2, r, rev: 1 };
      }
      const hero = document.getElementById('hero');
      const hr = hero ? hero.getBoundingClientRect() : { top: 0, height: h };
      const spot = phone ? document.querySelector('[data-strand="hero"]')?.getBoundingClientRect() : null;
      const hasSpot = spot && spot.width > 2;
      const R0 = hasSpot ? spot.width / 2 : phone ? Math.min(w * 0.3, 120) : Math.min(w * 0.19, hr.height * 0.3, 270);
      const c0 = hasSpot ? { x: spot.left + spot.width / 2, y: spot.top + spot.height / 2 } : phone ? { x: w * 0.56, y: hr.top + hr.height * 0.8 } : { x: w * 0.66, y: hr.top + hr.height * 0.5 };
      const logo = document.querySelector('[data-strand="logo"]')?.getBoundingClientRect();
      const inBar = logo && logo.width > 2;
      const Rd = inBar ? logo.width / 2 : 20;
      const cd = inBar ? { x: logo.left + logo.width / 2, y: logo.top + logo.height / 2 } : { x: 16 + Rd, y: 16 + Rd };
      const dock = smooth01(window.scrollY / Math.max(1, hr.height * (phone ? 0.42 : 0.75)));
      let x = c0.x + (cd.x - c0.x) * dock;
      let y = c0.y + (cd.y - c0.y) * dock;
      let r = R0 + (Rd - R0) * dock;
      const contact = document.getElementById('contact');
      if (contact) {
        const ct = contact.getBoundingClientRect().top;
        const home = smooth01((h * 0.75 - ct) / (h * 0.45));
        if (home > 0) {
          const block = contact.querySelector('h2')?.parentElement?.getBoundingClientRect();
          const bh = block ? block.height : 200;
          const Rc = phone ? Math.max(22, Math.min(30, bh / 2)) : Math.max(50, Math.min(105, bh / 2 - 8));
          const hx = phone ? w - Rc - 20 : w * 0.72;
          const hy = block ? block.top + bh / 2 : ct + 96 + Rc;
          x += (hx - x) * home;
          y += (hy - y) * home;
          r += (Rc - r) * home;
        }
      }
      return { x, y, r, rev: 1 };
    };

    const groundRect = (id) => {
      const el = document.getElementById(id);
      if (!el) return [0, 0, 0, 0];
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    };

    const draw = (L, layer, w) => {
      const { gl, U } = L;
      gl.uniform2f(U.uRes, L.canvas.width, L.canvas.height);
      gl.uniform1f(U.uScale, L.canvas.width / w);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uScroll, window.scrollY);
      gl.uniform3fv(U.uB, B);
      gl.uniform1f(U.uBlobRev, orb.rev ?? 1);
      gl.uniform1f(U.uRip, Math.max(8, Math.min(52, orb.r * 0.5)));
      gl.uniform4fv(U.uBox, geo);
      gl.uniform4fv(U.uBoxP, par);
      gl.uniform1f(U.uMat, cosmic ? 1 : 0);
      gl.uniform1f(U.uLayer, layer);
      gl.uniform1f(U.uK, cosmic ? 46 : 34);
      gl.uniform4f(U.uBone, ...groundRect('about'));
      gl.uniform4f(U.uRed, ...groundRect('contact'));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const frame = (now, still = false) => {
      const dt = still ? 0 : last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      t += dt;
      size(back);
      size(front);
      const w = front.w;
      const h = front.h;

      // The orb: on the load screen, then a timed glide to its place, then
      // it follows the scroll directly.
      let P = place(w, h, now);
      const bootingNow = root.classList.contains('booting');
      if (exit.booting && !bootingNow) Object.assign(exit, { t0: now, from: { ...orb } });
      exit.booting = bootingNow;
      if (exit.t0 >= 0 && !still) {
        const e = easeSite((now - exit.t0) / 1000 / EXIT_DUR);
        if (e >= 1) exit.t0 = -1;
        else P = { x: exit.from.x + (P.x - exit.from.x) * e, y: exit.from.y + (P.y - exit.from.y) * e, r: exit.from.r + (P.r - exit.from.r) * e, rev: 1 };
      }
      Object.assign(orb, P, { ready: true });
      for (let i = 0; i < 16; i++) B.set([orb.x, orb.y, i === 0 ? orb.r : orb.r * 0.5], i * 3);

      // The back layer: which stop the middle of the window is at.
      const stops = readStops(cosmic);
      if (!stops.length) stops.push({ kind: 'none', el: document.body });
      const vc = h * 0.5;
      const cs = stops.map(centreOf);
      let target = 0;
      if (vc >= cs[cs.length - 1]) target = cs.length - 1;
      else for (let i = 0; i < cs.length - 1; i++) if (vc >= cs[i] && vc < cs[i + 1]) { target = i + (vc - cs[i]) / (cs[i + 1] - cs[i]); break; }
      fs = still ? target : fs + (target - fs) * Math.min(1, dt * 6);
      const i = Math.max(0, Math.min(stops.length - 1, Math.floor(fs)));
      const j = Math.min(stops.length - 1, i + 1);
      const raw = fs - i;
      const k = cosmic ? smooth01((raw - 0.3) / 0.4) : smooth01((raw - 0.1) / 0.8);
      compose(boxesFor(stops[i], cosmic), boxesFor(stops[j], cosmic), i === j ? 0 : k, cosmic, geo, par);

      // Cosmic dims every card but the one in the spotlight (see index.css).
      if (cosmic) {
        const s = stops[k < 0.5 ? i : j];
        const next = s.kind === 'card' ? s.el : null;
        if (next !== focused) {
          focused?.removeAttribute('data-symbiote-focus');
          next?.setAttribute('data-symbiote-focus', '');
          if (next) root.dataset.symbioteFocus = '';
          else delete root.dataset.symbioteFocus;
          focused = next;
        }
      }

      draw(back, 0, w);
      draw(front, 1, w);
      if (!drawn) {
        drawn = true;
        root.classList.add('sphere-on'); // hides the boot screen's placeholder
      }
    };

    const loop = (now) => {
      frame(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || document.hidden) return;
      if (reduced.matches) {
        frame(performance.now(), true);
        return;
      }
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const still = () => reduced.matches && frame(performance.now(), true);
    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotion = () => {
      stop();
      start();
    };

    window.addEventListener('scroll', still, { passive: true });
    window.addEventListener('resize', still);
    window.addEventListener('site:ready', still);
    document.addEventListener('visibilitychange', onVisibility);
    reduced.addEventListener('change', onMotion);
    start();

    return () => {
      stop();
      window.removeEventListener('scroll', still);
      window.removeEventListener('resize', still);
      window.removeEventListener('site:ready', still);
      document.removeEventListener('visibilitychange', onVisibility);
      reduced.removeEventListener('change', onMotion);
      focused?.removeAttribute('data-symbiote-focus');
      delete root.dataset.symbiote;
      delete root.dataset.symbioteFocus;
      // The contexts are kept: StrictMode mounts this twice on the same
      // canvases, and a context lost here could not be had back.
    };
  }, [material]);

  return (
    <>
      {/* Frames and spotlights: behind the page. */}
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 block h-[100lvh] w-full" />
      {/* The orb: above the page and the top bar, where it docks as the logo. */}
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] block h-[100lvh] w-full" />
    </>
  );
}
