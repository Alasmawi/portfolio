import { useLayoutEffect, useRef, useState } from 'react';
import { foldDelay } from '../../lib/foldDelay';

// Text inside a Fold. When the fold opens, each line rises out of a clip, one
// after the next down the panel. The lines are found by measuring the text as
// the browser wrapped it, so it works at any width, and once they have landed
// this goes back to plain text that can wrap again.
//
// Outside a Fold, or with reduced motion, it is just the text.

function measure(node) {
  const text = node.data;
  const range = document.createRange();
  const lines = [];
  let start = 0;
  let top = null;
  for (let i = 0; i < text.length; i += 1) {
    if (/\s/.test(text[i])) continue;
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const r = range.getBoundingClientRect();
    if (top !== null && r.top > top + r.height / 2) {
      lines.push({ text: text.slice(start, i), top });
      start = i;
      top = r.top;
    } else if (top === null) top = r.top;
  }
  if (top !== null) lines.push({ text: text.slice(start), top });
  return lines;
}

export default function Lines({ children }) {
  const ref = useRef(null);
  const [lines, setLines] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const panel = el.closest('[data-fold]');
    const node = el.firstChild;
    if (!panel || node?.nodeType !== Node.TEXT_NODE) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const from = panel.getBoundingClientRect().top;
    const found = measure(node).map((l) => ({ text: l.text, delay: foldDelay(l.top - from) }));
    if (!found.length) return undefined;
    setLines(found);
    // By the clock, not animationend, so a stopped animation can't strand it.
    const done = setTimeout(() => setLines(null), found.at(-1).delay + 650);
    return () => clearTimeout(done);
  }, [children]);

  return (
    <span ref={ref}>
      {lines
        ? lines.map((l, i) => (
            <span key={i} className="fold-line">
              <span style={{ animationDelay: `${l.delay}ms` }}>{l.text}</span>
            </span>
          ))
        : children}
    </span>
  );
}
