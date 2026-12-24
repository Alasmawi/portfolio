import { useEffect, useRef } from 'react';
import { makeGL } from './cosmicGL';
import { COVER_EVENT } from '../../lib/cover';
import { heroMass, readAnchors } from './cosmicAnchors';

// Cosmic: deep space as a liquid that travels down the page with the reader.
//
// It is not a sphere that docks. It is a mass of space behind the page that
// takes large areas: the open half of the hero, then a body beside each card
// (alternating sides), all fused into one liquid. Each part of it hangs on
// its place in the page by a spring that is a little under-damped and a
// little different for every drop, so when the page scrolls the mass lags,
// stretches and sloshes back, and a fast scroll shakes drops loose that fall
// and shrink away. Left alone it drips, slowly.
//
// The card nearest the middle of the window gets the space right behind it
// and the other cards dim (index.css). At Contact the space floods the
// section from the top and takes its background; the heading, the address,
// the directory and the form stay on islands of carmine, ringed in bone, so
// they are what the eye lands on.
//
// Inside it: stars at three depths, a carmine nebula, and now and then a
// comet. No highlights, no glare.
//
// The load screen (html.booting, src/lib/boot.js): a pinhole of space opens
// in the middle of the window and widens until it fills it; when the page is
// ready it closes onto the hero's mass, and the page appears around it.
//
// WebGL. Draws 60 times a second while something moves (the page, the pointer,
// a drop) and 30 while the space only drifts; not at all behind About's solid
// ground, under an open project or in a hidden tab. If the device still cannot
// keep up it draws fewer pixels. The load screen's canvas is freed once played.
// With reduced motion: no intro, no drift, no drops or comets; the liquid sits
// still on its places.

