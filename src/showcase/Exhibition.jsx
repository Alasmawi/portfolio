import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Film } from 'lucide-react';
import TechTag from '../components/ui/TechTag';
import { thumbOf } from './registry';

const EASE = [0.2, 0.7, 0.1, 1];

function ExhibitionVideo({ src, poster }) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          v.muted = true;
          const playPromise = v.play();
          if (playPromise) playPromise.catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.35 }
    );

    io.observe(v);
    return () => {
      io.disconnect();
      v.pause();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      className="block h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
    />
  );
}

// projects: the featured projects, in order. onOpen(id) opens the project dialog.
export default function Exhibition({ projects, onOpen }) {
  const reduce = useReducedMotion();
  const n = projects.length;

  return (
    <div>
      {projects.map((p, i) => {
        const thumb = thumbOf(p);
        const odd = i % 2 === 1;
        const counter = `${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`;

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
              <span className="flex items-center justify-between border-b border-bone/15 bg-[#1B1D23] px-3 py-2">
                <span className="flex items-center gap-2.5">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-[7px] w-[7px] bg-[#5C5E66]" />
                    <span className="h-[7px] w-[7px] bg-[#5C5E66]" />
                    <span className="h-[7px] w-[7px] bg-[#5C5E66]" />
                  </span>
                  <span className="font-mono text-[11px] text-text-muted">{p.id}</span>
                </span>
                <span className="font-mono text-[11px] text-text-dim">{counter}</span>
              </span>

              <span className="relative block aspect-[16/10] overflow-hidden bg-black/30">
                {p.video && !reduce ? (
                  <ExhibitionVideo src={p.video} poster={p.poster} />
                ) : thumb ? (
                  <img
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
