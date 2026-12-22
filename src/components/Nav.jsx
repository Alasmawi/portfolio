import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { LINKS } from '../data/navLinks';
import { CV_HASH, openCvRequest } from '../lib/cvRequest';
import { scrollToSection } from '../lib/scrollToSection';
import { FRAME, SECTION_PAD } from './ui/SectionHeader';

// A bar across the top. On phones it is slim and holds only the logo spot and
// the CV button, so the sphere has somewhere to dock; the section links stay
// in the dock at the bottom, where a thumb is.
//
// Over the cover it has no ground of its own, so the carmine block runs to the
// top edge of the window behind it. Once the page has scrolled it takes the ink
// ground, because from then on it is sitting over body copy.
// Where the sphere (StrandField) docks once the page has scrolled:
//   'beside'   a logo spot just left of the name
//   'replace'  the logo spot alone; the name stays for screen readers only
const SPHERE_IN_BAR = 'beside';

export default function Nav({ active }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id) => scrollToSection(id);
  const link = (id) => ({
    href: `#${id}`,
    onClick: (e) => {
      e.preventDefault();
      go(id);
    },
  });

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${SECTION_PAD} ${
        scrolled ? 'border-b border-bone/15 bg-ink' : 'border-b border-transparent'
      }`}
    >
      <nav aria-label="Primary" className={`${FRAME} label flex h-12 items-center md:h-[60px] gap-6 text-bone`}>
        <a {...link('hero')} className="flex min-h-11 items-center gap-3">
          {/* The sphere settles here as the page scrolls; it is drawn by
              StrandField, this only holds its place. */}
          <span data-strand="logo" aria-hidden="true" className="h-8 w-8 shrink-0 md:h-10 md:w-10" />
          <span className={SPHERE_IN_BAR === 'replace' ? 'sr-only' : undefined}>alasmawi.dev</span>
        </a>

        <ul className="ml-auto hidden items-center gap-1 md:flex lg:gap-3">
          {LINKS.map(({ id, label }) => {
            const on = active === id;
            return (
              <li key={id}>
                <a
                  {...link(id)}
                  aria-current={on ? 'true' : undefined}
                  /* The current section is underlined: the one mark on the bar
                     that changes as the reader scrolls. */
                  className={`flex min-h-11 items-center px-2 underline-offset-[7px] transition-opacity hover:opacity-100 ${
                    on ? 'underline decoration-2 opacity-100' : 'opacity-75'
                  }`}
                >
                  {label}
                </a>
              </li>
            );
          })}
          <li>
            <a {...link('contact')} aria-current={active === 'contact' ? 'true' : undefined} className={`flex min-h-11 items-center px-2 underline-offset-[7px] hover:opacity-100 ${active === 'contact' ? 'underline decoration-2' : 'opacity-75'}`}>
              Contact
            </a>
          </li>
        </ul>

        <a href={CV_HASH} onClick={openCvRequest} aria-label="Request my CV" className="ml-auto flex min-h-9 items-center gap-1.5 border-[1.5px] md:ml-0 border-bone/70 px-3 hover:border-bone">
          <FileText size={13} aria-hidden="true" />
          CV
        </a>
      </nav>
    </header>
  );
}
