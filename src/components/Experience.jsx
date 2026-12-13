import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import TechTag from './ui/TechTag';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import Bento from '../showcase/Bento';
import Sheet from '../showcase/Sheet';
import { KINDS, monthsBetween, thumbOf } from '../showcase/registry';
import { EXPERIENCE } from '../data/experience';
import { PROJECTS } from '../data/projects';
import { openProject } from '../lib/openProject';

const YEAR = 2026;

const fmt = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const formatRange = (job) => `${fmt(job.start)} - ${job.end ? fmt(job.end) : 'Present'}`;

const projectName = (id) => PROJECTS.find((p) => p.id === id)?.name;

// Roles arranged as a bento grid (role summary, duration, linked project and
// stack), with a Sheet holding the full bullets and tags for each role.
export default function Experience() {
  const [openId, setOpenId] = useState(null);
  const openJob = openId ? EXPERIENCE.find((j) => j.id === openId) : null;
  const RoleIcon = KINDS.role.icon;

  // One grid per entry, so the grid's packing can never move one entry's
  // cells next to another's.
  const groups = EXPERIENCE.map((job) => {
    const months = monthsBetween(job.start, job.end);
    const project = job.projectId ? PROJECTS.find((p) => p.id === job.projectId) : null;
    const thumb = project ? thumbOf(project) : null;

    const jobCells = [
      {
        key: `${job.id}-role`,
        size: 'xl',
        onOpen: () => setOpenId(job.id),
        label: `Details: ${job.role}`,
        children: (
          <>
            <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className="font-mono text-[11.5px] text-text-muted">{formatRange(job)}</span>
              {job.end ? (
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-text-dim">completed</span>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider"
                  style={{ color: job.colorText }}
                >
                  <span className="h-[6px] w-[6px] animate-pulse-slow" style={{ backgroundColor: job.color }} />
                  current
                </span>
              )}
            </div>

            <div className="mt-4">
              {job.logo ? (
                <img
                  src={job.logo}
                  alt=""
                  width={48}
                  height={48}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 bg-white/95 object-contain p-1.5"
                />
              ) : (
                <RoleIcon size={22} className="text-text-muted" aria-hidden="true" />
              )}
            </div>

            <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">{job.role}</h3>
            <p className="mt-2 text-[16px] font-medium text-text-primary">{job.org}</p>
            <p className="mt-0.5 font-mono text-[11.5px]" style={{ color: job.colorText }}>
              {job.context}
            </p>
            <p className="mt-5 max-w-[60ch] text-[14.5px] leading-relaxed text-text-primary/82">
              {job.points[0]}
            </p>

            <div className="mt-auto pt-6">
              <span className="label inline-flex items-center gap-1.5 text-text-muted">
                Details <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </div>
          </>
        ),
      },
      {
        key: `${job.id}-duration`,
        size: 's',
        children: (
          <div className="flex h-full flex-col justify-between">
            <span className="display-sm text-[44px] tabular-nums">{months}</span>
            <span className="label mt-2 text-text-muted">{months === 1 ? 'month' : 'months'}</span>
          </div>
        ),
      },
    ];

    if (job.projectId) {
      jobCells.push({
        key: `${job.id}-project`,
        size: 'm',
        onOpen: () => openProject(job.projectId),
        label: `Open ${projectName(job.projectId)}`,
        children: (
          <>
            <span className="label text-text-dim">Built here</span>
            <span className="display-sm mt-1.5 block text-[24px]">{projectName(job.projectId)}</span>
            {thumb && (
              <img
                src={thumb}
                alt=""
                loading="lazy"
                decoding="async"
                className="mt-3 aspect-[16/9] w-full object-cover object-top"
              />
            )}
          </>
        ),
      });
    }

    jobCells.push({
      key: `${job.id}-stack`,
      size: 's',
      children: (
        <div className="flex flex-col items-start gap-1.5">
          {job.tags.slice(0, 3).map((tag) => (
            <TechTag key={tag} name={tag} />
          ))}
        </div>
      ),
    });

    return jobCells;
  });

  return (
    <section id="experience" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader title="Experience" lead={`Two internships in ${YEAR}: network and information security, then cloud and IoT.`} />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {groups.map((cells, i) => (
            <Bento key={EXPERIENCE[i].id} cells={cells} />
          ))}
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
