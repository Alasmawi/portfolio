import { useEffect, useState } from 'react';

// The first-load screen. index.html paints it before any script runs (an ink
// ground and a placeholder sphere) and marks <html> as `booting`. StrandField
// draws the real sphere in the middle of the window while that mark is on;
// when the page is ready the mark comes off, the screen fades, and the sphere
// springs from the middle to its place beside the name.
//
// Ready means fonts loaded, the window's load event, and a floor: long enough
// on a first visit for the strands to finish winding in, short afterwards.
// A ceiling stops a slow asset from holding the page hostage.

const MIN_FIRST = 2300;
const MIN_AGAIN = 500;
const MIN_REDUCED = 250;
const MAX_WAIT = 6000;

const html = () => document.documentElement;

export const isBooting = () => typeof document !== 'undefined' && html().classList.contains('booting');

export function finishBootWhenReady({ firstVisit }) {
  if (!isBooting()) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const floor = reduced ? MIN_REDUCED : firstVisit ? MIN_FIRST : MIN_AGAIN;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }));
  const fonts = document.fonts?.ready ?? Promise.resolve();

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    html().classList.remove('booting');
    window.dispatchEvent(new Event('site:ready'));
    const screen = document.getElementById('boot');
    if (!screen) return;
    screen.classList.add('boot-out');
    // Removed once faded; the timeout covers a transition that never ends.
    const remove = () => screen.remove();
    screen.addEventListener('transitionend', remove, { once: true });
    setTimeout(remove, 900);
  };

  Promise.all([fonts, loaded, wait(floor)]).then(finish, finish);
  setTimeout(finish, MAX_WAIT);
}

// True once the load screen is gone, so entrances play when they can be seen.
export function useBooted() {
  const [booted, setBooted] = useState(() => !isBooting());
  useEffect(() => {
    if (booted) return undefined;
    const on = () => setBooted(true);
    window.addEventListener('site:ready', on);
    if (!isBooting()) on();
    return () => window.removeEventListener('site:ready', on);
  }, [booted]);
  return booted;
}
