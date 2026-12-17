import { useEffect, useRef } from 'react';

// One sphere of strands that travels with the reader.
//
// In the hero it sits large beside the name. On a first visit its strands
// sweep in from both edges of the window and wind into it; later visits in
// the same session open with it already wound. As the page scrolls, the
// sphere falls up to the top bar and bounces along under it, in hops that
// get smaller and flatten it a little on each touch, and the last hop lands
// it in the bar's logo spot, where it stays. It follows its place on a
// spring, so a quick scroll throws it a little past and it bounces back.
//
// Each section with cards owns a few of its strands. As a section comes up,
// its strands leave the docked sphere, through one point on its underside,
// and fly down to that section's cards: each on an arc swinging out to one
// side, with a ripple running along it, swinging toward the viewer in depth
// mid-flight, then wobbling as it lands. Each release spins the sphere a
// little. The strands break away from it and rest as threads along the
// cards' top edges, and scroll away with them, riding each section's own
// 3D tilt as it arrives and leaves. So the sphere in the bar
// grows lighter section by section. Scrolling back up draws them home again.
// At the contact section the sphere leaves the bar for the open space at the
// section's right, and every strand flies back into it until it is whole.
//
// Strands leave and return through that one point, like thread through an
// eyelet, a section of each strand at a time, so the motion only ever
// converges and diverges and never tangles.
//
// Two looks (the look prop): 'particles', two braided plies of flowing light
// over a faint guide line, and 'colour', carmine and rose silk lines.
//
// Two canvases: the sphere is drawn above the page (so the bone and carmine
// sections never hide it, and it turns ink over the bone ground); the
// strands resting on the cards are drawn behind it, so they pass under the
// type. Hover leans nearby strands aside a little and brightens them; a click
// on the sphere sends a soft ripple across it. Canvas 2D, no library.
// Pauses in hidden tabs; with reduced motion, no intro and still frames.

const PALETTES = {
  carmine: { fibre: '239, 233, 221', core: '255, 222, 226', glow: '240, 80, 106' },
  biolume: { fibre: '190, 232, 245', core: '214, 250, 255', glow: '56, 196, 255' },
};
// Over the bone About section the sphere is drawn in ink.
const ON_BONE = { fibre: '14, 15, 18', core: '14, 15, 18', glow: '176, 18, 43' };

const TAU = Math.PI * 2;
const N = 42; // strands in the sphere
const M = 96; // samples per strand
const KEEP_EVERY = 3; // one strand in three always stays in the sphere
// The sections whose cards take strands, in page order.
const SECTIONS = ['projects', 'experience', 'education'];
// Particles look: braided plies and light flowing along them.
const PLIES = 2;
const PER_PLY = 72; // particles per ply on a full-size strand
const BRAID_TURNS = 9;
// Travel to the bar: hops along the underside of the bar, then into it.
const HOPS = 3;
const HOP_DEPTH = 0.21; // first hop's dip, share of the window height
const SQUASH = 0.16; // flattening on each touch of the bar
const SPRING_K = 170; // the sphere follows its place on a spring...
const SPRING_ZETA = 0.62; // ...a little under-damped, so it settles with a bounce
// Leaving the load screen the sphere glides, not springs: a long trip on the
// spring overshoots and wobbles. Timed and eased on the site's curve, it
// lands exactly, then the spring takes over from rest.
const EXIT_DUR = 1.1;
// Fan-out flight.
const FLIGHT_S = 1.6; // seconds a section's strands take to fly out (or home)
const SWING = 0.26; // sideways arc, share of the flight's length
const RIPPLE_PX = 16; // travelling ripple along a strand in flight
const LIFT_Z = 0.26; // how far toward the viewer a strand swings mid-flight
const WOBBLE_PX = 7; // landing wobble
const INTRO_KEY = 'strands-wound';

// Pointer response: visible, never enough to lose the sphere.
const HOVER_R = 70; // px
const HOVER_PUSH = 7; // px
const TILT = 0.14; // rad
const RIPPLE_A = 0.07; // share of the radius
const RIPPLE_SPEED = 2.4; // rad/s across the sphere
const RIPPLE_LIFE = 1.5; // s

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth01 = (x) => {
  const v = clamp01(x);
  return v * v * (3 - 2 * v);
};
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const rand = (a, b) => a + Math.random() * (b - a);
const bez = (a, b, c, d, q) => {
  const v = 1 - q;
  return v * v * v * a + 3 * v * v * q * b + 3 * v * q * q * c + q * q * q * d;
};

// A resting strand's path: down the spine from (ax, ay) to the node's height
// by, round a soft corner, then out along the branch to cx. A path with
// ay === by is a plain horizontal thread (a section with no spine).
const CORNER = 16;
function restAt(r, k) {
  const rad = Math.max(0, Math.min(CORNER, r.by - r.ay, r.cx - r.ax));
  const L1 = Math.max(0, r.by - rad - r.ay);
  const L2 = (Math.PI / 2) * rad;
  const L3 = Math.max(0, r.cx - r.ax - rad);
  const d = k * (L1 + L2 + L3);
  if (d <= L1) return [r.ax, r.ay + d, 1, 0]; // x, y, and the normal
  if (d <= L1 + L2) {
    const a = (d - L1) / (rad || 1);
    return [r.ax + rad - rad * Math.cos(a), r.by - rad + rad * Math.sin(a), Math.cos(a), -Math.sin(a)];
  }
  return [r.ax + rad + (d - L1 - L2), r.by, 0, -1];
}

