import { motion, useReducedMotion } from 'framer-motion';
import { Film } from 'lucide-react';
import { thumbOf } from './registry';
import LoadImg from '../components/ui/LoadImg';

const EASE = [0.2, 0.7, 0.1, 1];

// projects: the featured projects, in order. onOpen(id, event) opens the project.
export default function Exhibition({ projects, onOpen }) {
  const reduce = useReducedMotion();

  return (
    <div>
      {projects.map((p, i) => {
        const thumb = thumbOf(p);
        const odd = i % 2 === 1;

        const frameMotion = reduce
          ? {}
          : {
              initial: { opacity: 0, y: 48, rotateY: odd ? -9 : 9 },
              whileInView: { opacity: 1, y: 0, rotateY: 0 },
              viewport: { once: true, margin: '-10% 0px' },
              transition: { duration: 0.9, ease: EASE },
            };

        const textMotion = reduce
          ? {}
          : {
              initial: { opacity: 0, y: 14 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, margin: '-10% 0px' },
              transition: { duration: 0.6, delay: 0.15, ease: EASE },
            };

        return (
          <article
            key={p.id}
            className="mt-16 first:mt-0 lg:mt-28 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-10"
          >
            <motion.button
              type="button"
              onClick={(e) => onOpen(p.id, e)}
              aria-label={`Open ${p.name}`}
              data-strand="card"
              style={reduce ? undefined : { transformPerspective: 1200 }}
              {...frameMotion}
              className="group glass-pane block w-full text-left lg:col-span-8"
            >

              <span className="relative block aspect-[16/10] overflow-hidden bg-black/30">
                {/* The cover, not the demo: a still made for this frame
                    (scripts/make-covers.mjs). The recording is in the dialog. */}
                {thumb ? (
                  <LoadImg
                    src={thumb}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="block h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-text-dim transition-transform duration-500 group-hover:scale-[1.02]">
                    <Film size={22} aria-hidden="true" />
                  </span>
                )}
              </span>
            </motion.button>

            <motion.div
              {...textMotion}
              className={`mt-6 border-l-4 border-[#B0122B] pl-5 lg:col-span-4 lg:mt-0 ${odd ? 'lg:order-first' : ''}`}
            >
              <p className="text-[15px] text-accent-body">{p.context ?? p.tagline}</p>
              <h3 className="mt-3">
                <button
                  type="button"
                  onClick={(e) => onOpen(p.id, e)}
                  className="display-sm block text-left text-[36px] transition-colors hover:text-accent-bright sm:text-[48px] lg:text-[clamp(44px,4vw,64px)]"
                >
                  {p.name}
                </button>
              </h3>
              <p className="mt-4 text-[17px] leading-relaxed text-text-primary/85">
                {p.summary ?? p.description}
              </p>
              <p className="mt-3 text-[15px] text-text-muted">{(p.tags ?? []).slice(0, 3).join(', ')}</p>
              <button
                type="button"
                onClick={(e) => onOpen(p.id, e)}
                className="mt-2 inline-flex min-h-11 items-center text-[16px] font-semibold text-text-primary underline decoration-bone/40 underline-offset-4 transition-colors hover:decoration-bone"
              >
                Open project
              </button>
            </motion.div>
          </article>
        );
      })}
    </div>
  );
}
