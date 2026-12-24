import { useEffect } from 'react';

// Sections move in depth as the page scrolls. Arriving, a section's content
// stands tilted back and lower, and swings up flat as it rises into view;
// leaving off the top, it tips away and falls back slightly. Only the content
// moves; the section grounds (bone, carmine) stay flat, so the page reads as
// panels turning in front of a fixed backdrop.
//
// A section marked `data-flat` slides and fades but never tilts: the tilt
// squashes what is in it by up to an eighth, which shows on a logo.
//
// Applied directly to the elements in one rAF per scroll, not through React
// state, so scrolling never re-renders. Off for reduced motion. StrandField
// measures cards with getBoundingClientRect, which includes these transforms,
// so the threads resting on a section's cards ride its tilt in and out.
const PERSPECTIVE = 1400;

export default function useSectionDepth() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let els = [];

    const collect = () => {
      els = [...document.querySelectorAll('main > section')]
        .map((s) => s.lastElementChild)
        .filter(Boolean);
      for (const el of els) el.style.willChange = 'transform';
    };

    const clear = () => {
      for (const el of els) {
        el.style.transform = '';
        el.style.opacity = '';
        el.style.transformOrigin = '';
      }
    };

    const apply = () => {
      raf = 0;
      if (reduced.matches) {
        clear();
        return;
      }
      const vh = window.innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        const tilt = 'flat' in el.parentElement.dataset ? 0 : 1;
        // The rect includes the current transform; close enough for easing,
        // and it settles at rest where the transform is none.
        const enter = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.55)));
        const leave = Math.min(1, Math.max(0, (vh * 0.3 - r.bottom) / (vh * 0.3)));
        const e = 1 - Math.pow(1 - enter, 3);
        if (leave > 0) {
          el.style.transformOrigin = '50% 100%';
          el.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${(-7 * leave * tilt).toFixed(2)}deg) scale(${(1 - 0.05 * leave).toFixed(4)})`;
          el.style.opacity = (1 - 0.55 * leave).toFixed(3);
        } else if (e < 1) {
          el.style.transformOrigin = '50% 0%';
          el.style.transform = `perspective(${PERSPECTIVE}px) translateY(${((1 - e) * 46).toFixed(1)}px) rotateX(${((1 - e) * 11 * tilt).toFixed(2)}deg)`;
          el.style.opacity = (0.3 + 0.7 * e).toFixed(3);
        } else {
          el.style.transform = '';
          el.style.opacity = '';
        }
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMotion = () => {
      clear();
      onScroll();
    };

    collect();
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    reduced.addEventListener('change', onMotion);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      reduced.removeEventListener('change', onMotion);
      clear();
    };
  }, []);
}
