import { lazy, Suspense, useState } from 'react';
import useActiveSection from './hooks/useActiveSection';
import useSectionDepth from './hooks/useSectionDepth';
import { SECTION_IDS } from './data/navLinks';
import Nav from './components/Nav';
import Hero from './components/Hero';
import ProjectBrowser from './components/ProjectBrowser';
import Experience from './components/Experience';
import Education from './components/Education';
import About from './components/About';
import Contact from './components/Contact';
import MobileTabBar from './components/ui/MobileTabBar';
import CvRequestDialog from './components/CvRequestDialog';
import CosmicField from './components/ui/CosmicField';

// Only fetched when ?orb= asks for one of them.
const StrandField = lazy(() => import('./components/ui/StrandField'));
const SymbioteField = lazy(() => import('./components/ui/SymbioteField'));
const CosmicFluid = lazy(() => import('./components/ui/CosmicFluid'));

// The fibres' colours: 'carmine' (the site's) or 'biolume' (cyan).
const STRAND_PALETTE = 'carmine';
// How the strands are drawn: 'particles' (braided light) or 'colour' (silk lines).
const STRAND_LOOK = 'particles';
// What travels with the reader: 'cosmic' (CosmicField), the earlier 'strands'
// (StrandField), 'contour' (SymbioteField) or 'fluid' (CosmicFluid).
// ?orb=strands in the address bar overrides it. index.html repeats this
// default for the first paint, so change both together.
const ORB = 'cosmic';
const orbFromUrl = () => {
  const v = new URLSearchParams(window.location.search).get('orb');
  return ['strands', 'contour', 'cosmic', 'fluid'].includes(v) ? v : ORB;
};

export default function App() {
  // One observer over every section, read by both navigations.
  const active = useActiveSection(SECTION_IDS);
  // Sections turn in depth as they scroll in and out.
  useSectionDepth();
  const [orb, setOrb] = useState(orbFromUrl);

  return (
    <>
      {/* Fixed behind the page; `main` sits above it on z-[1]. */}
      <Suspense fallback={null}>
        {orb === 'strands' ? (
          <StrandField palette={STRAND_PALETTE} look={STRAND_LOOK} />
        ) : orb === 'cosmic' ? (
          <CosmicField />
        ) : orb === 'fluid' ? (
          <CosmicFluid />
        ) : (
          <SymbioteField material="contour" />
        )}
      </Suspense>
      <Nav active={active} />
      {/* Clears the bottom bar plus the home indicator on a notched phone; the
          bar isn't rendered at md and up, so neither is the space. */}
      <main className="relative z-[1] pb-[calc(58px+env(safe-area-inset-bottom,0px))] md:pb-0">
        <Hero />
        <ProjectBrowser />
        <Experience />
        <Education />
        <About />
        <Contact />
      </main>
      <MobileTabBar active={active} />
      <CvRequestDialog />
      {import.meta.env.VITE_ORB_DEMO && <OrbSwitch orb={orb} setOrb={setOrb} />}
    </>
  );
}

// Demo builds only (VITE_ORB_DEMO=1): a switch to compare the orbs on the
// live page, and a way to see the load screen again.
function OrbSwitch({ orb, setOrb }) {
  const pick = (v) => {
    setOrb(v);
    const u = new URL(window.location.href);
    u.searchParams.set('orb', v);
    window.history.replaceState(null, '', u);
  };
  const intro = new URLSearchParams(window.location.search).get('intro') ?? 'name';
  const replay = (v) => {
    try {
      sessionStorage.clear();
    } catch {
      /* storage blocked */
    }
    const u = new URL(window.location.href);
    u.searchParams.set('orb', orb);
    u.searchParams.set('intro', v);
    window.location.replace(u);
  };
  return (
    <div className="fixed bottom-[calc(70px+env(safe-area-inset-bottom,0px))] left-4 z-[70] flex flex-wrap items-center gap-1 border border-bone/20 bg-ink/90 p-1.5 font-mono text-[11px] uppercase tracking-[0.12em] md:bottom-4">
      {['strands', 'contour', 'cosmic', 'fluid'].map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={orb === v}
          onClick={() => pick(v)}
          className={`min-h-10 px-3 ${orb === v ? 'bg-carmine text-bone' : 'text-text-muted hover:text-bone'}`}
        >
          {v}
        </button>
      ))}
      <span className="ml-1 border-l border-bone/20 pl-2 text-text-muted">load</span>
      {['ignite', 'pour', 'zoom', 'name'].map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={intro === v}
          onClick={() => replay(v)}
          className={`min-h-10 px-2.5 ${intro === v ? 'bg-bone/15 text-bone' : 'text-text-muted hover:text-bone'}`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
