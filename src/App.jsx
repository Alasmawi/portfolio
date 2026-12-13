import useActiveSection from './hooks/useActiveSection';
import useSectionDepth from './hooks/useSectionDepth';
import { SECTION_IDS } from './data/navLinks';
import Nav from './components/Nav';
import Hero from './components/Hero';
import FocusPillars from './components/FocusPillars';
import ProjectBrowser from './components/ProjectBrowser';
import Experience from './components/Experience';
import Education from './components/Education';
import About from './components/About';
import Contact from './components/Contact';
import MobileTabBar from './components/ui/MobileTabBar';
import CvRequestDialog from './components/CvRequestDialog';
import StrandField from './components/ui/StrandField';

// The fibres' colours: 'carmine' (the site's) or 'biolume' (cyan).
const STRAND_PALETTE = 'carmine';
// How the strands are drawn: 'particles' (braided light) or 'colour' (silk lines).
const STRAND_LOOK = 'particles';

export default function App() {
  // One observer over every section, read by both navigations.
  const active = useActiveSection(SECTION_IDS);
  // Sections turn in depth as they scroll in and out.
  useSectionDepth();

  return (
    <>
      {/* Fixed behind the page; `main` sits above it on z-[1]. */}
      <StrandField palette={STRAND_PALETTE} look={STRAND_LOOK} />
      <Nav active={active} />
      {/* Clears the bottom bar plus the home indicator on a notched phone; the
          bar isn't rendered at md and up, so neither is the space. */}
      <main className="relative z-[1] pb-[calc(58px+env(safe-area-inset-bottom,0px))] md:pb-0">
        <Hero />
        <FocusPillars />
        <ProjectBrowser />
        <Experience />
        <Education />
        <About />
        <Contact />
      </main>
      <MobileTabBar active={active} />
      <CvRequestDialog />
    </>
  );
}