function makeFibres() {
  const fibres = [];
  for (let i = 0; i < N; i++) {
    const z = rand(-1, 1);
    const a = rand(0, TAU);
    const r = Math.sqrt(1 - z * z);
    const n = [r * Math.cos(a), r * Math.sin(a), z];
    const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = norm(cross(n, t));
    const v = cross(n, u);
    fibres.push({
      u,
      v,
      theta0: rand(0, TAU),
      arc: rand(1.1, 1.9) * Math.PI,
      rr: rand(0.9, 1.06),
      wob: rand(0, TAU),
      flow: rand(0.18, 0.5) * (Math.random() < 0.5 ? -1 : 1),
      side: i % 2 ? 1 : -1,
      inY: rand(-0.6, 0.6),
      alpha: rand(0.45, 0.85),
      sent: i % KEEP_EVERY !== 0,
      mix: rand(0, 1), // colour look: where it sits between carmine and rose
      seed: Float32Array.from({ length: PLIES * PER_PLY }, () => Math.random()),
      rest: null, // resting path, page px: down the spine from (ax, ay) to by, then out to cx
      card: null,
      xs: new Float32Array(M),
      ys: new Float32Array(M),
      zs: new Float32Array(M),
      out: new Uint8Array(M), // 1 where the point is off the sphere
      ox: new Float32Array(M),
      oy: new Float32Array(M),
      heat: new Float32Array(M),
      lift: new Float32Array(M), // 3D: >1 nearer the viewer in flight
      settleT: -1,
      landed: false,
    });
  }
  // Each section takes an equal share of the sent strands; within a share
  // they leave in a clean wave.
  const sent = fibres.filter((f) => f.sent);
  const share = Math.ceil(sent.length / SECTIONS.length);
  sent.forEach((f, i) => {
    f.group = Math.floor(i / share);
    f.order = (i % share) / share;
  });
  fibres.forEach((f, i) => {
    f.introOrder = (i % 2 ? i + N : i) / (2 * N);
  });
  return fibres;
}
// The site's ease, cubic-bezier(.2,.7,.1,1), solved for y at time x.
function easeSite(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bz = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (bz(0.2, 0.1, m) < x) lo = m;
    else hi = m;
  }
  return bz(0.7, 1, (lo + hi) / 2);
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

