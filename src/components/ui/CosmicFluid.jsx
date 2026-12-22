import { useEffect, useRef, useState } from 'react';
import CosmicField from './CosmicField';
import { readAnchors } from './cosmicAnchors';
import * as S from './fluidShaders';
import { FRAG as INTRO_FRAG, VERT as INTRO_VERT } from './cosmicShader';

// Cosmic, as a real fluid. The space is dye in a GPU Stable Fluids
// simulation (velocity, pressure, vorticity, the method of GPU Gems ch. 38);
// the page only says where the dye should gather (the open half of the
// hero, a body beside each card, the card in focus, the Contact flood), and
// a slow FORM pass pulls it there. Everything between is the fluid's own
// doing:
//
//   - scrolling shifts the velocity field with the page and the dye a little
//     less, so the mass lags, stretches into necks and settles back;
//   - gravity acts on the rims only, so edges sag into drips that curl away;
//   - the pointer stirs it, and a few small eddies keep it moving at rest;
//   - the nebula is a second dye channel, carried by the same flow.
//
// The display pass reads the dye as a mask with a wobbling threshold, bends
// the stars at the rim and smears them along the flow. At Contact the canvas
// paints the carmine ground itself (index.css hands it over) so the flood can
// take it, leaving the key items on islands. While <html> is .booting, a
// second canvas above everything plays the load screen: a pinhole of space
// that opens to fill the window, then closes onto the hero's mass.
//
// Needs float render targets (WebGL2, or WebGL1 with half floats); without
// them it falls back to CosmicField, the blob version. Pauses in hidden
// tabs. With reduced motion: no simulation, no intro, no comets; the shapes
// are drawn still.

const SIM_RES = 128; // velocity grid, short side
const DYE_RES = 512; // dye grid, short side
const PRESSURE_ITERS = 20;
const CURL = 6;
const VEL_DISSIPATION = 0.35;
const FILL = 1.6; // per second, toward the page's shapes
const DRAIN = 0.55; // per second, where the page wants none (wisps linger)
const GRAVITY = 45; // sim texels / s², rims only
const DYE_CARRY = 0.88; // how much of the scroll the dye follows
const MAX_PIXELS = 1.4e6;
const EXIT_DUR = 1.1;
const SECTIONS = ['projects', 'experience', 'education'];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth01 = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const easeSite = (x) => 1 - Math.pow(1 - clamp01(x), 4);

// ---------- WebGL plumbing ----------

function getContext(canvas) {
  const params = { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: true };
  let gl = canvas.getContext('webgl2', params);
  const isGL2 = !!gl;
  if (!gl) gl = canvas.getContext('webgl', params);
  if (!gl || gl.isContextLost()) return null;
  let type;
  let internal;
  let linear = true;
  if (isGL2) {
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
    type = gl.HALF_FLOAT;
    internal = gl.RGBA16F;
  } else {
    const hf = gl.getExtension('OES_texture_half_float');
    if (!hf) return null;
    type = hf.HALF_FLOAT_OES;
    internal = gl.RGBA;
    linear = !!gl.getExtension('OES_texture_half_float_linear');
  }
  const ctx = { gl, type, internal, filter: linear ? gl.LINEAR : gl.NEAREST };
  // Some devices advertise float targets and then refuse them: test one.
  const probe = makeFBO(ctx, 4, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, probe.fb);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return ok ? ctx : null;
}

function makeFBO(ctx, w, h) {
  const { gl } = ctx;
  gl.activeTexture(gl.TEXTURE0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, ctx.filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, ctx.filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, ctx.internal, w, h, 0, gl.RGBA, ctx.type, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return {
    tex, fb, w, h,
    attach(id) {
      gl.activeTexture(gl.TEXTURE0 + id);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      return id;
    },
  };
}

function makeDouble(ctx, w, h) {
  let a = makeFBO(ctx, w, h);
  let b = makeFBO(ctx, w, h);
  return {
    w, h,
    get read() { return a; },
    get write() { return b; },
    swap() { [a, b] = [b, a]; },
  };
}

function program(gl, vsSrc, fsSrc) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsSrc));
  gl.bindAttribLocation(p, 0, 'aPosition');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '');
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u, use: () => gl.useProgram(p) };
}

// ---------- the component ----------