const SECTIONS = ['projects', 'experience', 'education'];
// What rises out of the space as it scrolls into view (once each): the
// hero's words, every section heading, the cards, About's copy, and the
// items Contact keeps in frames.
const EMERGE = '#hero h1, #hero p, #hero a, main section h2, [data-strand="card"], #about p, #contact a[href^="mailto:"], #contact ul, #contact form';
const SLOTS = 16; // blobs that follow places in the page
const DROPS = 8; // loose drops
const INTRO_KINDS = ['ignite', 'pour', 'zoom', 'name'];
const INTRO_HOLDS = [2.5, 2.5, 2.5, 2.6]; // s, per load screen: it holds here until the page is ready
const INTRO_FADE = 0.7; // s: then fades onto the live page
const MAX_PIXELS = 1.4e6;
const BUSY_GAP = 1000 / 60 - 4; // ms between frames while something moves...
const IDLE_GAP = 1000 / 30 - 4; // ...and while it only drifts (less a little, for timer jitter)
const SETTLE_MS = 900; // after the last scroll, until the liquid has caught up
const QUALITY = [1, 0.75, 0.55]; // share of the pixels, stepped down on a slow device

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth01 = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const rnd = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export default function CosmicField() {
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const navRef = useRef(null);

  useEffect(() => {
    const back = backRef.current && makeGL(backRef.current, { cloud: true });
    if (!back) return undefined; // no WebGL: the page reads fine without it
    let front = frontRef.current && makeGL(frontRef.current);
    const bar = navRef.current && makeGL(navRef.current); // the nav bar's own sky
    const navLit = { x0: 0, x1: 0, on: 0, set: false };
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 }; // the pointer, -1..1, for parallax
    const onPointer = (e) => {
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
      busyUntil = Math.max(busyUntil, performance.now() + 500);
    };
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    root.dataset.symbiote = 'cosmic'; // index.css: card dimming, Contact's ground handed to the canvas
    if (bar) root.dataset.symbioteNav = ''; // index.css: the header gives up its own ground

    const blobs = Array.from({ length: SLOTS }, (_, i) => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, tr: 0, k: 34 + 10 * rnd(i + 1), set: false, fx: 0.12 + 0.1 * rnd(i + 31), fy: 0.1 + 0.08 * rnd(i + 57), px: 6.283 * rnd(i + 71), py: 6.283 * rnd(i + 97) }));
    const drops = [];
    const B = new Float32Array((SLOTS + DROPS) * 3);
    const keys = new Float32Array(16);
    const card = { x: 0, y: 0, hw: 0, hh: 0, rad: 0, on: false };
    // The load screen: which one (?intro=ignite|pour|zoom|name), and its clock,
    // which stops at INTRO_HOLD while the page is still booting.
    const introKind = Math.max(0, INTRO_KINDS.indexOf(new URLSearchParams(window.location.search).get('intro') ?? 'name'));
    const intro = { on: !!front && root.classList.contains('booting') && !reduced.matches, clock: 0, fade: 0 };
    const INTRO_HOLD = INTRO_HOLDS[introKind];
    let hero = { x: 0, y: 0, r: 0 };
    let nameBox = [0, 0, 0, 0];
    // The name screen. The page sits under the boot ground, so the name is
    // shown on a copy of the real heading laid over the load screen, which
    // the browser sets exactly as it sets the name, in any window. It simply
    // fades in, plain, while the cloud grows beside it; the copy is the real
    // name's twin, so the hand-over at the fade cannot mismatch. The real name
    // holds its final place from the start (index.css).
    if (intro.on && introKind === 3) root.dataset.symbioteNameHold = '';
    let stage = null;
    const dropStage = () => {
      stage?.box.remove();
      stage = null;
    };
    const makeStage = () => {
      const el = document.querySelector('#hero h1');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 2) return null;
      const cs = getComputedStyle(el);
      const box = document.createElement('div');
      box.setAttribute('aria-hidden', 'true');
      Object.assign(box.style, { position: 'fixed', inset: '0', zIndex: '61', pointerEvents: 'none' });
      const name = el.cloneNode(true);
      name.removeAttribute('id');
      name.removeAttribute('style');
      Object.assign(name.style, {
        position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: '0',
        fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStretch: cs.fontStretch,
        fontStyle: cs.fontStyle, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing,
        textTransform: cs.textTransform, textAlign: cs.textAlign, opacity: '0', transform: 'none',
      });
      box.appendChild(name);
      document.body.append(box);
      return { el, box, name };
    };
    // One frame of the name screen, at load-screen time T.
    const stageFrame = (T) => {
      // follow the real name (should a late font move it) and its colour
      const r = stage.el.getBoundingClientRect();
      const n = stage.name.style;
      n.left = `${r.left}px`;
      n.top = `${r.top}px`;
      n.width = `${r.width}px`;
      n.color = getComputedStyle(stage.el).color;
      n.opacity = smooth01((T - 0.15) / 0.6).toFixed(3);
      nameBox = [r.left, r.top, r.right, r.bottom];
    };
    let focused = null;
    let raf = 0;
    let last = 0;
    let t = 0;
    let lastY = window.scrollY;
    let vScroll = 0;
    let nextDrip = 2;
    let drawn = false;
    let busyUntil = 0;
    let level = 0; // into QUALITY
    let slow = 0;
    let lastTick = 0;

    // The load screen has played: take its canvas off the page and free it.
    const endFront = () => {
      if (!front) return;
      front.canvas.style.display = 'none';
      front.release();
      front = null;
    };

    const size = (L) => {
      const w = window.innerWidth;
      const h = L.canvas.clientHeight || window.innerHeight;
      const s = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt((MAX_PIXELS * (L === back ? QUALITY[level] : 1)) / Math.max(1, w * h)));
      const W = Math.max(1, Math.round(w * s));
      const H = Math.max(1, Math.round(h * s));
      if (L.canvas.width !== W || L.canvas.height !== H) {
        L.canvas.width = W;
        L.canvas.height = H;
      }
      return { w, h };
    };

    // Text elements are measured by their words, not their full-width box.
    const range = document.createRange();
    const rectArr = (el) => {
      if (!el) return [0, 0, 0, 0];
      let r = el.getBoundingClientRect();
      if (el.tagName === 'H2') {
        range.selectNodeContents(el);
        r = range.getBoundingClientRect();
      }
      return r.width > 2 && r.height > 2 ? [r.left, r.top, r.right, r.bottom] : [0, 0, 0, 0];
    };

    const frame = (now, still = false) => {
      const dt = still ? 0 : last ? Math.min((now - last) / 1000, 0.05) : 0;
      // The load screen keeps real time, so a slow GPU drops frames, not seconds.
      const wall = still ? 0 : last ? Math.min((now - last) / 1000, 1.5) : 0;
      last = now;
      t += dt;
      const { w, h } = size(back);
      const sy = window.scrollY;
      const dy = sy - lastY;
      lastY = sy;
      vScroll = dt > 0 ? vScroll + (dy / dt - vScroll) * Math.min(1, dt * 10) : 0;

      // The liquid: each blob springs toward its place, which moves with the
      // page, so it lags and sloshes when the page scrolls. A window of the
      // anchors nearest the reader is in use; a blob that has to change place
      // while both places are off screen jumps instead of crossing it.
      const anchors = readAnchors(w, h, sy);
      const mid = sy + h / 2;
      let near = 0;
      anchors.forEach((a, i) => {
        if (Math.abs(a.y - mid) < Math.abs(anchors[near].y - mid)) near = i;
      });
      const start = Math.max(0, Math.min(anchors.length - SLOTS, near - Math.floor(SLOTS / 2)));
      for (let s = 0; s < SLOTS; s++) {
        const b = blobs[s];
        const i = start + (((s - start) % SLOTS) + SLOTS) % SLOTS;
        const a = anchors[i];
        // Each blob wanders slowly round its place on its own path (two slow
        // waves at unrelated rates, 25-50 s), so the space drifts and changes
        // shape without ever going anywhere fast.
        const wa = a && !reduced.matches ? 1 : 0;
        const wx = (Math.sin(t * b.fx + b.px) + 0.5 * Math.sin(t * b.fx * 1.73 + b.py)) / 1.5;
        const wy = (Math.sin(t * b.fy + b.py) + 0.5 * Math.sin(t * b.fy * 1.41 + b.px)) / 1.5;
        const tx = a ? a.x + wx * wa * Math.min(a.r * 0.45, w * 0.09) : b.x;
        const ty = a ? a.y - sy + wy * wa * Math.min(a.r * 0.3, h * 0.06) : b.y;
        b.tr = a ? a.r : 0;
        const far = Math.hypot(tx - b.x, ty - b.y) > h * 1.3 && (b.y < -h * 0.3 || b.y > h * 1.3);
        if (!b.set || still || far) {
          if (!b.set || still) b.r = b.tr;
          Object.assign(b, { x: tx, y: ty, vx: 0, vy: 0, set: true });
        } else {
          const c = 2 * Math.sqrt(b.k) * 1.05; // settles without overshoot
          b.vx += (b.k * (tx - b.x) - c * b.vx) * dt;
          b.vy += (b.k * (ty - b.y) - c * b.vy) * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        b.r += (b.tr - b.r) * Math.min(1, still ? 1 : dt * 2);
        B.set([b.x, b.y, Math.max(0, b.r)], s * 3);
      }

      // Drops: a fast scroll shakes some loose; left alone it drips slowly.
      if (!still && !reduced.matches) {
        const visible = blobs.filter((b) => b.r > 40 && b.y > -b.r && b.y < h + b.r);
        const shake = Math.abs(vScroll) > 1600 && Math.random() < dt * 1.5;
        nextDrip -= dt;
        if (visible.length && shake && drops.length < 3) {
          const b = visible[Math.floor(Math.random() * visible.length)];
          drops.push({ x: b.x + (Math.random() - 0.5) * b.r * 0.8, y: b.y + b.r * 0.85, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.abs(vScroll) * 0.12, r0: 10 + Math.random() * (shake ? 22 : 12), age: 0, life: shake ? 1.3 : 2.2 });
          nextDrip = 2.5 + Math.random() * 3;
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age += dt;
          d.vy += 700 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt - dy * 0.35; // partly carried by the page
          if (d.age > d.life || d.y > h + 60) drops.splice(i, 1);
        }
      } else drops.length = 0;
      for (let i = 0; i < DROPS; i++) {
        const d = drops[i];
        const r = d ? d.r0 * (1 - smooth01(d.age / d.life)) : 0;
        B.set(d ? [d.x, d.y, r] : [0, 0, 0], (SLOTS + i) * 3);
      }

      // The spotlight: the card nearest the middle, if near enough.
      let best = null;
      let bd = h * 0.38;
      for (const id of SECTIONS) {
        for (const el of document.getElementById(id)?.querySelectorAll('[data-strand="card"]') ?? []) {
          const r = el.getBoundingClientRect();
          if (r.width < 2) continue;
          const dist = Math.abs(r.top + r.height / 2 - h / 2);
          if (dist < bd) {
            bd = dist;
            best = { el, r };
          }
        }
      }
      if (best) {
        const pad = 26;
        const g = { x: best.r.left + best.r.width / 2, y: best.r.top + best.r.height / 2, hw: best.r.width / 2 + pad, hh: best.r.height / 2 + pad };
        const e = card.on && !still ? Math.min(1, dt * 8) : 1;
        card.x += (g.x - card.x) * e;
        card.y += (g.y - card.y) * e;
        card.hw += (g.hw - card.hw) * e;
        card.hh += (g.hh - card.hh) * e;
        card.on = true;
      }
      const diag = Math.hypot(card.hw, card.hh) * 2.2;
      card.rad += ((best ? diag : 0) - card.rad) * Math.min(1, still ? 1 : dt * 5);
      if (!best && card.rad < 2) card.on = false;
      const next = best?.el ?? null;
      if (next !== focused) {
        focused?.removeAttribute('data-symbiote-focus');
        next?.setAttribute('data-symbiote-focus', '');
        if (next) root.dataset.symbioteFocus = '';
        else delete root.dataset.symbioteFocus;
        focused = next;
      }

      // Contact: the flood comes down the section as it scrolls in; the key
      // items surface on islands once it has mostly filled.
      const contact = document.getElementById('contact');
      const red = rectArr(contact);
      const ch = red[3] - red[1];
      const flood = smooth01((h * 0.9 - red[1]) / (h * 0.65));
      const floodY = red[1] + flood * (ch + 80);
      const keyOn = smooth01((flood - 0.55) / 0.4);
      const keyEls = contact
        ? [contact.querySelector('h2'), contact.querySelector('a[href^="mailto:"]'), contact.querySelector('ul'), contact.querySelector('form') ?? contact.querySelector('button.lg\\:hidden')]
        : [];
      for (let i = 0; i < 4; i++) keys.set(rectArr(keyEls[i]), i * 4);

      // The load screen: runs its clock, holds while the page boots, then
      // fades onto the page as the content starts to emerge.
      let introOn = false;
      if (intro.on) {
        const booting = root.classList.contains('booting');
        if (!(booting && intro.clock >= INTRO_HOLD)) intro.clock += wall;
        intro.fade = smooth01((intro.clock - INTRO_HOLD) / INTRO_FADE);
        if (intro.clock >= INTRO_HOLD - 0.15) startEmerge();
        hero = heroMass(w, h);
        if (introKind === 3) {
          if (!stage && intro.clock > 0.05) stage = makeStage();
          if (stage) stageFrame(intro.clock);
        }
        if (intro.fade >= 1) {
          intro.on = false;
          dropStage();
          endFront();
        }
        introOn = intro.on;
      }

      // The nav: the current section's link, followed smoothly.
      const cur = document.querySelector('header nav a[aria-current="true"]');
      const cr = cur && cur.offsetParent ? cur.getBoundingClientRect() : null;
      const ne = navLit.set && !still ? Math.min(1, dt * 9) : 1;
      if (cr) {
        navLit.x0 += (cr.left - navLit.x0) * ne;
        navLit.x1 += (cr.right - navLit.x1) * ne;
        navLit.set = true;
      }
      navLit.on += ((cr ? 1 : 0) - navLit.on) * (still ? 1 : Math.min(1, dt * 6));
      const pe = reduced.matches ? 0 : Math.min(1, dt * 2.5);
      ptr.x += (ptr.tx - ptr.x) * pe;
      ptr.y += (ptr.ty - ptr.y) * pe;

      const draw = (L, layer) =>
        L.paint(w, (gl, U) => {
          gl.uniform1f(U.uTime, t);
          gl.uniform1f(U.uScroll, sy);
          gl.uniform3fv(U.uB, B);
          gl.uniform1f(U.uK, 90);
          gl.uniform4f(U.uCard, card.x, card.y, card.hw, card.hh);
          gl.uniform1f(U.uCardR, card.on ? card.rad : 0);
          gl.uniform4f(U.uRed, ...red);
          gl.uniform1f(U.uFlood, floodY);
          gl.uniform4fv(U.uKey, keys);
          gl.uniform1f(U.uKeyOn, keyOn);
          gl.uniform1f(U.uLayer, layer);
          gl.uniform1f(U.uIntro, introKind);
          gl.uniform1f(U.uIT, intro.clock);
          gl.uniform3f(U.uHero, hero.x, hero.y, hero.r);
          gl.uniform4f(U.uName, ...nameBox);
          gl.uniform1f(U.uFade, intro.fade);
          gl.uniform1f(U.uComets, reduced.matches || layer === 2 ? 0 : 1);
          gl.uniform3f(U.uNav, navLit.x0, navLit.x1, navLit.on);
          gl.uniform2f(U.uPtr, ptr.x, ptr.y);
        });
      // Until it starts to fade the load screen is solid, so what is under it
      // is drawn once, to have the shaders ready, and then left alone.
      const hidden = drawn && introOn && intro.fade === 0;
      const about = document.getElementById('about')?.getBoundingClientRect();
      const behindAbout = about && about.top <= 0 && about.bottom >= h;
      if (!hidden && !behindAbout) draw(back, 0);
      if (introOn) {
        size(front);
        draw(front, 1);
      }
      if (bar && !hidden && (w >= 768 || sy < 60)) {
        // on a phone the bar scrolls away
        size(bar);
        draw(bar, 2);
      }
      if (!drawn) {
        drawn = true;
        root.classList.add('sphere-on'); // hides the boot screen's placeholder
      }
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (window.scrollY !== lastY) busyUntil = Math.max(busyUntil, now + SETTLE_MS);
      const busy = intro.on || drops.length > 0 || now < busyUntil;
      // The browser asks for a frame at the screen's own rate unless drawing
      // holds it up; about a second of that and the pixels are cut.
      if (!intro.on && level < QUALITY.length - 1) {
        slow = lastTick && now - lastTick > 24 ? slow + 1 : Math.max(0, slow - 2);
        if (slow > 40) {
          level++;
          slow = 0;
        }
      }
      lastTick = now;
      if (last && now - last < (busy ? BUSY_GAP : IDLE_GAP)) return;
      frame(now);
    };
    const start = () => {
      // An open project covers the page with its own cloud: one draws at a time.
      if (raf || document.hidden || 'projectOpen' in root.dataset) return;
      if (!intro.on) endFront();
      if (reduced.matches) {
        frame(performance.now(), true);
        return;
      }
      last = 0;
      lastTick = 0;
      slow = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const still = () => reduced.matches && frame(performance.now(), true);
    const onVisibility = () => (document.hidden ? stop() : start());
    const onCover = () => ('projectOpen' in root.dataset ? stop() : start());
    const onMotion = () => {
      stop();
      start();
    };

    // Content emerges in depth: tilted back, lower and smaller, as if deep in
    // the space, it rises and settles flat as it comes into view, then holds.
    // index.css draws it with the individual translate/scale/rotate properties,
    // so it composes with framer-motion's own transforms instead of fighting them.
    let io = null;
    const lifted = [];
    const startEmerge = () => {
      if (io || reduced.matches) return;
      root.dataset.symbiote3d = '';
      const els = [...document.querySelectorAll(EMERGE)].filter((el) => !(introKind === 3 && el.matches('#hero h1')));
      for (const el of els) {
        el.classList.add('emerge');
        const par = el.parentElement;
        if (par && !par.style.perspective) {
          par.style.perspective = '1400px';
          lifted.push(par);
        }
      }
      io = new IntersectionObserver(
        (entries) => {
          let i = 0;
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const el = e.target;
            el.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;
            el.classList.add('emerged');
            setTimeout(() => (el.style.transitionDelay = ''), 1600);
            io.unobserve(el);
            i++;
          }
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
      );
      els.forEach((el) => io.observe(el));
    };
    const bootDone = setTimeout(startEmerge, intro.on ? 9000 : 0); // a fallback; the load screen starts it
    window.addEventListener('site:ready', startEmerge);

    window.addEventListener('scroll', still, { passive: true });
    // redraw when the nav marks a new current section (it does so after the
    // scroll that caused it), so a still frame never shows the void a step late
    const navWatch = new MutationObserver(still);
    navWatch.observe(document.querySelector('header') ?? document.body, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('resize', still);
    window.addEventListener('site:ready', still);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(COVER_EVENT, onCover);
    reduced.addEventListener('change', onMotion);
    start();

    return () => {
      // The WebGL contexts are kept: StrictMode mounts this twice on the
      // same canvases, and a lost context could not be had back.
      stop();
      window.removeEventListener('scroll', still);
      navWatch.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', still);
      window.removeEventListener('site:ready', still);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(COVER_EVENT, onCover);
      reduced.removeEventListener('change', onMotion);
      focused?.removeAttribute('data-symbiote-focus');
      delete root.dataset.symbiote;
      delete root.dataset.symbioteFocus;
      delete root.dataset.symbioteNav;
      clearTimeout(bootDone);
      window.removeEventListener('site:ready', startEmerge);
      io?.disconnect();
      for (const el of document.querySelectorAll('.emerge')) {
        el.classList.remove('emerge', 'emerged');
        el.style.transitionDelay = '';
      }
      for (const par of lifted) par.style.perspective = '';
      delete root.dataset.symbiote3d;
      delete root.dataset.symbioteNameHold;
      dropStage();
    };
  }, []);

  return (
    <>
      {/* The liquid: behind the page. */}
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 block h-[100lvh] w-full" />
      {/* The load screen only: above everything while it plays. */}
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] block h-[100lvh] w-full" />
      {/* The nav bar's sky: just under the bar, over the page. */}
      <canvas ref={navRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[49] block h-12 md:fixed w-full md:h-[60px]" />
    </>
  );
}
