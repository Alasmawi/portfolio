import Reveal from './ui/Reveal';
import Fold from './ui/Fold';
import Points from './ui/Points';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import { EXPERIENCE } from '../data/experience';
import { PROJECTS } from '../data/projects';
import { openProject } from '../lib/openProject';
import LoadImg from './ui/LoadImg';
import Lines from './ui/Lines';
import Logo from './ui/Logo';

const YEAR = 2026;
// How many of a role's points sit on the card; the rest unfold under them.
const SHOWN = 2;

const fmt = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatRange = (job) => `${fmt(job.start)} to ${job.end ? fmt(job.end) : 'now'}`;

// One card per role: who, when, the two things that matter most, and the
// project it produced. Everything else unfolds in place.
export default function Experience() {
  return (
    <section id="experience" data-flat="" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader title="Experience" lead={`Two internships in ${YEAR}, each with a system I built.`} />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {EXPERIENCE.map((job, i) => {
            const project = job.projectId ? PROJECTS.find((p) => p.id === job.projectId) : null;

            return (
              <Reveal key={job.id} delay={i * 0.06}>
                <article
                  data-strand="card"
                  className="relative grid grid-cols-[minmax(0,1fr)] gap-5 overflow-hidden border border-bone/15 border-l-4 p-5 sm:p-7 lg:min-h-[400px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10"
                  style={{ borderLeftColor: job.color, backgroundImage: `linear-gradient(100deg, ${job.color}1f, transparent 34%)` }}
                >
                  <div className="relative z-[1]">
                    {job.logo && <Logo src={job.logo} ratio={job.logoRatio} className={`w-fit ${job.logoClass}`} />}

                    <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">{job.role}</h3>
                    <p className="mt-2 text-[16px] font-medium text-text-primary">{job.org}</p>
                    <p className="mt-0.5 text-[15px] text-text-muted">{formatRange(job)}</p>

                    <Points items={job.points.slice(0, SHOWN)} color={job.color} className="mt-4" />
                    <Fold more="Details" less="Hide details" className="mt-1">
                      <Points items={job.points.slice(SHOWN)} color={job.color} className="pt-1.5" />
                      <p className="max-w-[60ch] py-3 text-[15px] leading-relaxed text-text-muted"><Lines>{`Worked with ${job.tags.join(', ')}.`}</Lines></p>
                    </Fold>
                  </div>

                  <div className="relative -mx-5 -mb-5 min-w-0 flex aspect-[2/1] items-end p-5 sm:-mx-7 sm:-mb-7 sm:p-7 lg:static lg:m-0 lg:aspect-auto lg:p-0">
                    {job.image && (
                      <div className="place absolute inset-0 lg:left-auto lg:w-[62%]">
                        <LoadImg
                          src={job.image}
                          alt={job.imageAlt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    {project && (
                      <button
                        type="button"
                        onClick={(e) => openProject(job.projectId, e)}
                        className="relative z-[1] flex min-h-11 w-full items-center gap-3 text-left text-[16px] text-text-primary hover:text-accent-bright"
                      >
                        {job.client && <Logo src={job.client.logo} ratio={job.client.logoRatio} className="h-9" />}
                        <span>
                          <span className="font-semibold underline underline-offset-4">See {project.name}</span>
                          {job.client ? `, built for the ${job.client.name}` : ', built here'}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
