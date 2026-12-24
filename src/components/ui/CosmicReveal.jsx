import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { makeGL } from './cosmicGL';
import { setCovered } from '../../lib/cover';

// A project opens as a cloud, not a box: it swells out of the place that was
// pressed until it is the ground of the whole screen, and the project rises
// out of it. Going back draws it in again.
//
// The cloud moves while it opens, closes or is scrolled, then rests: nothing
// drifts behind someone reading, and a phone is not drawing a still picture.
//
// No WebGL, or reduced motion: the same view on plain ink, with no growth.

const OPEN_S = 1;
const CLOSE_S = 0.65;
const CONTENT_AT = 0.55; // how far the cloud has grown when the words start
const REST_MS = 2500;
const MAX_PIXELS = 9e5;

const grow = (x) => x * x * 0.35 + (1 - (1 - x) ** 2.4) * 0.65;

// One canvas for every project, made once and moved into the view each time:
// compiling the shader takes long enough to feel, so it happens while the page
// is idle rather than on the press.
let cloud;
function getCloud() {
  if (cloud === undefined || cloud?.gl.isContextLost()) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'pointer-events-none fixed inset-x-0 top-0 h-[100lvh] w-full';
    cloud = makeGL(canvas, { cloud: true });
  }
  return cloud;
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function CosmicReveal({ item, origin, onClose, children }) {
  // What is on screen. It outlives `item` by the length of the closing.
  const [shown, setShown] = useState(item);
  const [isIn, setIsIn] = useState(false);
  const viewRef = useRef(null);
  const engine = useRef(null);
  const direct = useRef(!!item); // arrived on the project's own link
  if (item && item !== shown) setShown(item);

  const open = !!shown;

  useEffect(() => {
    if (reducedMotion()) return undefined;
    const later = window.requestIdleCallback ?? ((f) => setTimeout(f, 1));
    const wait = setTimeout(() => later(getCloud), 4000); // after the load screen
    return () => clearTimeout(wait);
  }, []);

  // The engine lives as long as the view is on screen.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const view = viewRef.current;
    const L = reducedMotion() ? null : getCloud();
    const canvas = L?.canvas;
    if (L) view.prepend(canvas);
    else view.style.backgroundColor = '#0e0f12';

    const S = { k: 0, dir: 0, x: 0, y: 0, t: 20, last: 0, until: 0 };
    let raf = 0;
    let guard = 0;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(MAX_PIXELS / (w * h)));
      const W = Math.round(w * scale);
      const H = Math.round(h * scale);
      if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
      const far = Math.hypot(Math.max(S.x, w - S.x), Math.max(S.y, h - S.y));
      const e = grow(S.k);
      const top = view.scrollTop;
      L.paint(w, (gl, U) => {
        gl.uniform1f(U.uTime, S.t);
        gl.uniform1f(U.uScroll, top * 0.4);
        gl.uniform1f(U.uLayer, 3);
        gl.uniform1f(U.uComets, 0);
        gl.uniform3f(U.uGrow, S.x, S.y, -90 + (far + 290) * e);
        gl.uniform4f(U.uGrowLook, 1 - e * 0.9, 0.55 + 0.45 * e, Math.max(0, (S.k - 0.5) * 2), Math.min(1, top / 120));
      });
    };

    const settle = () => {
      clearTimeout(guard);
      S.k = S.dir > 0 ? 1 : 0;
      const closed = S.dir < 0;
      S.dir = 0;
      if (closed) {
        setShown(null);
        return;
      }
      setIsIn(true);
      S.until = performance.now() + REST_MS;
    };

    const frame = (now) => {
      raf = 0;
      const dt = S.last ? Math.min((now - S.last) / 1000, 0.12) : 0; // a slow phone drops frames, not time
      S.last = now;
      S.t += dt;
      if (S.dir) {
        S.k = Math.max(0, Math.min(1, S.k + (S.dir * dt) / (S.dir > 0 ? OPEN_S : CLOSE_S)));
        if (S.dir > 0 && S.k > CONTENT_AT) setIsIn(true);
      }
      draw();
      if (S.dir && S.k === (S.dir > 0 ? 1 : 0)) settle(); // at the end it is heading for, not the one it left
      if (S.dir || now < S.until) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!L) return;
      S.until = performance.now() + REST_MS;
      if (raf) return;
      S.last = 0;
      raf = requestAnimationFrame(frame);
    };

    engine.current = {
      go(dir, at) {
        if (at) Object.assign(S, at);
        S.dir = dir;
        if (dir < 0) setIsIn(false);
        if (!L) {
          settle();
          return;
        }
        wake();
        // A browser that stops drawing (a hidden tab, a lost context) must not
        // leave the reader on a blank screen or stuck in a closed project.
        clearTimeout(guard);
        guard = setTimeout(settle, 2000);
      },
      jump() {
        S.k = 1;
        S.dir = 1;
        settle();
        wake();
      },
    };

    view.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(guard);
      view.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      canvas?.remove();
      engine.current = null;
      setIsIn(false);
    };
  }, [open]);

  // Open and close.
  const id = item?.id;
  useEffect(() => {
    if (!id) direct.current = false;
    const E = engine.current;
    if (!E) return;
    const middle = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    if (!id) E.go(-1, origin ?? middle);
    else if (direct.current) E.jump();
    else E.go(1, origin ?? middle);
  }, [id, origin]);

  // The page underneath: still, out of reach, and given back as it was.
  useEffect(() => {
    if (!open) return undefined;
    const page = document.getElementById('root');
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    page.inert = true;
    // On a direct link the page's space is still running the load screen.
    if (!direct.current) setCovered(true);
    viewRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      page.inert = false;
      setCovered(false);
      if (opener instanceof HTMLElement && opener !== document.body) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!shown) return null;

  // Portalled to <body>, over the nav and the dock, under the load screen.
  return createPortal(
    <div
      ref={viewRef}
      role="dialog"
      aria-modal="true"
      aria-label={shown.name}
      tabIndex={-1}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className={`fixed inset-0 z-[58] overflow-y-auto overscroll-contain outline-none ${isIn ? 'is-in' : ''}`}
    >
      <div className={`relative ${isIn ? 'opacity-100' : 'opacity-0 transition-opacity duration-150'}`}>
        <div className="mx-auto max-w-[1240px] px-5 pt-[env(safe-area-inset-top)] sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 inline-flex min-h-14 items-center gap-2 px-2 text-[16px] font-semibold text-text-primary hover:text-accent-bright"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Back
          </button>
        </div>
        {children(shown)}
      </div>
    </div>,
    document.body,
  );
}
