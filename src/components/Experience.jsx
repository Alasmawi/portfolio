import { ArrowUpRight } from 'lucide-react';
import Reveal from './ui/Reveal';
import Fold from './ui/Fold';
import TechTag from './ui/TechTag';
import Spine, { SpineNode } from './ui/Spine';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import { EXPERIENCE } from '../data/experience';
import { PROJECTS } from '../data/projects';
import { openProject } from '../lib/openProject';

const YEAR = 2026;

const fmt = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatRange = (job) => `${fmt(job.start)} - ${job.end ? fmt(job.end) : 'Present'}`;

const projectName = (id) => PROJECTS.find((p) => p.id === id)?.name;

// A role, folded. The card shows who, when and the one thing that was built;
// the rest of the bullets and the stack are a tap away. Six bullets per role
// open by default made this section the second-longest on the page, and the
// first bullet is the one a skimming reader needs.
function JobCard({ job }) {
  const [lead, ...rest] = job.points;
  // Bullets line up under the role when the mark beside it is the small dot;
  // a logo tile is wide enough that the copy reads better from the card edge.
  const indent = job.logo ? '' : 'sm:pl-[22px] lg:pl-0';

  return (
    <article
      data-strand="card"
      className="glass-pane flex h-full flex-col p-5 sm:p-8 lg:grid lg:h-auto lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:gap-x-12"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="font-mono text-[11.5px] text-text-muted">{formatRange(job)}</p>
          {job.end ? (
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-text-dim">completed</p>
          ) : (
            <p
              className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider"
              style={{ color: job.colorText }}
            >
              <span className="h-[6px] w-[6px] animate-pulse-slow rounded-full" style={{ backgroundColor: job.color }} />
              current
            </p>
          )}
        </div>

        <div className={`mt-4 flex gap-3 ${job.logo ? 'items-center' : 'items-start'}`}>
          {job.logo ? (
            // On a light tile: organisation marks are drawn for a white page, and
            // most of them vanish or turn muddy straight on the dark ground. The
            // name is in the text beside it, so the image itself stays silent.
            <img
              src={job.logo}
              alt=""
              width={48}
              height={48}
              loading="lazy"
              className="h-12 w-12 shrink-0 rounded-xl bg-white/95 object-contain p-1.5"
            />
          ) : (
            <span
              className="mt-[10px] h-3 w-3 shrink-0"
              style={{ backgroundColor: job.color }}
              aria-hidden="true"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center">
              <SpineNode />
              <h3 className="display-sm text-[30px] sm:text-[36px]">{job.role}</h3>
            </div>
            <p className="mt-2 text-[16px] font-medium text-text-primary">{job.org}</p>
            <p className="mt-0.5 font-mono text-[11.5px]" style={{ color: job.colorText }}>
              {job.context}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex min-w-0 flex-1 flex-col lg:mt-0 lg:block">
        <p className={`text-[14.5px] leading-relaxed text-text-primary/82 ${indent}`}>{lead}</p>

        <Fold more={`Show ${rest.length} more`} className={indent}>
          <ul className="space-y-2.5 pt-4">
            {rest.map((point) => (
              <li key={point} className="flex gap-2.5 text-[14.5px] leading-relaxed text-text-primary/82">
                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-accent-body" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5 pt-5">
            {job.tags.map((tag) => (
              <TechTag key={tag} name={tag} />
            ))}
          </div>
        </Fold>

        {/* The project link sits at the foot of the card on smaller screens. */}
        {job.projectId && (
          <div className={`mt-auto pt-5 lg:mt-0 ${indent}`}>
            <button
              type="button"
              onClick={() => openProject(job.projectId)}
              className="group flex w-full items-center justify-between gap-3 border-t border-bone/15 pt-4 text-left"
            >
              <span>
                <span className="label block text-text-dim">Built here</span>
                <span className="display-sm mt-1 block text-[22px] transition-colors group-hover:text-accent-bright">{projectName(job.projectId)}</span>
              </span>
              <span className="label flex items-center gap-1 text-text-primary/80">
                Open project <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

// Roles stacked down the shared spine, newest first: the spine replaces the
// timeline panel, and each card carries its own dates.
export default function Experience() {
  return (
    <section id="experience" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader title="Experience" lead={`Two internships in ${YEAR}: network and information security, then cloud and IoT.`} />

        <Spine className="mt-6 md:mt-10">
          <div className="grid gap-3 md:gap-4">
            {EXPERIENCE.map((job, i) => (
              <Reveal key={job.id} delay={0.1 + i * 0.05} className="h-full">
                <JobCard job={job} />
              </Reveal>
            ))}
          </div>
        </Spine>
      </div>
    </section>
  );
}