export default function CosmicFluid() {
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (fallback) return undefined;
    const ctx = backRef.current && getContext(backRef.current);
    const introGL = frontRef.current && frontRef.current.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!ctx || !introGL || introGL.isContextLost()) {
      setFallback(true);
      return undefined;
    }
    const { gl } = ctx;
    let P;
    let intro;
    try {
      P = {
        clear: program(gl, S.BASE_VS, S.CLEAR_FS),
        splat: program(gl, S.BASE_VS, S.SPLAT_FS),
        advect: program(gl, S.BASE_VS, S.ADVECT_FS),
        div: program(gl, S.BASE_VS, S.DIVERGENCE_FS),
        curl: program(gl, S.BASE_VS, S.CURL_FS),
        vort: program(gl, S.BASE_VS, S.VORTICITY_FS),
        press: program(gl, S.BASE_VS, S.PRESSURE_FS),
        grad: program(gl, S.BASE_VS, S.GRADIENT_FS),
        force: program(gl, S.BASE_VS, S.FORCE_FS),
        form: program(gl, S.BASE_VS, S.FORM_FS),
        display: program(gl, S.BASE_VS, S.DISPLAY_FS),
      };
      intro = program(introGL, INTRO_VERT.replace('attribute vec2 a;', 'attribute vec2 aPosition;').replace('vec4(a,', 'vec4(aPosition,'), INTRO_FRAG);
    } catch (err) {
      console.error('cosmic fluid:', err);
      setFallback(true);
      return undefined;
    }
    for (const g of [gl, introGL]) {
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), g.STATIC_DRAW);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), g.STATIC_DRAW);
      g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      g.enableVertexAttribArray(0);
    }
    const blit = (target) => {
      if (target) {
        gl.viewport(0, 0, target.w, target.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };

    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    root.dataset.symbiote = 'cosmic';

    // Grids sized to the window's shape; rebuilt when it changes.
    let F = null;
    const build = (w, h) => {
      const ar = w / h;
      const dims = (res) => (ar >= 1 ? [Math.round(res * ar), res] : [res, Math.round(res / ar)]);
      const [sw, sh] = dims(SIM_RES);
      const [dw, dh] = dims(DYE_RES);
      F = {
        w, h,
        vel: makeDouble(ctx, sw, sh),
        dye: makeDouble(ctx, dw, dh),
        div: makeFBO(ctx, sw, sh),
        curl: makeFBO(ctx, sw, sh),
        press: makeDouble(ctx, sw, sh),
      };
    };

    const splat = (x, y, vx, vy, r = 0.0025) => {
      const { w, h } = F;
      P.splat.use();
      gl.uniform1i(P.splat.u.uTarget, F.vel.read.attach(0));
      gl.uniform1f(P.splat.u.aspectRatio, w / h);
      gl.uniform2f(P.splat.u.point, x / w, 1 - y / h);
      gl.uniform3f(P.splat.u.color, vx, -vy, 0);
      gl.uniform1f(P.splat.u.radius, r);
      blit(F.vel.write);
      F.vel.swap();
    };

    // The page's wishes, read each frame.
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
    const C = new Float32Array(24);
    const keys = new Float32Array(16);
    const card = { x: 0, y: 0, hw: 0, hh: 0, on: 0 };
    let focused = null;

    const readPage = (w, h, sy, dt, still) => {
      // Up to eight bodies: the largest of the places near the window.
      const anchors = readAnchors(w, h, sy)
        .map((a) => ({ x: a.x, y: a.y - sy, r: a.r }))
        .filter((a) => a.y > -h * 0.6 && a.y < h * 1.6)
        .sort((a, b) => b.r - a.r)
        .slice(0, 8);
      C.fill(0);
      anchors.forEach((a, i) => C.set([a.x, a.y, a.r], i * 3));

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
        Object.assign(card, { x: best.r.left + best.r.width / 2, y: best.r.top + best.r.height / 2, hw: best.r.width / 2 + pad, hh: best.r.height / 2 + pad });
      }
      card.on += ((best ? 1 : 0) - card.on) * (still ? 1 : Math.min(1, dt * 4));
      const next = best?.el ?? null;
      if (next !== focused) {
        focused?.removeAttribute('data-symbiote-focus');
        next?.setAttribute('data-symbiote-focus', '');
        if (next) root.dataset.symbioteFocus = '';
        else delete root.dataset.symbioteFocus;
        focused = next;
      }

      const contact = document.getElementById('contact');
      const red = rectArr(contact);
      const flood = smooth01((h * 0.9 - red[1]) / (h * 0.65));
      const floodY = red[1] + flood * (red[3] - red[1] + 80);
      const keyOn = smooth01((flood - 0.55) / 0.4);
      const keyEls = contact
        ? [contact.querySelector('h2'), contact.querySelector('a[href^="mailto:"]'), contact.querySelector('ul'), contact.querySelector('form') ?? contact.querySelector('button.lg\\:hidden')]
        : [];
      for (let i = 0; i < 4; i++) keys.set(rectArr(keyEls[i]), i * 4);
      return { red, floodY, keyOn, anchors };
    };

    // ---------- the frame ----------
    let raf = 0;
    let last = 0;
    let t = 0;
    let lastY = window.scrollY;
    let vScroll = 0;
    let eddy = 0;
    let drawn = false;
    const pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false };
    const mount = performance.now();
    const iris = { x: 0, y: 0, r: 0 };
    const exit = { booting: root.classList.contains('booting'), t0: -1, from: null, done: !root.classList.contains('booting') };

    const sizeCanvas = (canvas, w, h) => {
      const s = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
      const W = Math.max(1, Math.round(w * s));
      const H = Math.max(1, Math.round(h * s));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      return W / w;
    };

    const step = (dt, shiftPx, page) => {
      const vt = [1 / F.vel.w, 1 / F.vel.h];
      const shiftUv = shiftPx / F.h; // the page moved up by shiftPx: content goes up in uv (y up)

      P.curl.use();
      gl.uniform2f(P.curl.u.texelSize, ...vt);
      gl.uniform1i(P.curl.u.uVelocity, F.vel.read.attach(0));
      blit(F.curl);

      P.vort.use();
      gl.uniform2f(P.vort.u.texelSize, ...vt);
      gl.uniform1i(P.vort.u.uVelocity, F.vel.read.attach(0));
      gl.uniform1i(P.vort.u.uCurl, F.curl.attach(1));
      gl.uniform1f(P.vort.u.curl, CURL);
      gl.uniform1f(P.vort.u.dt, dt);
      blit(F.vel.write);
      F.vel.swap();

      P.force.use();
      gl.uniform2f(P.force.u.texelSize, ...vt);
      gl.uniform1i(P.force.u.uVelocity, F.vel.read.attach(0));
      gl.uniform1i(P.force.u.uDye, F.dye.read.attach(1));
      gl.uniform1f(P.force.u.dt, dt);
      gl.uniform1f(P.force.u.grav, GRAVITY);
      blit(F.vel.write);
      F.vel.swap();

      P.div.use();
      gl.uniform2f(P.div.u.texelSize, ...vt);
      gl.uniform1i(P.div.u.uVelocity, F.vel.read.attach(0));
      blit(F.div);

      P.clear.use();
      gl.uniform1i(P.clear.u.uTexture, F.press.read.attach(0));
      gl.uniform1f(P.clear.u.value, 0.8);
      blit(F.press.write);
      F.press.swap();

      P.press.use();
      gl.uniform2f(P.press.u.texelSize, ...vt);
      gl.uniform1i(P.press.u.uDivergence, F.div.attach(0));
      for (let i = 0; i < PRESSURE_ITERS; i++) {
        gl.uniform1i(P.press.u.uPressure, F.press.read.attach(1));
        blit(F.press.write);
        F.press.swap();
      }

      P.grad.use();
      gl.uniform2f(P.grad.u.texelSize, ...vt);
      gl.uniform1i(P.grad.u.uPressure, F.press.read.attach(0));
      gl.uniform1i(P.grad.u.uVelocity, F.vel.read.attach(1));
      blit(F.vel.write);
      F.vel.swap();

      P.advect.use();
      gl.uniform2f(P.advect.u.texelSize, ...vt);
      gl.uniform1i(P.advect.u.uVelocity, F.vel.read.attach(0));
      gl.uniform1i(P.advect.u.uSource, F.vel.read.attach(0));
      gl.uniform1f(P.advect.u.dt, dt);
      gl.uniform1f(P.advect.u.dissipation, VEL_DISSIPATION);
      gl.uniform2f(P.advect.u.shift, 0, shiftUv);
      blit(F.vel.write);
      F.vel.swap();

      gl.uniform1i(P.advect.u.uVelocity, F.vel.read.attach(0));
      gl.uniform1i(P.advect.u.uSource, F.dye.read.attach(1));
      gl.uniform1f(P.advect.u.dissipation, 0);
      gl.uniform2f(P.advect.u.shift, 0, shiftUv * DYE_CARRY);
      blit(F.dye.write);
      F.dye.swap();

      form(dt, page);
    };

    const form = (dt, page) => {
      P.form.use();
      gl.uniform1i(P.form.u.uSource, F.dye.read.attach(0));
      gl.uniform2f(P.form.u.view, F.w, F.h);
      gl.uniform1f(P.form.u.dt, dt);
      gl.uniform1f(P.form.u.uTime, t);
      gl.uniform3fv(P.form.u.uC, C);
      gl.uniform4f(P.form.u.uBox, card.x, card.y, card.hw, card.hh);
      gl.uniform1f(P.form.u.uBoxOn, card.on);
      gl.uniform4f(P.form.u.uRed, ...page.red);
      gl.uniform1f(P.form.u.uFlood, page.floodY);
      gl.uniform4fv(P.form.u.uKey, keys);
      gl.uniform1f(P.form.u.uKeyOn, page.keyOn);
      gl.uniform1f(P.form.u.uFill, FILL);
      gl.uniform1f(P.form.u.uDrain, DRAIN);
      blit(F.dye.write);
      F.dye.swap();
    };

    const display = (scale, page, sy) => {
      gl.disable(gl.BLEND);
      P.display.use();
      gl.uniform2f(P.display.u.texelSize, 1 / F.vel.w, 1 / F.vel.h);
      gl.uniform1i(P.display.u.uDye, F.dye.read.attach(0));
      gl.uniform1i(P.display.u.uVelocity, F.vel.read.attach(1));
      gl.uniform2f(P.display.u.view, F.w, F.h);
      gl.uniform2f(P.display.u.dyeTexel, 1 / F.dye.w, 1 / F.dye.h);
      gl.uniform2f(P.display.u.simScale, F.w / F.vel.w, F.h / F.vel.h);
      gl.uniform1f(P.display.u.uPx, 1 / scale);
      gl.uniform1f(P.display.u.uTime, t);
      gl.uniform1f(P.display.u.uScroll, sy);
      gl.uniform1f(P.display.u.uComets, reduced.matches ? 0 : 1);
      gl.uniform4f(P.display.u.uRed, ...page.red);
      gl.uniform4fv(P.display.u.uKey, keys);
      gl.uniform1f(P.display.u.uKeyOn, page.keyOn);
      blit(null);
    };

    const drawIntro = (on, w, h) => {
      const g = introGL;
      const s = sizeCanvas(frontRef.current, w, h);
      g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      if (!on) return;
      g.useProgram(intro.p);
      const u = intro.u;
      g.uniform2f(u.uRes, frontRef.current.width, frontRef.current.height);
      g.uniform1f(u.uScale, s);
      g.uniform1f(u.uTime, t);
      g.uniform1f(u.uScroll, 0);
      g.uniform1f(u.uLayer, 1);
      g.uniform3f(u.uIris, iris.x, iris.y, iris.r);
      g.uniform1f(u.uComets, 0);
      g.uniform4f(u.uRed, 0, 0, 0, 0);
      g.drawElements(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0);
    };

    const frame = (now, still = false) => {
      const dt = still ? 0 : last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      t += dt;
      const w = window.innerWidth;
      const h = backRef.current.clientHeight || window.innerHeight;
      if (!F || Math.abs(F.w - w) > 1 || Math.abs(F.h - h) > 1) build(w, h);
      const scale = sizeCanvas(backRef.current, w, h);
      const sy = window.scrollY;
      const dy = sy - lastY;
      lastY = sy;
      vScroll = dt > 0 ? vScroll + (dy / dt - vScroll) * Math.min(1, dt * 10) : 0;
      const page = readPage(w, h, sy, dt, still);

      if (still) {
        form(10, page); // straight to the shapes
      } else {
        // Stir: scroll shakes the rims, the pointer drags, small eddies idle.
        if (Math.abs(vScroll) > 400 && Math.random() < 0.5) {
          const n = Math.min(2, Math.ceil(Math.abs(vScroll) / 1200));
          for (let i = 0; i < n; i++) {
            const a = page.anchors[Math.floor(Math.random() * Math.max(1, page.anchors.length))];
            if (!a) break;
            const ang = Math.random() * Math.PI * 2;
            splat(a.x + Math.cos(ang) * a.r, a.y + Math.sin(ang) * a.r, (Math.random() - 0.5) * 60, -Math.sign(vScroll) * Math.min(160, Math.abs(vScroll) * 0.15), 0.006);
          }
        }
        if (pointer.moved) {
          splat(pointer.x, pointer.y, pointer.dx * 5, pointer.dy * 5, 0.003);
          pointer.moved = false;
        }
        eddy -= dt;
        if (eddy <= 0 && page.anchors.length) {
          const a = page.anchors[Math.floor(Math.random() * page.anchors.length)];
          const ang = Math.random() * Math.PI * 2;
          splat(a.x + Math.cos(ang) * a.r * 0.6, a.y + Math.sin(ang) * a.r * 0.6, Math.cos(ang + 1.57) * 45, Math.sin(ang + 1.57) * 45, 0.012);
          eddy = 1.4 + Math.random() * 1.2;
        }
        step(dt, dy, page);
      }
      display(scale, page, sy);

      // The load screen, then the glide onto the hero's mass.
      const booting = root.classList.contains('booting');
      if (exit.booting && !booting) Object.assign(exit, { t0: now, from: { ...iris } });
      exit.booting = booting;
      let irisOn = false;
      const hero = page.anchors[0] ?? { x: w * 0.7, y: h * 0.5, r: Math.min(w, h) * 0.25 };
      if (booting && !reduced.matches) {
        const T = (now - mount) / 1000;
        const open = Math.min(w, h) * 0.07;
        Object.assign(iris, { x: w / 2, y: h / 2, r: T < 0.9 ? 0.5 + (open - 0.5) * easeSite(T / 0.9) : open + (Math.hypot(w, h) * 0.6 - open) * smooth01((T - 0.9) / 0.6) });
        irisOn = true;
      } else if (exit.t0 >= 0 && !exit.done) {
        const e = easeSite((now - exit.t0) / 1000 / EXIT_DUR);
        Object.assign(iris, { x: exit.from.x + (hero.x - exit.from.x) * e, y: exit.from.y + (hero.y - exit.from.y) * e, r: exit.from.r + (hero.r * 0.85 - exit.from.r) * e });
        irisOn = e < 1;
        if (e >= 1) exit.done = true;
      }
      if (irisOn || !exit.cleared) {
        drawIntro(irisOn, w, h);
        exit.cleared = !irisOn;
      }
      if (!drawn) {
        drawn = true;
        root.classList.add('sphere-on');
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
    let px = null;
    const onPointer = (e) => {
      if (px) {
        pointer.dx = e.clientX - px.x;
        pointer.dy = e.clientY - px.y;
        pointer.moved = Math.abs(pointer.dx) + Math.abs(pointer.dy) > 0.5;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      px = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('scroll', still, { passive: true });
    window.addEventListener('resize', still);
    window.addEventListener('site:ready', still);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduced.addEventListener('change', onMotion);
    start();

    return () => {
      // The contexts are kept: StrictMode mounts this twice on the same
      // canvases, and a lost context could not be had back.
      stop();
      window.removeEventListener('scroll', still);
      window.removeEventListener('resize', still);
      window.removeEventListener('site:ready', still);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      reduced.removeEventListener('change', onMotion);
      focused?.removeAttribute('data-symbiote-focus');
      delete root.dataset.symbiote;
      delete root.dataset.symbioteFocus;
    };
  }, [fallback]);

  if (fallback) return <CosmicField />;
  return (
    <>
      {/* The fluid: behind the page. */}
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 block h-[100lvh] w-full" />
      {/* The load screen only: above everything while it plays. */}
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] block h-[100lvh] w-full" />
    </>
  );
}
