// Where the cosmic space gathers, shared by CosmicField and CosmicFluid.

const SECTIONS = ['projects', 'experience', 'education'];

// The liquid's places, in page coordinates, top to bottom: the hero's mass
// and a body beside each card. Read fresh each frame, so they follow layout.
export function readAnchors(w, h, sy) {
  const out = [];
  const phone = w < 768;
  const hero = document.getElementById('hero')?.getBoundingClientRect();
  if (hero) {
    const top = hero.top + sy;
    const mid = top + hero.height * (phone ? 0.72 : 0.5);
    const R = phone ? w * 0.42 : Math.min(w * 0.27, h * 0.4);
    const cx = phone ? w * 0.62 : w * 0.7;
    out.push(
      { x: cx, y: mid, r: R },
      { x: cx - R * 0.75, y: mid + R * 0.65, r: R * 0.42 },
      { x: cx + R * 0.7, y: mid - R * 0.55, r: R * 0.38 },
      { x: cx + R * 0.2, y: top + hero.height - R * 0.15, r: R * 0.36 },
      { x: cx - R * 0.1, y: top + hero.height + R * 0.35, r: R * 0.2 },
    );
  }
  let side = 0;
  for (const id of SECTIONS) {
    const sec = document.getElementById(id);
    if (!sec) continue;
    for (const el of sec.querySelectorAll('[data-strand="card"]')) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const R = Math.max(70, Math.min(r.height * 0.6, w * (phone ? 0.38 : 0.26)));
      const right = side++ % 2 === 0;
      const x = right ? Math.min(w - R * 0.35, r.right - R * 0.25) : Math.max(R * 0.35, r.left + R * 0.25);
      const y = r.top + sy + r.height / 2;
      out.push({ x, y, r: R }, { x: right ? x - R * 0.9 : x + R * 0.9, y: y + r.height * 0.5 + R * 0.25, r: R * 0.35 });
    }
  }
  const contact = document.getElementById('contact')?.getBoundingClientRect();
  if (contact) out.push({ x: w * 0.55, y: contact.top + sy - h * 0.05, r: Math.min(w * 0.22, 260) });
  return out.sort((a, b) => a.y - b.y);
}

// The hero's main cloud in window coordinates, for the load screens to land on.
export function heroMass(w, h) {
  const hero = document.getElementById('hero')?.getBoundingClientRect();
  const phone = w < 768;
  if (!hero) return { x: w * 0.7, y: h * 0.5, r: Math.min(w, h) * 0.3 };
  return {
    x: phone ? w * 0.62 : w * 0.7,
    y: hero.top + hero.height * (phone ? 0.72 : 0.5),
    r: phone ? w * 0.42 : Math.min(w * 0.27, h * 0.4),
  };
}
