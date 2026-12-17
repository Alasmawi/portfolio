import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { GithubMark, LinkedinMark } from './ui/BrandIcons';
import { CV_HASH, openCvRequest } from '../lib/cvRequest';
import { scrollToSection } from '../lib/scrollToSection';
import { FRAME, SECTION_PAD } from './ui/SectionHeader';
import { useBooted } from '../lib/boot';

// The cover: the name, one sentence and the actions on a quiet ink ground,
// with the fibres (StrandField) meeting in the open space to the right. On a
// phone the type sits high and the fibres meet in the space below it.
//
// The moving fibres behind the cover are not drawn here: they belong to
// StrandField (mounted once in App), which runs behind the whole page and
// changes shape section by section. The cover only adds the fade that keeps
// them quiet under the type.

const ease = [0.16, 1, 0.3, 1];

export default function Hero() {
  const booted = useBooted();
  const toContact = (e) => {
    e.preventDefault();
    scrollToSection('contact');
  };

  return (
    <section id="hero" className={`relative flex flex-col overflow-clip min-h-[100svh] md:min-h-[640px] lg:min-h-[100svh] ${SECTION_PAD}`}>
      {/* Fades the fibres behind (StrandField) under the name and buttons, so
          the type never sits on a moving line at full strength. */}
      <div
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,15,18,0.85)_0%,rgba(14,15,18,0.55)_30%,rgba(14,15,18,0)_52%)]"
        aria-hidden="true"
      />

      <div className={`${FRAME} relative flex flex-1 flex-col justify-center pb-12 pt-16 md:pb-16 md:pt-[96px]`}>
        <div className="relative flex flex-col">
          {/* Phones: the sphere's starting place, top right beside the name.
              StrandField draws it; this only holds its place. Sized in vw like
              the name, so it clears "Abdulla" at every phone width. */}
          <span
            data-strand="hero"
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-[27vw] max-h-[132px] w-[27vw] max-w-[132px] md:hidden"
          />
          <motion.p
            initial={{ opacity: 0 }}
            animate={booted ? { opacity: 1 } : undefined}
            transition={{ duration: 0.6 }}
            className="label flex items-center gap-2.5 pr-[31vw] text-text-muted md:pr-0"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent-body" aria-hidden="true" />
            Software engineer based in Bahrain
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={booted ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, ease }}
            className="display mt-5 text-[clamp(64px,18vw,120px)] leading-[0.84] md:text-[clamp(88px,9.6vw,176px)]"
          >
            <span className="block">Abdulla</span>
            <span className="block">Alasmawi</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={booted ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay: 0.2, ease }}
            className="mt-7 max-w-[34rem] md:mt-9"
          >
            <p className="text-[17px] leading-[1.5] text-text-primary/85 md:text-[clamp(18px,1.35vw,21px)]">
              I build web applications and the cloud infrastructure behind them. Most recently, a monitoring
              platform for the Ministry of Interior’s K9 unit and a contracts register for the Bahrain Shura
              Council.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <a href="#contact" onClick={toContact} className="btn btn-primary">
                Get in touch
              </a>
              <a href={CV_HASH} onClick={openCvRequest} className="btn glass-control text-bone">
                <FileText size={16} aria-hidden="true" />
                Request CV
              </a>
              <span className="ml-1 flex gap-1">
                <a
                  href="https://github.com/Alasmawi"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  title="GitHub"
                  className="btn w-12 px-0 text-bone/70 hover:text-bone"
                >
                  <GithubMark size={18} />
                </a>
                <a
                  href="https://linkedin.com/in/alasmawi"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                  className="btn w-12 px-0 text-bone/70 hover:text-bone"
                >
                  <LinkedinMark size={17} />
                </a>
              </span>
            </div>
          </motion.div>
        </div>

      </div>
    </section>
  );
}
