// Renders every project's cover from covers/covers.json: real captures of the
// working app (never a video's first frame), cropped and set on the ink
// ground at one size, so the exhibition frames and the repo grid all show the
// work at its best and line up.
//
//   node scripts/make-covers.mjs            all covers
//   node scripts/make-covers.mjs guidely    just the ones named
//   CHROME=/path/to/chrome node scripts/make-covers.mjs   when Playwright's own
//                                           browser isn't installed
//
// Writes src/assets/covers/<id>.webp at 1600×1000 (16:10, the frame's shape,
// 2x the widest frame). A project picks its cover up through `cover` in
// src/data/projects.js.
//
// Layouts:
//   shot  one capture, full bleed. `crop` is the region to keep, in the
//         capture's own pixels ({ x, y, w }; the height follows from 16:10).
//         Without it the top of the capture is kept, at full width.
//   svg   a drawing (an architecture diagram, the ladder) centred on ink.
//         `viewBox` crops it, e.g. to drop a README section header.
//   grid  several photos in a row on ink, each cropped to the same height,
//         for hardware that no single photo shows.
//   title a designed cover for a project with no capture worth showing:
//         `name`, `line`, `label`, `language` and `tags`, set in the site's own
//         type on a ruled ink ground. Better than a weak screenshot.
//
// Chromium does the compositing because it already draws SVG and WebP the way
// the site does; cwebp encodes, since Playwright's own ffmpeg has no WebP
// encoder (see make-posters.mjs).
import { chromium } from 'playwright';
import { execFile } from 'node:child_process';
import { readFile, writeFile, stat, mkdir, rm, mkdtemp } from 'node:fs/promises';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const run = promisify(execFile);
const W = 1600;
const H = 1000;
const INK = '#0E0F12';
const QUALITY = 80;
const SRC = path.resolve('covers/src');
const OUT = path.resolve('src/assets/covers');

const manifest = JSON.parse(await readFile('covers/covers.json', 'utf8'));
const only = process.argv.slice(2);
const entries = only.length ? manifest.filter((e) => only.includes(e.id)) : manifest;
const unknown = only.filter((id) => !manifest.some((e) => e.id === id));
if (unknown.length) throw new Error(`not in covers/covers.json: ${unknown.join(', ')}`);

const url = (file) => pathToFileURL(path.join(SRC, file)).href;

function html(entry) {
  const page = (body) =>
    `<!doctype html><html><body style="margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${entry.bg ?? INK}">${body}</body></html>`;

  if (entry.layout === 'shot') {
    const crop = JSON.stringify(entry.crop ?? null);
    // Positioned once the capture has loaded and its own size is known.
    return page(`<img id="i" src="${url(entry.src)}" style="position:absolute;display:block">
<script>
  const i = document.getElementById('i');
  i.decode().then(() => {
    const c = ${crop} ?? { x: 0, y: 0, w: i.naturalWidth };
    const s = ${W} / c.w;
    i.style.width = i.naturalWidth * s + 'px';
    i.style.left = -c.x * s + 'px';
    i.style.top = -c.y * s + 'px';
    if ((i.naturalHeight - c.y) * s < ${H}) throw new Error('crop runs past the bottom of the capture');
    document.body.dataset.ready = '1';
  }).catch((e) => { document.body.dataset.error = String(e.message ?? e); });
</script>`);
  }

  if (entry.layout === 'svg') {
    const pad = entry.pad ?? 60;
    // Inlined, not an <img>: an SVG loaded as an image doesn't see the page's
    // reduced-motion setting, and these drawings animate in from nothing.
    return page(`<div id="d" style="position:absolute;inset:${pad}px;display:flex;align-items:center;justify-content:center">${entry.svg}</div>
<script>
  const s = document.querySelector('#d > svg');
  s.removeAttribute('width');
  s.removeAttribute('height');
  ${entry.viewBox ? `s.setAttribute('viewBox', '${entry.viewBox}');` : ''}
  s.style.cssText = 'width:100%;height:100%;display:block';
  document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
</script>`);
  }

  if (entry.layout === 'grid') {
    const pad = entry.pad ?? 56;
    const gap = entry.gap ?? 16;
    const cells = entry.src
      .map((f) => `<div style="flex:1;min-width:0;overflow:hidden"><img src="${url(f)}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`)
      .join('');
    return page(`<div style="position:absolute;inset:${pad}px;display:flex;gap:${gap}px">${cells}</div>
<script>
  Promise.all([...document.images].map((i) => i.decode()))
    .then(() => { document.body.dataset.ready = '1'; })
    .catch((e) => { document.body.dataset.error = String(e.message ?? e); });
</script>`);
  }

  if (entry.layout === 'title') return page(titleCover(entry));

  throw new Error(`${entry.id}: unknown layout "${entry.layout}"`);
}

