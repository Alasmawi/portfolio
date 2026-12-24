import Reveal from './ui/Reveal';
import Fold from './ui/Fold';
import Points from './ui/Points';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import CourseworkModule from './ui/CourseworkModule';
import ProgramJourney from './ui/ProgramJourney';
import LoadImg from './ui/LoadImg';
import Logo from './ui/Logo';
import { EDUCATION } from '../data/education';

// One card per education entry, laid out like Experience: what, where, when
// and one line on it. Coursework and program phases unfold in place.
export default function Education() {
  return (
    <section id="education" data-flat="" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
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
                className="relative grid grid-cols-[minmax(0,1fr)] gap-5 overflow-hidden border border-bone/15 border-l-4 p-5 sm:p-7 lg:min-h-[400px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10"
                style={{ borderLeftColor: entry.color, backgroundImage: `linear-gradient(100deg, ${entry.color}1f, transparent 34%)` }}
              >
                <div className="relative z-[1]">
                  {entry.logo && <Logo src={entry.logo} ratio={entry.logoRatio} className={`w-fit ${entry.logoClass}`} />}

                  <h3 className="display-sm mt-5 text-[30px] sm:text-[40px]">{entry.degree}</h3>
                  <p className="mt-2 text-[16px] font-medium text-text-primary">{entry.school}</p>
                  <p className="mt-0.5 text-[15px] text-text-muted">
                    <span style={{ color: entry.color }}>{entry.track}</span>, {entry.period}
                  </p>

                  <Points items={entry.points.slice(0, 1)} color={entry.color} className="mt-4" />
                  <Fold more="Details" less="Hide details" className="mt-1">
                    <Points items={entry.points.slice(1)} color={entry.color} className="pt-1.5" />
                    {entry.coursework && <CourseworkModule />}
                    {entry.journey && <ProgramJourney color={entry.color} />}
                  </Fold>
                </div>

                <div className="relative -mx-5 -mb-5 min-w-0 aspect-[2/1] sm:-mx-7 sm:-mb-7 lg:static lg:m-0 lg:aspect-auto">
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
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
