import { ArrowUpRight } from 'lucide-react';
import Reveal from './ui/Reveal';
import Fold from './ui/Fold';
import { GithubMark } from './ui/BrandIcons';
import Spine, { SpineNode } from './ui/Spine';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import CourseworkModule from './ui/CourseworkModule';
import ProgramJourney from './ui/ProgramJourney';
import { EDUCATION } from '../data/education';

export default function Education() {
  return (
    <section id="education" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader
          title="Education"
          lead="A Computer Science degree on the cloud computing track, with a project-based full-stack program taken alongside its final two years."
        />

        <Spine className="mt-6 md:mt-10">
          <div className="grid gap-3 md:gap-4">
            {EDUCATION.map((entry, i) => (
              <Reveal key={entry.id} delay={0.1 + i * 0.05} className="h-full">
                <article
                  data-strand="card"
                  className="glass-pane flex h-full flex-col p-5 sm:p-8 lg:grid lg:h-auto lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:gap-x-12"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <p className="label" style={{ color: entry.color }}>
                        {entry.school}
                      </p>
                      <p className="font-mono text-[11.5px] text-text-muted">{entry.period}</p>
                    </div>
                    <div className="mt-4 flex items-center">
                      <SpineNode />
                      <h3 className="display-sm text-[30px] sm:text-[36px]">
                        {entry.degree}
                      </h3>
                    </div>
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
                          <span className="h-[5px] w-[5px] animate-pulse-slow rounded-full" style={{ backgroundColor: entry.color }} />
                          in progress
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                      {entry.stats.map((s) => (
                        <div key={s.label} className="flex items-baseline gap-1.5">
                          <span className="display-sm text-[40px] tabular-nums" style={{ color: entry.color }}>
                            {s.value}
                          </span>
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                            {s.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 min-w-0 lg:mt-0">
                    <p className="text-[14.5px] leading-relaxed text-text-primary/80">{entry.points[0]}</p>

                    <Fold
                      more={entry.coursework ? 'Show coursework' : 'Show phases'}
                      color={entry.color}
                      className="mt-2"
                    >
                      <ul className="space-y-2 pt-3">
                        {entry.points.slice(1).map((p) => (
                          <li key={p} className="flex gap-2.5 text-[14.5px] leading-relaxed text-text-primary/80">
                            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                            {p}
                          </li>
                        ))}
                      </ul>
                      {entry.coursework && <CourseworkModule color={entry.color} />}
                      {entry.journey && (
                        <div className="mt-6 border-t border-white/[0.08] pt-5">
                          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-text-muted">Phases</p>
                          <ProgramJourney color={entry.color} />
                        </div>
                      )}
                    </Fold>

                    {entry.github && (
                      <a
                        href={entry.github.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group mt-4 flex items-center gap-4 border-t border-bone/15 pt-4"
                      >
                        <GithubMark size={22} className="shrink-0 text-text-primary" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-medium text-text-primary">github.com/Alasmawi</span>
                          <span className="block text-[13px] leading-snug text-text-primary/65">{entry.github.note}</span>
                        </span>
                        <ArrowUpRight
                          size={16}
                          className="shrink-0 text-text-muted transition-colors group-hover:text-text-primary"
                          aria-hidden="true"
                        />
                      </a>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Spine>
      </div>
    </section>
  );
}
