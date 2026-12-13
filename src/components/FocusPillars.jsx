import { ArrowUpRight } from 'lucide-react';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import Bento from '../showcase/Bento';
import { AREA_ICONS } from '../showcase/registry';
import { FOCUS_PILLARS } from '../data/focusPillars';
import { openProject } from '../lib/openProject';
import { scrollToSection } from '../lib/scrollToSection';

// What the work is, each area with its evidence attached. The evidence is
// named and clickable — a project opens its dialog, a role jumps to Experience
// — rather than counted: a count made Cloud, whose proof is two internships
// rather than a pile of repos, look like the weakest area on the page.
function Proof({ item }) {
  const onClick = (e) => {
    e.preventDefault();
    if (item.project) openProject(item.project);
    else scrollToSection(item.href.slice(1));
  };
  return (
    <a
      href={item.href ?? '#projects'}
      onClick={onClick}
      className="group inline-flex min-h-8 items-center gap-1 text-[13.5px] text-text-primary/85 underline decoration-bone/30 underline-offset-4 transition-colors hover:text-accent-bright hover:decoration-accent-bright"
    >
      {item.label}
      <ArrowUpRight size={12} className="text-text-dim transition-colors group-hover:text-accent-bright" aria-hidden="true" />
    </a>
  );
}

// Four areas laid out as equal bento cells on a hairline grid, each pairing
// its icon and index with the summary and clickable proof links.
export default function FocusPillars() {
  const cells = FOCUS_PILLARS.map((pillar, i) => {
    const Icon = AREA_ICONS[pillar.id] ?? AREA_ICONS.systems;
    return {
      key: pillar.id,
      size: 'l',
      children: (
        <>
          <div className="flex items-center justify-between gap-3">
            {Icon && <Icon size={20} className="text-accent-body" aria-hidden="true" />}
            <span className="font-mono text-[11px] text-text-dim">
              {String(i + 1).padStart(2, '0')}
            </span>
          </div>
          <h3 className="display-sm mt-6 text-[28px] lg:text-[34px]">{pillar.label}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-text-primary/72">{pillar.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-0.5">
            {pillar.proof.map((item) => (
              <Proof key={item.label} item={item} />
            ))}
          </div>
        </>
      ),
    };
  });

  return (
    <section id="focus" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader title="What I do" />
        <Bento cells={cells} className="mt-8 sm:mt-10" />
      </div>
    </section>
  );
}