export default function StrandField({ palette = 'carmine', look = 'particles' }) {
  const backRef = useRef(null);
  const frontRef = useRef(null);

  useEffect(() => {
    const back = backRef.current;
    const front = frontRef.current;
    if (!back || !front) return undefined;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    const C = PALETTES[palette] ?? PALETTES.carmine;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: -9999, y: -9999 };
    let firstVisit = true;
    try {
      firstVisit = !sessionStorage.getItem(INTRO_KEY);
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* storage blocked: play the intro */
    }

    const fibres = makeFibres();
    const ripples = [];
    const tilt = { x: 0, y: 0 };
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let t = 0;
    let st = 0; // the sphere's own clock: spin and surface flow
    let sphereNow = { cx: 0, cy: 0, R: 1 };
    const spring = { ready: false };
    const exit = { booting: document.documentElement.classList.contains('booting'), t0: -1, x: 0, y: 0, r: 0 };
    let relSum = 0;
    const groupP = SECTIONS.map(() => 0); // each section's flight, 0..1, over time
    const groupOn = SECTIONS.map(() => false);

    // Where the sphere is and how big, from how far the page has scrolled.
    const place = () => {
      const phone = w < 768;
      // While the load screen is up (src/lib/boot.js) the sphere is its
      // animation: centred in the window. When the screen goes, the spring
      // carries it from here to its place beside the name.
      if (document.documentElement.classList.contains('booting')) {
        const Rb = phone ? Math.min(w * 0.3, 130) : Math.min(h * 0.2, 190);
        return { cx: w / 2, cy: h / 2, R: Rb, dock: 0, home: 0, floorY: -Infinity, squash: 0 };
      }
      const hero = document.getElementById('hero');
      const hr = hero ? hero.getBoundingClientRect() : { top: 0, height: h };
      // Phones start it in the hero's spot (data-strand="hero"), top right
      // beside the name, so it is in view above the tab bar on any phone.
      const spot = phone ? document.querySelector('[data-strand="hero"]')?.getBoundingClientRect() : null;
      const hasSpot = spot && spot.width > 2;
      const R0 = hasSpot ? spot.width / 2 : phone ? Math.min(w * 0.3, 120) : Math.min(w * 0.19, hr.height * 0.3, 270);
      const c0 = hasSpot
        ? { x: spot.left + spot.width / 2, y: spot.top + spot.height / 2 }
        : phone
          ? { x: w * 0.56, y: hr.top + hr.height * 0.8 }
          : { x: w * 0.66, y: hr.top + hr.height * 0.5 };
      // Docked: in the top bar's logo spot (data-strand="logo"); the corner
      // is only a fallback if the spot is missing or hidden.
      const logo = document.querySelector('[data-strand="logo"]');
      const lr = logo ? logo.getBoundingClientRect() : null;
      const inBar = lr && lr.width > 2;
      const barBottom = logo?.closest('header')?.getBoundingClientRect().bottom ?? 60;
      const Rd = inBar ? lr.width / 2 : 26;
      const cd = inBar ? { x: lr.left + lr.width / 2, y: lr.top + lr.height / 2 } : { x: 16 + Rd, y: 16 + Rd };
      // Phones dock sooner: the text runs full width there, so the trip under it
      // is kept short.
      const dock = smooth01(window.scrollY / Math.max(1, hr.height * (phone ? 0.42 : 0.75)));
      const e = easeInOut(dock);
      let R = R0 + (Rd - R0) * e;
      // The bar acts as the floor, upside down: the sphere falls up to just
      // under it, bounces along it in hops that get smaller, and the last hop
      // lands it in the logo spot. Staying under the bar, it never covers the
      // links; the hero has scrolled away by the time it nears the name.
      const ceil = (inBar ? barBottom + 6 : 12) + R * 1.25; // 1.25: the front bulges in perspective
      const RISE = 0.3;
      let cx;
      let cy;
      let squash = 0;
      let floorY = ceil; // the centre may not rise above this: the bar
      if (e < RISE) {
        const a = e / RISE;
        cx = c0.x + (cd.x - c0.x) * 0.12 * a;
        cy = c0.y + (Math.max(ceil, cd.y) - c0.y) * a * a; // accelerating, as if falling
        squash = Math.exp(-(((a - 1) / 0.08) ** 2)) * SQUASH;
      } else {
        const p = ((e - RISE) / (1 - RISE)) * HOPS;
        const hop = Math.min(HOPS - 1, Math.floor(p));
        const u = p - hop;
        const x0 = c0.x + (cd.x - c0.x) * 0.12;
        cx = x0 + (cd.x - x0) * ((e - RISE) / (1 - RISE));
        // Phones: shallow hops, so it skims under the bar instead of dipping over
        // the text, which runs the full width there.
        const depth = h * HOP_DEPTH * (phone ? 0.3 : 1) * Math.pow(0.45, hop);
        // The floor line eases from under the bar into the logo spot over the last hop.
        const into = hop === HOPS - 1 ? easeInOut(u) : 0;
        const floor = ceil + (cd.y - ceil) * into;
        floorY = floor;
        cy = floor + 4 * u * (1 - u) * depth;
        const touch = Math.exp(-((u / 0.07) ** 2)) + (hop < HOPS - 1 ? Math.exp(-(((1 - u) / 0.07) ** 2)) : 0);
        squash = Math.min(1, touch) * SQUASH * Math.pow(0.6, hop) * (1 - into);
      }
      // At the contact section the sphere leaves the corner for the open
      // space at the section's right, beside the heading, and grows again.
      const contact = document.getElementById('contact');
      const ct = contact ? contact.getBoundingClientRect().top : Infinity;
      const home = smooth01((h * 0.95 - ct) / (h * 0.6));
      if (home > 0) {
        // Sized and centred on the heading block (heading, address, copy
        // button), so it sits beside it and clear of the form below.
        // On phones the address runs the full width, so the sphere sits beside
        // the heading alone, sized to it.
        const h2 = contact.querySelector('h2');
        const block = (phone ? h2 : h2?.parentElement)?.getBoundingClientRect();
        const bh = block ? block.height : 200;
        const Rc = phone ? Math.max(22, Math.min(30, bh / 2)) : Math.max(50, Math.min(105, bh / 2 - 8));
        const hx = phone ? w - Rc - 20 : w * 0.72;
        const hy = block ? block.top + bh / 2 : ct + 96 + Rc;
        const e = easeInOut(home);
        cx += (hx - cx) * e;
        cy += (hy - cy) * e;
        R += (Rc - R) * e;
      }
      return { cx, cy, R, dock, home, floorY: home > 0.01 ? -Infinity : floorY, squash: squash * (1 - home) };
    };

    // For each section: how far its strands are out (0..1), and where they
    // rest, in page coordinates, so they scroll away with their cards. A
    // section lays its items along a spine (data-strand="spine"): its strands
    // run down the spine together and peel off one by one to a node beside
    // each item (data-strand="node"), so the bundle thins as it goes down.
    // A section without a spine lays them across its cards' top edges.
    let nodes = []; // the node dots to draw: page coordinates and section
    const sections = () => {
      const sy = window.scrollY;
      nodes = [];
      return SECTIONS.map((id, g) => {
        const sec = document.getElementById(id);
        if (!sec) return 0;
        const sr = sec.getBoundingClientRect();
        const rel = smooth01((h * 0.8 - sr.top) / (h * 0.35));
        const mine = fibres.filter((f) => f.sent && f.group === g);
        if (sr.bottom < -h || sr.top > h * 2) {
          if (mine.every((f) => f.rest)) return rel > 0 ? rel : 0;
        }
        const targets = [];
        for (const spine of sec.querySelectorAll('[data-strand="spine"]')) {
          const s = spine.getBoundingClientRect();
          if (s.height < 2) continue;
          const x = s.left + s.width / 2;
          for (const el of spine.parentElement.querySelectorAll('[data-strand="card"]')) {
            const c = el.getBoundingClientRect();
            if (c.width < 2 || c.height < 2) continue;
            const n = el.querySelector('[data-strand="node"]')?.getBoundingClientRect();
            const ny = n && n.height >= 0 && n.top > c.top - 1 ? n.top + n.height / 2 : c.top + 28;
            targets.push({ el, x, top: s.top + sy, y: ny + sy, end: c.left - 6 });
          }
        }
        if (!targets.length) {
          // No spine: the strands lie as threads across the top edges of the
          // section's first cards (exhibition frames, large bento cells), each
          // taking a stretch and overlapping its neighbours a little, so they
          // read as threads laid across the work, not as a ruler.
          let cards = [...sec.querySelectorAll('[data-strand="card"]')]
            .map((el) => ({ el, r: el.getBoundingClientRect() }))
            .filter((c) => c.r.width > 2 && c.r.height > 2)
            .sort((p, q) => p.r.top - q.r.top || p.r.left - q.r.left)
            .slice(0, 4);
          if (!cards.length) {
            const title = sec.querySelector('[data-strand="title"]');
            if (!title) return 0;
            const r = title.getBoundingClientRect();
            cards = [{ el: null, r: { left: r.left, right: r.right, top: r.bottom + 12, width: r.width } }];
          }
          const edges = cards.map((c) => {
            const inset = Math.min(20, c.r.width * 0.06);
            return { el: c.el, x0: c.r.left + inset, x1: c.r.right - inset, y: c.r.top + sy };
          });
          const span = edges.reduce((n, e) => n + (e.x1 - e.x0), 0);
          const slot = span / mine.length;
          mine.forEach((f, i) => {
            let d = (i + 0.5) * slot;
            for (const e of edges) {
              const len = e.x1 - e.x0;
              if (d <= len) {
                const half = Math.min(slot * 0.9, len / 2);
                const mid = e.x0 + d;
                f.goal = { ax: Math.max(e.x0, mid - half), ay: e.y, by: e.y, cx: Math.min(e.x1, mid + half), el: e.el };
                return;
              }
              d -= len;
            }
          });
          return rel;
        }
        targets.sort((p, q) => p.y - q.y);
        for (const tg of targets) nodes.push({ x: tg.x, y: tg.y, g });
        // Strand i goes to node i (wrapping when there are more strands than
        // nodes); each keeps its own lane on the spine, so the bundle braids.
        mine.forEach((f, i) => {
          const tg = targets[i % targets.length];
          const lane = (i - (mine.length - 1) / 2) * 1.3;
          f.goal = { ax: tg.x + lane, ay: tg.top, by: tg.y, cx: Math.max(tg.x + lane + 4, tg.end), el: tg.el };
        });
        return rel;
      });
    };

    const frame = (now, still = false) => {
      const dt = still ? 0 : last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      t += dt;
      const T = place();
      // The sphere follows its place on a spring, so a quick scroll throws
      // it a little past and it bounces back.
      // The load screen just went: glide from where the sphere is now.
      const bootingNow = document.documentElement.classList.contains('booting');
      if (exit.booting && !bootingNow && spring.ready) Object.assign(exit, { t0: t, x: spring.x, y: spring.y, r: spring.r });
      exit.booting = bootingNow;
      const gliding = exit.t0 >= 0 && t - exit.t0 < EXIT_DUR && !still;
      if (gliding) {
        const q = easeSite((t - exit.t0) / EXIT_DUR);
        Object.assign(spring, {
          x: exit.x + (T.cx - exit.x) * q,
          y: exit.y + (T.cy - exit.y) * q,
          r: exit.r + (T.R - exit.r) * q,
          vx: 0,
          vy: 0,
          vr: 0,
        });
      } else if (still || !spring.ready) {
        Object.assign(spring, { x: T.cx, y: T.cy, r: T.R, vx: 0, vy: 0, vr: 0, ready: true });
      } else {
        const c = 2 * Math.sqrt(SPRING_K) * SPRING_ZETA;
        for (const [k, tv] of [
          ['x', T.cx],
          ['y', T.cy],
          ['r', T.R],
        ]) {
          const vk = 'v' + k;
          spring[vk] += (SPRING_K * (tv - spring[k]) - c * spring[vk]) * dt;
          spring[k] += spring[vk] * dt;
        }
      }
      // The bar is solid: thrown past it, the sphere bounces off it.
      if (!gliding && spring.y < T.floorY) {
        spring.y = T.floorY;
        if (spring.vy < 0) spring.vy *= -0.35;
      }
      const S = { ...T, cx: spring.x, cy: spring.y, R: Math.max(4, spring.r) };
      sphereNow = S;
      if (import.meta.env.DEV) window.__sphere = S; // for checking motion in dev
      // Scrolling only starts and reverses each flight; the flight itself
      // plays out over time, so strands never hang mid-air when the reader
      // stops. A section sends its strands once its top is well up the
      // window (and draws them home once it is back down), only after the
      // sphere is in the bar, and none at the contact section.
      const gateOn = S.dock > 0.8 && S.home < 0.3;
      const relScroll = sections();
      const rel = relScroll.map((r, g) => {
        if (!groupOn[g] && r > 0.6 && gateOn) groupOn[g] = true;
        else if (groupOn[g] && (r < 0.2 || !gateOn)) groupOn[g] = false;
        const target = groupOn[g] ? 1 : 0;
        if (still) groupP[g] = target;
        else groupP[g] += Math.sign(target - groupP[g]) * Math.min(Math.abs(target - groupP[g]), dt / FLIGHT_S);
        return groupP[g];
      });
      const pageY = window.scrollY;
      // Each release gives the sphere a little spin, as if the strands
      // pulled it round on their way out.
      const nowSum = rel.reduce((n, r) => n + r, 0);
      const kick = dt > 0 ? Math.min(3, Math.abs(nowSum - relSum) / dt) : 0;
      relSum = nowSum;
      const spinRate = 1 - S.dock * 0.4 + kick * 1.5;
      st += dt * spinRate;
      const hovering = pointer.x > -1000;
      const onSphere = hovering && Math.hypot(pointer.x - S.cx, pointer.y - S.cy) < S.R * 1.4;
      tilt.x += ((onSphere ? -((pointer.y - S.cy) / S.R) * TILT : 0) - tilt.x) * 0.05;
      tilt.y += ((onSphere ? ((pointer.x - S.cx) / S.R) * TILT : 0) - tilt.y) * 0.05;
      const ay = st * 0.22 + tilt.y;
      const ax = 0.38 + 0.12 * Math.sin(st * 0.17) + tilt.x;
      const cy = Math.cos(ay);
      const sy = Math.sin(ay);
      const cx = Math.cos(ax);
      const sx = Math.sin(ax);
      const intro = !firstVisit || still ? 0 : 1 - easeInOut(clamp01((t - 0.2) / 2));
      for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t0 > RIPPLE_LIFE) ripples.splice(i, 1);
      // The eyelet: where sent strands leave the sphere. On its underside in
      // the bar, facing the content below; on its top at the contact
      // section, facing the sections the strands come back from.
      const hE = easeInOut(S.home);
      const ex = S.cx + S.R * (0.2 + (-0.15 - 0.2) * hE);
      const ey = S.cy + S.R * (0.98 + (-0.98 - 0.98) * hE);
      let hoverEl = null;
      if (hovering) {
        const hit = document.elementFromPoint(pointer.x, pointer.y);
        hoverEl = hit?.closest?.('[data-strand="card"]') ?? null;
      }

      for (const f of fibres) {
        if (f.sent && f.goal) {
          if (!f.rest) f.rest = { ...f.goal };
          // Glides to its new place if the cards move (a section's tilt as it
          // arrives, a fold opening, a layout change).
          const g = still ? 1 : 0.15;
          for (const key of ['ax', 'ay', 'by', 'cx']) f.rest[key] += (f.goal[key] - f.rest[key]) * g;
          f.card = f.goal.el;
        }
        const Lout = f.sent ? smooth01((rel[f.group] ?? 0) * 1.3 - f.order * 0.3) : 0;
        const Lin = smooth01(intro * 1.3 - f.introOrder * 0.3);
        if (Lout > 0.999 && !f.landed) {
          f.landed = true;
          f.settleT = still ? -1 : t;
        } else if (Lout < 0.95) f.landed = false;
        const hot = f.sent && hoverEl && f.card === hoverEl ? 1 : 0;
        for (let i = 0; i < M; i++) {
          const k = i / (M - 1);
          // On the sphere.
          const th = f.theta0 + f.flow * st + k * f.arc;
          const rad = f.rr * (1 + 0.035 * Math.sin(th * 3 + f.wob + st * 0.6));
          const c = Math.cos(th);
          const s = Math.sin(th);
          let X = (c * f.u[0] + s * f.v[0]) * rad;
          let Y = (c * f.u[1] + s * f.v[1]) * rad;
          let Z = (c * f.u[2] + s * f.v[2]) * rad;
          const x1 = X * cy + Z * sy;
          const z1 = -X * sy + Z * cy;
          X = x1;
          const y2 = Y * cx - z1 * sx;
          Z = Y * sx + z1 * cx;
          Y = y2;
          // A click's ripple: a soft ring travelling out across the sphere.
          let rip = 0;
          for (const r of ripples) {
            const age = t - r.t0;
            const d = Math.hypot(X - r.p[0], Y - r.p[1], Z - r.p[2]);
            const ang = 2 * Math.asin(Math.min(1, d / 2));
            const ring = Math.exp(-((ang - age * RIPPLE_SPEED) ** 2) / 0.03);
            const lift = RIPPLE_A * Math.exp(-age * 2) * ring;
            X *= 1 + lift;
            Y *= 1 + lift;
            Z *= 1 + lift;
            rip = Math.max(rip, ring * Math.exp(-age * 1.6));
          }
          const P = 3.2 / (3.2 - Z);
          // Squash on touching the bar: flatter, a little wider, its top
          // edge kept against the bar.
          let x = S.cx + X * S.R * P * (1 + S.squash * 0.6);
          let y = S.cy + S.R * S.squash + Y * S.R * P * (1 - S.squash);
          let lift = 1;
          let offs = 0;

          // Sent out: through the eyelet, then flying down to its card: on an
          // arc that swings out to one side, a ripple running along it, and
          // swinging toward the viewer in depth mid-flight. The free end
          // leads; the end nearest the sphere goes last. On landing it
          // wobbles briefly and settles.
          if (Lout > 0 && f.rest) {
            const wq = smooth01(Lout * 1.6 - (1 - k) * 0.6);
            if (wq > 0) {
              const since = f.settleT >= 0 ? t - f.settleT : 99;
              const wob = WOBBLE_PX * Math.exp(-since * 2.4) * Math.sin(since * 9 + k * 5) * Math.sin(Math.PI * k);
              // At rest it breathes a little across its own line.
              const [rx, ry, nx0, ny0] = restAt(f.rest, k);
              const drift = Math.sin(k * 13 + f.wob * 2 + t) * 1.2 + Math.sin(k * 9 + f.wob + t * 0.7) * 0.8 + wob;
              const tx = rx + nx0 * drift;
              // A thread laid across a card edge arches a little off it.
              const bow = f.rest.by - f.rest.ay < 1 ? 2 + Math.sin(Math.PI * k) * (6 + 4 * Math.sin(f.wob + t * 0.5)) : 0;
              const ty = ry - pageY + ny0 * drift - bow;
              if (wq < 0.5) {
                const q = easeInOut(wq * 2);
                x += (ex - x) * q;
                y += (ey - y) * q;
              } else {
                const q = easeInOut((wq - 0.5) * 2);
                const dx = tx - ex;
                const dy = ty - ey;
                const len = Math.hypot(dx, dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;
                const swing = f.side * (0.6 + 0.4 * Math.sin(f.wob)) * SWING * len;
                const fly = Math.sin(Math.PI * q);
                const rip = RIPPLE_PX * fly * Math.sin(k * TAU * 1.6 - t * 6 + f.wob);
                // Quadratic arc from the eyelet to the card, bowed sideways.
                const mx = ex + dx * 0.5 + nx * swing;
                const my = ey + dy * 0.5 + ny * swing;
                const v = 1 - q;
                x = v * v * ex + 2 * v * q * mx + q * q * tx + nx * rip;
                y = v * v * ey + 2 * v * q * my + q * q * ty + ny * rip;
                // Depth: the arc swings toward the viewer mid-flight, seen
                // from the middle of its own path.
                const z = LIFT_Z * fly;
                lift = 1 / (1 - z);
                const cxm = ex + dx * 0.5;
                const cym = ey + dy * 0.5;
                x = cxm + (x - cxm) * lift;
                y = cym + (y - cym) * lift;
              }
              offs = wq;
            }
          }
          // First visit: in from the window's edge, entering the sphere at
          // its side. The end nearest the sphere goes in first.
          if (Lin > 0) {
            const wq = smooth01(Lin * 1.6 - k * 0.6);
            if (wq > 0) {
              const sx0 = f.side < 0 ? -40 : w + 40;
              const enx = S.cx + f.side * S.R;
              const eny = S.cy;
              const px = bez(sx0, sx0 + (enx - sx0) * 0.4, enx - f.side * S.R * 0.4, enx, k);
              const py = bez(S.cy + f.inY * h * 0.4, S.cy + f.inY * h * 0.3, eny, eny, k);
              if (wq < 0.5) {
                const q = easeInOut(wq * 2);
                x += (enx - x) * q;
                y += (eny - y) * q;
              } else {
                const q = easeInOut((wq - 0.5) * 2);
                x = enx + (px - enx) * q;
                y = eny + (py - eny) * q;
              }
            }
          }

          // Hover: lean aside a little and brighten.
          let pxo = 0;
          let pyo = 0;
          let hh = 0;
          if (hovering) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < HOVER_R) {
              const kk = 1 - d / HOVER_R;
              hh = kk * kk;
              pxo = (dx / d) * kk * kk * HOVER_PUSH;
              pyo = (dy / d) * kk * kk * HOVER_PUSH;
            }
          }
          const e = still ? 1 : 0.1;
          f.ox[i] += (pxo - f.ox[i]) * e;
          f.oy[i] += (pyo - f.oy[i]) * e;
          f.heat[i] += (Math.max(hh * 0.8, rip * 0.7, hot * offs * 0.6) - f.heat[i]) * (still ? 1 : 0.14);
          f.xs[i] = x + f.ox[i];
          f.ys[i] = y + f.oy[i];
          f.zs[i] = offs > 0.02 ? 1 : (Z + 1) / 2;
          f.lift[i] = lift;
          f.out[i] = offs > 0.02 ? 1 : 0;
        }
      }

      draw(S);
      if (!still) raf = requestAnimationFrame(frame);
    };

    // The sphere's colours follow the ground under it: ink over bone.
    const groundAt = (x, y) => {
      for (const id of ['about']) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (y > r.top && y < r.bottom && x > r.left && x < r.right) return ON_BONE;
      }
      return C;
    };

    const rgb = (str) => str.split(',').map(Number);
    const mixRGB = (p, q, m) => p.map((v, i) => Math.round(v + (q[i] - v) * m)).join(', ');
    const GLOW = rgb(C.glow);
    const CORE = rgb(C.core);
    const FIBRE = rgb(C.fibre);
    const INK = rgb(ON_BONE.fibre);
    const INK_RED = rgb(ON_BONE.glow);

    // A soft dot of light, drawn once and stamped for every particle.
    const sprite = (inner, outer, ink) => {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, `rgba(${inner}, 1)`);
      grd.addColorStop(ink ? 0.45 : 0.22, `rgba(${outer}, ${ink ? 0.9 : 0.55})`);
      grd.addColorStop(1, `rgba(${outer}, 0)`);
      g.fillStyle = grd;
      g.fillRect(0, 0, 32, 32);
      return c;
    };
    const LIGHT = sprite(C.core, C.glow, false);
    const INKDOT = sprite(ON_BONE.fibre, ON_BONE.glow, true);

    let drawn = false;
    function draw(S) {
      // The load screen's placeholder sphere hides once this one is up.
      if (!drawn) {
        drawn = true;
        document.documentElement.classList.add('sphere-on');
      }
      const aboutEl = document.getElementById('about');
      const ar = aboutEl ? aboutEl.getBoundingClientRect() : null;
      const onBone = (y) => ar && y > ar.top && y < ar.bottom;
      // Coming home, the strands cross the solid About and Contact grounds,
      // which would hide them: they are drawn above the page then. Leaving
      // the bar, they are drawn above it until clear of it.
      const outAbove = S.home > 0.02;
      const bar = document.querySelector('header');
      const barLine = bar ? bar.getBoundingClientRect().bottom + 12 : 0;
      const ctxFor = (isOut, y) => (isOut && !outAbove && y > barLine ? bctx : fctx);
      bctx.clearRect(0, 0, w, h);
      fctx.clearRect(0, 0, w, h);
      const G = groundAt(S.cx, S.cy);
      const scale = Math.min(1, S.R / 120) * 0.6 + 0.4;
      if (look === 'particles') drawParticles(S, G, scale, onBone, ctxFor);
      else drawLines(S, G, scale, onBone, ctxFor);
      drawNodes();
      bctx.globalAlpha = fctx.globalAlpha = 1;
      bctx.globalCompositeOperation = fctx.globalCompositeOperation = 'source-over';
    }

    // A node beside each item on a spine, lit as its section's strands land.
    function drawNodes() {
      const pageY = window.scrollY;
      bctx.globalCompositeOperation = 'source-over';
      for (const n of nodes) {
        const a = smooth01((groupP[n.g] ?? 0) * 1.6 - 0.6);
        const y = n.y - pageY;
        if (a <= 0.01 || y < -20 || y > h + 20) continue;
        bctx.globalAlpha = a * 0.8;
        bctx.globalCompositeOperation = 'lighter';
        bctx.drawImage(LIGHT, n.x - 12, y - 12, 24, 24);
        bctx.globalCompositeOperation = 'source-over';
        bctx.globalAlpha = a;
        bctx.fillStyle = `rgb(${C.core})`;
        bctx.beginPath();
        bctx.arc(n.x, y, 3.2, 0, TAU);
        bctx.fill();
      }
      bctx.globalAlpha = 1;
    }

    // Colour look: silk lines, each strand somewhere between deep carmine and
    // pale rose, the near side lighter, with a carmine glow.
    function drawLines(S, G, scale, onBone, ctxFor) {
      const RUN = 8;
      for (const f of fibres) {
        for (let a = 0; a < M - 1; a += RUN) {
          const b = Math.min(M - 1, a + RUN);
          const mid = (a + b) >> 1;
          const isOut = f.out[mid] === 1;
          const ctx = ctxFor(isOut, f.ys[mid]);
          const ink = isOut ? onBone(f.ys[mid]) : G === ON_BONE;
          const k = mid / (M - 1);
          const taper = Math.pow(Math.sin(Math.PI * k), 0.6);
          const z = f.zs[mid];
          let heat = 0;
          for (let i = a; i <= b; i++) heat = Math.max(heat, f.heat[i]);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(f.xs[a], f.ys[a]);
          for (let i = a + 1; i <= b; i++) ctx.lineTo(f.xs[i], f.ys[i]);
          if (!ink) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(${C.glow}, ${(0.07 + heat * 0.2) * (0.4 + 0.6 * z) * (isOut ? 0.8 : 1)})`;
            ctx.lineWidth = (6 + heat * 4) * taper * scale * f.lift[mid];
            ctx.stroke();
            ctx.globalCompositeOperation = 'source-over';
          }
          const m = Math.min(1, 0.15 + 0.6 * f.mix * (0.4 + 0.6 * z) + heat * 0.4);
          const col = ink ? mixRGB(INK_RED, INK, 0.3 + 0.5 * f.mix) : mixRGB(GLOW, m > 0.7 ? CORE : FIBRE, m);
          const base = isOut ? 0.5 : (0.35 + 0.55 * z) * (0.5 + taper * 0.5);
          ctx.strokeStyle = `rgba(${col}, ${Math.min(1, (base + heat * 0.3) * (0.6 + 0.4 * f.alpha))})`;
          ctx.lineWidth = ((0.6 + 1.5 * taper) * scale + heat * 0.6) * f.lift[mid];
          ctx.stroke();
        }
      }
    }

    // Particles look: each strand is two plies braided round each other,
    // each a fine thread of light, with a stream of brighter particles
    // flowing along it and a slow pulse running through.
    const NX = new Float32Array(M);
    const NY = new Float32Array(M);
    const PX = [new Float32Array(M), new Float32Array(M)];
    const PY = [new Float32Array(M), new Float32Array(M)];
    const PO = [new Float32Array(M), new Float32Array(M)]; // 1 = ply in front
    function drawParticles(S, G, scale, onBone, ctxFor) {
      const small = Math.min(1, Math.max(0.4, S.R / 140));
      const rOn = Math.max(0.45, S.R * 0.018);
      fibres.forEach((f, n) => {
        for (let i = 0; i < M; i++) {
          const a = Math.max(0, i - 1);
          const b = Math.min(M - 1, i + 1);
          const dx = f.xs[b] - f.xs[a];
          const dy = f.ys[b] - f.ys[a];
          const l = Math.hypot(dx, dy) || 1;
          NX[i] = -dy / l;
          NY[i] = dx / l;
        }
        // One soft glow along the strand, under both plies.
        for (let a = 0; a < M - 1; a += 12) {
          const b = Math.min(M - 1, a + 12);
          const mid = (a + b) >> 1;
          const isOut = f.out[mid] === 1;
          if (isOut ? onBone(f.ys[mid]) : G === ON_BONE) continue;
          const ctx = ctxFor(isOut, f.ys[mid]);
          const taper = Math.pow(Math.sin((Math.PI * mid) / (M - 1)), 0.6);
          let heat = 0;
          for (let i = a; i <= b; i++) heat = Math.max(heat, f.heat[i]);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = `rgba(${C.glow}, ${(0.08 + heat * 0.2) * (isOut ? 0.8 : 0.3 + 0.7 * f.zs[mid]) * taper})`;
          ctx.lineWidth = (7 + heat * 4) * taper * scale * f.lift[mid];
          ctx.beginPath();
          ctx.moveTo(f.xs[a], f.ys[a]);
          for (let i = a + 1; i <= b; i++) ctx.lineTo(f.xs[i], f.ys[i]);
          ctx.stroke();
        }
        for (let ply = 0; ply < PLIES; ply++) {
          for (let i = 0; i < M; i++) {
            const k = i / (M - 1);
            const phi = k * TAU * BRAID_TURNS + ply * Math.PI + t * 0.8;
            const r = (f.out[i] ? 2.2 * f.lift[i] : rOn) * Math.pow(Math.sin(Math.PI * k), 0.4);
            PX[ply][i] = f.xs[i] + NX[i] * Math.cos(phi) * r;
            PY[ply][i] = f.ys[i] + NY[i] * Math.cos(phi) * r;
            PO[ply][i] = 0.5 + 0.5 * Math.sin(phi);
          }
          // The ply: a thread of light, with a soft glow.
          const RUN = 12;
          for (let a = 0; a < M - 1; a += RUN) {
            const b = Math.min(M - 1, a + RUN);
            const mid = (a + b) >> 1;
            const isOut = f.out[mid] === 1;
            const ink = isOut ? onBone(f.ys[mid]) : G === ON_BONE;
            const ctx = ctxFor(isOut, f.ys[mid]);
            const k = mid / (M - 1);
            const taper = Math.pow(Math.sin(Math.PI * k), 0.6);
            const z = f.zs[mid];
            let heat = 0;
            for (let i = a; i <= b; i++) heat = Math.max(heat, f.heat[i]);
            const depth = isOut ? 0.8 : 0.3 + 0.7 * z;
            const over = 0.7 + 0.3 * PO[ply][mid];
            ctx.globalAlpha = 1;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(PX[ply][a], PY[ply][a]);
            for (let i = a + 1; i <= b; i++) ctx.lineTo(PX[ply][i], PY[ply][i]);
            if (ink) {
              ctx.globalCompositeOperation = 'source-over';
              ctx.strokeStyle = `rgba(${mixRGB(INK_RED, INK, 0.4)}, ${(0.35 + 0.4 * depth) * taper * over})`;
              ctx.lineWidth = (0.5 + 0.9 * taper) * scale;
              ctx.stroke();
              continue;
            }
            ctx.globalCompositeOperation = 'lighter';
            const m = Math.min(1, 0.25 + 0.5 * f.mix * depth + heat * 0.4);
            ctx.strokeStyle = `rgba(${mixRGB(GLOW, CORE, m)}, ${Math.min(1, (0.22 + 0.5 * depth + heat * 0.3) * taper * over)})`;
            ctx.lineWidth = ((0.45 + 0.8 * taper) * scale + heat * 0.5) * f.lift[mid];
            ctx.stroke();
          }
          // The particles flowing along it.
          const per = Math.round(PER_PLY * (w < 768 ? 0.25 : 0.4) * small);
          const dir = n % 2 ? 1 : -1;
          for (let q = 0; q < per; q++) {
            const k = (f.seed[ply * PER_PLY + q] * 0.3 + q / per + t * 0.05 * dir + 2) % 1;
            const fx = k * (M - 1);
            const a = Math.floor(fx);
            const b = Math.min(M - 1, a + 1);
            const u = fx - a;
            const isOut = f.out[a] === 1;
            const x = PX[ply][a] + (PX[ply][b] - PX[ply][a]) * u;
            const y = PY[ply][a] + (PY[ply][b] - PY[ply][a]) * u;
            const z = isOut ? 0.85 : f.zs[a];
            const pulse = Math.max(0, Math.sin((k * 3 - t * 0.6 + f.wob + n * 0.37) * TAU)) ** 6;
            const bright =
              Math.min(1, 0.3 + pulse * 0.7 + f.heat[a] * 0.7) *
              Math.pow(Math.sin(Math.PI * k), 0.5) *
              (0.3 + 0.7 * z) *
              (0.6 + 0.4 * PO[ply][a]);
            if (bright < 0.1) continue;
            const ink = isOut ? onBone(y) : G === ON_BONE;
            const ctx = ctxFor(isOut, y);
            const size = (1.4 + 3.2 * bright) * (isOut ? 0.9 : scale) * f.lift[a];
            ctx.globalCompositeOperation = ink ? 'source-over' : 'lighter';
            ctx.globalAlpha = ink ? Math.min(1, bright * 1.2) : bright;
            ctx.drawImage(ink ? INKDOT : LIGHT, x - size, y - size, size * 2, size * 2);
          }
        }
      });
    }

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };
    const start = () => {
      if (raf || document.hidden || !w) return;
      if (reduced.matches) {
        frame(0, true);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    let pendingStill = 0;
    const onScroll = () => {
      if (!reduced.matches || pendingStill) return;
      pendingStill = requestAnimationFrame(() => {
        pendingStill = 0;
        frame(0, true);
      });
    };

    const resize = () => {
      const r = back.getBoundingClientRect();
      const nw = Math.round(r.width);
      const nh = Math.round(r.height);
      if (nw === w && Math.abs(nh - h) < 120) return;
      w = nw;
      h = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const [cv, cx] of [
        [back, bctx],
        [front, fctx],
      ]) {
        cv.width = w * dpr;
        cv.height = h * dpr;
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      stop();
      start();
    };

    const onPointer = (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const offPointer = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    // A click or tap on the sphere sends a ripple from where it lands.
    const onDown = (e) => {
      const S = sphereNow;
      const lx = (e.clientX - S.cx) / S.R;
      const ly = (e.clientY - S.cy) / S.R;
      const d2 = lx * lx + ly * ly;
      if (d2 > 1.1) return;
      ripples.push({ p: [lx, ly, Math.sqrt(Math.max(0, 1 - d2))], t0: t });
      if (reduced.matches) frame(0, true);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    // With reduced motion nothing animates, so the end of the load screen
    // needs a fresh still frame to put the sphere in the hero.
    const onReady = () => {
      if (reduced.matches) frame(0, true);
    };
    const onMotion = () => {
      stop();
      start();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(back);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', offPointer);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('site:ready', onReady);
    reduced.addEventListener('change', onMotion);
    resize();

    return () => {
      stop();
      cancelAnimationFrame(pendingStill);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', offPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('site:ready', onReady);
      reduced.removeEventListener('change', onMotion);
    };
  }, [palette, look]);

  return (
    <>
      {/* Strands reaching the cards: behind the page. */}
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 block h-[100lvh] w-full" />
      {/* The sphere: above the page and the top bar, where it docks as the logo. */}
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] block h-[100lvh] w-full" />
    </>
  );
}
