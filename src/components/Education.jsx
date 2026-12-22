import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GithubMark } from './ui/BrandIcons';
import Reveal from './ui/Reveal';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import CourseworkModule from './ui/CourseworkModule';
import ProgramJourney from './ui/ProgramJourney';
import LoadImg from './ui/LoadImg';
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
          lead="A B.Sc. in Computer Science on the cloud computing track, alongside Reboot01’s project-based full-stack program."
        />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {EDUCATION.map((entry, i) => (
            <Reveal key={entry.id} delay={i * 0.06}>
              <article
                data-strand="card"
                className="relative grid gap-6 overflow-hidden border border-bone/15 border-l-4 p-5 sm:p-7 lg:min-h-[400px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10"
                style={{ borderLeftColor: entry.color, backgroundImage: `linear-gradient(100deg, ${entry.color}1f, transparent 34%)` }}
              >
                <div className="relative z-[1]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    {entry.logo && <img src={entry.logo} alt="" className={`w-auto ${entry.logoClass}`} />}
                    <span className="flex flex-col gap-1">
                      <span className="label text-text-primary">{entry.school}</span>
                      <span className="font-mono text-[11.5px] text-text-muted">{entry.period}</span>
                    </span>
                  </div>

                  <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">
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

                <div className="relative -mx-5 -mb-5 flex aspect-[4/3] items-end p-5 sm:-mx-7 sm:-mb-7 sm:aspect-[16/9] sm:p-7 lg:static lg:m-0 lg:aspect-auto lg:p-0">
                  {entry.image && (
                    <div className="place absolute inset-0 lg:left-auto lg:w-[62%]">
                      <LoadImg
                        src={entry.image}
                        alt={entry.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  {entry.stats?.length > 0 && (
                    <div className="relative z-[1] flex gap-8 lg:ml-auto">
                      {entry.stats.map((s) => (
                        <div key={s.label} className="flex items-baseline gap-2">
                          <span className="display-sm text-[34px] leading-none tabular-nums" style={{ color: entry.color }}>
                            {s.value}
                          </span>
                          <span className="label text-text-primary/85">{s.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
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
