import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GithubMark } from './ui/BrandIcons';
import Reveal from './ui/Reveal';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import CourseworkModule from './ui/CourseworkModule';
import ProgramJourney from './ui/ProgramJourney';
import Sheet from '../showcase/Sheet';
import { EDUCATION } from '../data/education';

// One card per education entry (degree summary, stats and links), with a
// Sheet holding full bullets, coursework and program phases.
export default function Education() {
  const [openId, setOpenId] = useState(null);
  const openEntry = openId ? EDUCATION.find((e) => e.id === openId) : null;

  return (
    <section id="education" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader
          title="Education"
          lead="Computer Science on the cloud track and, for the last two years of it, a program with no lectures, where every project is defended live before it passes."
        />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {EDUCATION.map((entry, i) => (
            <Reveal key={entry.id} delay={i * 0.06}>
              <article
                data-strand="card"
                className="grid gap-6 border border-bone/15 border-l-4 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10"
                style={{ borderLeftColor: entry.current ? '#B0122B' : '#5C5E66' }}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-3">
                    <span className="label" style={{ color: entry.color }}>
                      {entry.school}
                    </span>
                    <span className="font-mono text-[11.5px] text-text-muted">{entry.period}</span>
                  </div>

                  <h3 className="display-sm mt-4 text-[30px] sm:text-[40px]">
                    <button
                      type="button"
                      onClick={() => setOpenId(entry.id)}
                      className="display-sm text-left transition-colors hover:text-accent-bright"
                    >
                      {entry.degree}
                    </button>
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <span
                      className="label inline-flex items-center border px-2 py-1"
                      style={{ color: entry.color, borderColor: `${entry.color}66`, backgroundColor: `${entry.color}14` }}
                    >
                      {entry.track}
                    </span>
                    {entry.current && (
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em]"
                        style={{ color: entry.color }}
                      >
                        <span className="h-[5px] w-[5px] animate-pulse-slow" style={{ backgroundColor: entry.color }} />
                        in progress
                      </span>
                    )}
                  </div>

                  <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-text-primary/80">
                    {entry.points[0]}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                    <button
                      type="button"
                      onClick={() => setOpenId(entry.id)}
                      className="label inline-flex items-center gap-1.5 text-text-primary/80 hover:text-text-primary"
                    >
                      More <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                    {entry.github && (
                      <a
                        href={entry.github.url}
                        target="_blank"
                        rel="noreferrer"
                        className="label inline-flex items-center gap-1.5 text-text-primary/80 hover:text-text-primary"
                      >
                        <GithubMark size={14} />
                        GitHub
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {entry.stats?.length > 0 && (
                  <div className="flex gap-10 lg:flex-col lg:items-end lg:gap-6 lg:text-right">
                    {entry.stats.map((s) => (
                      <div key={s.label}>
                        <div className="display-sm text-[48px] leading-none tabular-nums" style={{ color: entry.color }}>
                          {s.value}
                        </div>
                        <div className="label mt-2 text-text-muted">{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      <Sheet open={!!openEntry} onClose={() => setOpenId(null)} label={openEntry?.degree ?? 'Education'}>
        {openEntry && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="label" style={{ color: openEntry.color }}>
                {openEntry.school}
              </p>
              <p className="font-mono text-[11.5px] text-text-muted">{openEntry.period}</p>
            </div>

            <h3 className="display-sm mt-3 text-[34px] sm:text-[44px]">{openEntry.degree}</h3>

            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span
                className="label inline-flex items-center border px-2 py-1"
                style={{
                  color: openEntry.color,
                  borderColor: `${openEntry.color}66`,
                  backgroundColor: `${openEntry.color}14`,
                }}
              >
                {openEntry.track}
              </span>
              {openEntry.current && (
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em]"
                  style={{ color: openEntry.color }}
                >
                  <span className="h-[5px] w-[5px] animate-pulse-slow" style={{ backgroundColor: openEntry.color }} />
                  in progress
                </span>
              )}
            </div>

            <ul className="mt-6 space-y-2.5">
              {openEntry.points.map((p) => (
                <li key={p} className="flex gap-2.5 text-[14.5px] leading-relaxed text-text-primary/80">
                  <span className="mt-[9px] h-1 w-1 shrink-0" style={{ backgroundColor: openEntry.color }} aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>

            {openEntry.coursework && <CourseworkModule color={openEntry.color} />}

            {openEntry.journey && (
              <div className="mt-6 border-t border-white/[0.08] pt-5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">Phases</p>
                <ProgramJourney color={openEntry.color} />
              </div>
            )}
          </div>
        )}
      </Sheet>
    </section>
  );
}
