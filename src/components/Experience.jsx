import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Reveal from './ui/Reveal';
import TechTag from './ui/TechTag';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import Sheet from '../showcase/Sheet';
import { monthsBetween } from '../showcase/registry';
import { EXPERIENCE } from '../data/experience';
import { PROJECTS } from '../data/projects';
import { openProject } from '../lib/openProject';
import LoadImg from './ui/LoadImg';

const YEAR = 2026;

const fmt = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatRange = (job) => `${fmt(job.start)} - ${job.end ? fmt(job.end) : 'Present'}`;

const projectName = (id) => PROJECTS.find((p) => p.id === id)?.name;

// One card per role (summary, duration, stack and linked project preview),
// with a Sheet holding the full bullets and tags for each role.
export default function Experience() {
  const [openId, setOpenId] = useState(null);
  const openJob = openId ? EXPERIENCE.find((j) => j.id === openId) : null;

  return (
    <section id="experience" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader title="Experience" lead={`Two internships in ${YEAR}: information security at the Shura Council and cloud development at AWS.`} />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {EXPERIENCE.map((job, i) => {
            const months = monthsBetween(job.start, job.end);
            const project = job.projectId ? PROJECTS.find((p) => p.id === job.projectId) : null;

            return (
              <Reveal key={job.id} delay={i * 0.06}>
                <article
                  data-strand="card"
                  className="relative grid gap-6 overflow-hidden border border-bone/15 border-l-4 p-5 sm:p-7 lg:min-h-[400px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10"
                  style={{ borderLeftColor: job.color, backgroundImage: `linear-gradient(100deg, ${job.color}1f, transparent 34%)` }}
                >
                  <div className="relative z-[1]">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      {job.logo && <img src={job.logo} alt="" className={`w-auto ${job.logoClass}`} />}
                      <span className="font-mono text-[11.5px] text-text-muted">{formatRange(job)}</span>
                      {!job.end && (
                        <span
                          className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider"
                          style={{ color: job.colorText }}
                        >
                          <span className="h-[6px] w-[6px] animate-pulse-slow" style={{ backgroundColor: job.color }} />
                          current
                        </span>
                      )}
                    </div>

                    <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">
                      <button
                        type="button"
                        onClick={() => setOpenId(job.id)}
                        className="display-sm text-left transition-colors hover:text-accent-bright"
                      >
                        {job.role}
                      </button>
                    </h3>
                    <p className="mt-2 text-[16px] font-medium text-text-primary">{job.org}</p>
                    <p className="mt-0.5 font-mono text-[11.5px]" style={{ color: job.colorText }}>
                      {job.context}
                    </p>
                    <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-text-primary/82">
                      {job.points[0]}
                    </p>
                    <p className="mt-4 font-mono text-[12px] text-text-dim">
                      {[`${months} ${months === 1 ? 'month' : 'months'}`, ...job.tags.slice(0, 3)].join(' · ')}
                    </p>

                    <button
                      type="button"
                      onClick={() => setOpenId(job.id)}
                      className="label mt-5 inline-flex items-center gap-1.5 text-text-primary/80 hover:text-text-primary"
                    >
                      More <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="relative -mx-5 -mb-5 flex aspect-[4/3] items-end p-5 sm:-mx-7 sm:-mb-7 sm:aspect-[16/9] sm:p-7 lg:static lg:m-0 lg:aspect-auto lg:p-0">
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
                        onClick={() => openProject(job.projectId)}
                        className="relative z-[1] flex w-full items-center gap-3 py-1 text-left font-mono text-[12px] text-text-primary hover:text-accent-bright"
                      >
                        {job.client && <img src={job.client.logo} alt="" className="h-9 w-auto" />}
                        <span className="flex-1">
                          Built here: {project.name}
                          {job.client && <span className="block text-text-primary/75">for the {job.client.name}</span>}
                        </span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>

      <Sheet open={!!openJob} onClose={() => setOpenId(null)} label={openJob?.role ?? 'Role'}>
        {openJob && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="font-mono text-[11.5px] text-text-muted">{formatRange(openJob)}</p>
              {openJob.end ? (
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-text-dim">completed</p>
              ) : (
                <p
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider"
                  style={{ color: openJob.colorText }}
                >
                  <span className="h-[6px] w-[6px] animate-pulse-slow" style={{ backgroundColor: openJob.color }} />
                  current
                </p>
              )}
            </div>

            <h3 className="display-sm mt-3 text-[34px] sm:text-[44px]">{openJob.role}</h3>
            <p className="mt-2 text-[16px] font-medium text-text-primary">{openJob.org}</p>
            <p className="mt-0.5 font-mono text-[11.5px]" style={{ color: openJob.colorText }}>
              {openJob.context}
            </p>

            <ul className="mt-6 space-y-2.5">
              {openJob.points.map((point) => (
                <li key={point} className="flex gap-2.5 text-[14.5px] leading-relaxed text-text-primary/82">
                  <span className="mt-[9px] h-1 w-1 shrink-0 bg-accent-body" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap gap-1.5">
              {openJob.tags.map((tag) => (
                <TechTag key={tag} name={tag} />
              ))}
            </div>

            {openJob.projectId && (
              <div className="mt-6 border-t border-bone/15 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    const id = openJob.projectId;
                    setOpenId(null);
                    openProject(id);
                  }}
                  className="group flex w-full items-center justify-between gap-3 text-left"
                >
                  <span>
                    <span className="label block text-text-dim">Built here</span>
                    <span className="display-sm mt-1 block text-[22px] transition-colors group-hover:text-accent-bright">
                      {projectName(openJob.projectId)}
                    </span>
                  </span>
                  <span className="label flex items-center gap-1 text-text-primary/80">
                    Open project <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </section>
  );
}
