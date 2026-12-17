import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Film } from 'lucide-react';
import TechTag from '../components/ui/TechTag';
import { thumbOf } from './registry';
import LoadImg from '../components/ui/LoadImg';

const EASE = [0.2, 0.7, 0.1, 1];

// projects: the featured projects, in order. onOpen(id) opens the project dialog.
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
              onClick={() => onOpen(p.id)}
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
              <p className="label text-accent-body">{p.context ?? p.tagline}</p>
              <h3 className="mt-3">
                <button
                  type="button"
                  onClick={() => onOpen(p.id)}
                  className="display-sm block text-left text-[36px] transition-colors hover:text-accent-bright sm:text-[48px] lg:text-[clamp(44px,4vw,64px)]"
                >
                  {p.name}
                </button>
              </h3>
              <p className="mt-4 text-[15.5px] leading-relaxed text-text-primary/75">
                {p.summary ?? p.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {(p.tags ?? []).slice(0, 4).map((tag) => (
                  <TechTag key={tag} name={tag} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onOpen(p.id)}
                className="label mt-6 inline-flex items-center gap-1.5 text-text-primary/80 transition-colors hover:text-text-primary"
              >
                Open project
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </motion.div>
          </article>
        );
      })}
    </div>
  );
}
