import { useState } from 'react';
import { ArrowUpRight, BookOpen, Route } from 'lucide-react';
import { GithubMark } from './ui/BrandIcons';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import CourseworkModule from './ui/CourseworkModule';
import ProgramJourney from './ui/ProgramJourney';
import Bento from '../showcase/Bento';
import Sheet from '../showcase/Sheet';
import { KINDS } from '../showcase/registry';
import { EDUCATION } from '../data/education';

export default function Education() {
  const [openId, setOpenId] = useState(null);
  const openEntry = openId ? EDUCATION.find((e) => e.id === openId) : null;
  const DegreeIcon = KINDS.degree.icon;

  // One grid per entry, so the grid's packing can never move one entry's
  // cells next to another's.
  const groups = EDUCATION.map((entry) => {
    const entryCells = [
      {
        key: `${entry.id}-degree`,
        size: 'xl',
        onOpen: () => setOpenId(entry.id),
        label: `Details: ${entry.degree}`,
        children: (
          <>
            <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className="label" style={{ color: entry.color }}>
                {entry.school}
              </span>
              <span className="font-mono text-[11.5px] text-text-muted">{entry.period}</span>
            </div>

            <div className="mt-4">
              <DegreeIcon size={22} className="text-text-muted" aria-hidden="true" />
            </div>

            <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">{entry.degree}</h3>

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

            <p className="mt-4 max-w-[60ch] text-[14.5px] leading-relaxed text-text-primary/80">
              {entry.points[0]}
            </p>

            <div className="mt-auto pt-6">
              <span className="label inline-flex items-center gap-1.5 text-text-muted">
                Details <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </div>
          </>
        ),
      },
      ...entry.stats.map((s) => ({
        key: `${entry.id}-stat-${s.label}`,
        size: 's',
        children: (
          <div className="flex h-full flex-col justify-between">
            <span className="display-sm text-[44px] tabular-nums" style={{ color: entry.color }}>
              {s.value}
            </span>
            <span className="label mt-2 text-text-muted">{s.label}</span>
          </div>
        ),
      })),
    ];

    if (entry.coursework) {
      entryCells.push({
        key: `${entry.id}-coursework`,
        size: 'm',
        onOpen: () => setOpenId(entry.id),
        label: `Coursework: ${entry.school}`,
        children: (
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="label text-text-dim">Coursework</span>
              <ArrowUpRight size={14} className="text-text-muted" aria-hidden="true" />
            </div>
            <BookOpen size={22} className="mt-6 text-text-muted" aria-hidden="true" />
          </div>
        ),
      });
    }

    if (entry.journey) {
      entryCells.push({
        key: `${entry.id}-phases`,
        size: 'm',
        onOpen: () => setOpenId(entry.id),
        label: `Phases: ${entry.school}`,
        children: (
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="label text-text-dim">Phases</span>
              <ArrowUpRight size={14} className="text-text-muted" aria-hidden="true" />
            </div>
            <Route size={22} className="mt-6 text-text-muted" aria-hidden="true" />
          </div>
        ),
      });
    }

    if (entry.github) {
      entryCells.push({
        key: `${entry.id}-github`,
        size: 'm',
        children: (
          <>
            <a
              href={entry.github.url}
              target="_blank"
              rel="noreferrer"
              aria-label="github.com/Alasmawi"
              className="absolute inset-0 transition-colors hover:bg-[#15171C] focus-visible:outline focus-visible:outline-1 focus-visible:outline-bone"
            />
            <div className="pointer-events-none relative flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <GithubMark size={22} className="text-text-primary" />
                <ArrowUpRight size={14} className="text-text-muted" aria-hidden="true" />
              </div>
              <div className="mt-4">
                <p className="text-[14px] font-medium text-text-primary">github.com/Alasmawi</p>
                <p className="mt-1 text-[13px] leading-snug text-text-muted">{entry.github.note}</p>
              </div>
            </div>
          </>
        ),
      });
    }

    return entryCells;
  });

  return (
    <section id="education" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader
          title="Education"
          lead="A Computer Science degree on the cloud computing track, with a project-based full-stack program taken alongside its final two years."
        />
        <div className="mt-8 grid gap-4 md:mt-10 md:gap-6">
          {groups.map((cells, i) => (
            <Bento key={EDUCATION[i].id} cells={cells} />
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