// The site's language colours (src/data/projects.js), for the one mark of
// colour a title cover carries.
const LANGUAGE = { Go: '#2FC2E8', Rust: '#DE7B4A', JavaScript: '#E8C547', TypeScript: '#5B9BE6', Python: '#7BA05B', Shell: '#89A85B' };
const font = (f) => pathToFileURL(path.resolve('node_modules', f)).href;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Name set huge in condensed Archivo, a label and a line above and below it,
// and a ruler along the foot with the stack in mono: the instrument-panel look
// of the rest of the site, with nothing on it the project doesn't have.
function titleCover(e) {
  const dot = LANGUAGE[e.language] ?? '#8D8F98';
  const ticks = Array.from({ length: 61 }, (_, i) =>
    `<span style="position:absolute;left:${(i / 60) * 100}%;bottom:0;width:1px;height:${i % 10 === 0 ? 22 : i % 5 === 0 ? 14 : 8}px;background:rgba(239,233,221,${i % 10 === 0 ? 0.5 : 0.22})"></span>`
  ).join('');
  const size = e.name.length > 13 ? 190 : e.name.length > 9 ? 230 : 280;
  return `<style>
  @font-face { font-family: A; src: url(${font('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')}); font-weight: 100 900; font-stretch: 62% 125%; }
  @font-face { font-family: M; src: url(${font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')}); }

</style>
<svg style="position:absolute;inset:0" width="100%" height="100%"><defs><pattern id="g" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="rgba(239,233,221,.045)"/></pattern></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>
<div style="position:absolute;left:96px;right:96px;top:88px;display:flex;justify-content:space-between;align-items:center">
  <span style="font:500 22px A;font-stretch:118%;letter-spacing:.14em;text-transform:uppercase;color:#EA5F70">${esc(e.label)}</span>
  <span style="font:400 24px M;color:#A3A4AB;display:flex;align-items:center;gap:14px"><span style="width:14px;height:14px;background:${dot}"></span>${esc(e.language)}</span>
</div>
<div style="position:absolute;left:96px;right:96px;top:118px;bottom:250px;display:flex;flex-direction:column;justify-content:flex-end">
  <div style="font:900 ${size}px/0.86 A;font-stretch:62%;letter-spacing:-.01em;text-transform:uppercase;color:#EFE9DD">${esc(e.name)}</div>
  <div style="margin-top:34px;font:400 40px/1.3 A;color:#A3A4AB">${esc(e.line)}</div>
</div>
<div style="position:absolute;left:96px;right:96px;bottom:150px;height:22px;border-bottom:1px solid rgba(239,233,221,.3)">${ticks}</div>
<div style="position:absolute;left:96px;right:96px;bottom:92px;font:400 24px M;color:#8D8F98">${e.tags.map(esc).join(' · ')}</div>
<div style="position:absolute;left:0;top:0;bottom:0;width:8px;background:#B0122B"></div>
<script>document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });</script>`;
}

await mkdir(OUT, { recursive: true });
const tmp = await mkdtemp(path.join(tmpdir(), 'covers-'));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const failed = [];

try {
  // Reduced motion: an animated drawing then shows its finished frame, the way
  // the design system has every animation rest.
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  for (const entry of entries) {
    try {
      if (entry.layout === 'svg') entry.svg = await readFile(path.join(SRC, entry.src), 'utf8');
      const file = path.join(tmp, `${entry.id}.html`);
      await writeFile(file, html(entry));
      await page.goto(pathToFileURL(file).href);
      await page.waitForFunction(() => document.body.dataset.ready || document.body.dataset.error, null, { timeout: 15000 });
      const error = await page.evaluate(() => document.body.dataset.error);
      if (error) throw new Error(error);
      const png = path.join(tmp, `${entry.id}.png`);
      await page.screenshot({ path: png });
      const out = path.join(OUT, `${entry.id}.webp`);
      await run('cwebp', ['-quiet', '-q', String(QUALITY), '-m', '6', png, '-o', out]);
      const { size } = await stat(out);
      console.log(`${entry.id.padEnd(20)} ${(size / 1024).toFixed(0).padStart(5)} KB`);
    } catch (e) {
      failed.push(entry.id);
      console.error(`${entry.id}: ${e.message}`);
    }
  }
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}

if (failed.length) {
  console.error(`\n${failed.length} cover(s) failed: ${failed.join(', ')}`);
  process.exit(1);
}
