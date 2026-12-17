import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  Film,
  Info,
  Lock,
  PlayCircle,
  X,
} from 'lucide-react';
import Reveal from './ui/Reveal';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import Exhibition from '../showcase/Exhibition';
import RingGallery from './ui/RingGallery';
import ScreenGallery from './ui/ScreenGallery';
import HardwareStrip from './ui/HardwareStrip';
import K9Architecture from './ui/K9Architecture';
import BayyanArchitecture from './ui/BayyanArchitecture';
import { GithubMark } from './ui/BrandIcons';
import TechTag from './ui/TechTag';
import Fold from './ui/Fold';
import { FEATURED, LANGUAGE_COLORS, PROJECTS } from '../data/projects';
import { OPEN_PROJECT_EVENT } from '../lib/openProject';

const ARCHITECTURE = { k9: K9Architecture, bayyan: BayyanArchitecture };

const GITHUB_NOTE =
  'The smaller builds live there: a web server on epoll, a Unix shell, a ray tracer, a networked shooter and a front-end framework, each written without the library that would normally do the work.';

// One reserved box for every kind of preview media, so switching project can't
// move what is underneath it. A fixed height, not max-h: the previews are
// screen recordings at a dozen aspect ratios, and object-contain letterboxes
// the odd one out rather than moving the title and description below.
const MEDIA_WELL =
  'flex h-[248px] w-full items-center justify-center rounded-lg bg-white/[0.03] ' +
  'shadow-[inset_0_0_0_1px_rgba(239,233,221,0.09)] sm:h-[320px] md:h-[400px]';

function LanguageDot({ language }) {
  if (!language) return null;
  return (
    <span
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: LANGUAGE_COLORS[language] ?? '#83848f' }}
      aria-hidden="true"
    />
  );
}

function PreviewVideo({ src, poster, label, playing }) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;

    // Nothing is fetched until it should play. The poster holds the frame in
    // the meantime — a still of the same recording, so the swap is invisible.
    if (!playing) {
      v.pause();
      // Dropping the source releases the buffer, so walking the list doesn't
      // leave every video visited held in memory.
      v.removeAttribute('src');
      v.load();
      return undefined;
    }

    // Some mobile browsers only honour autoplay if `muted` is true on the
    // element's *property* when play() is called, not just the attribute.
    v.muted = true;
    v.src = src;
    v.load();
    const playPromise = v.play();
    // A superseded play() rejects with a benign AbortError.
    if (playPromise) playPromise.catch(() => {});
    return undefined;
  }, [src, playing]);

  return (
    <video
      ref={ref}
      aria-label={label}
      poster={poster}
      className="h-full w-full object-contain"
      loop
      muted
      playsInline
      preload="none"
    />
  );
}

// Below this the 3D ring gives way to the flat card strip — measured on the
// container, not the viewport, because the dialog is narrower than the window.
const WIDE_PANEL_PX = 560;

// The fixed dock's row height. Used to work out whether something has gone
// under it.
const TAB_BAR_PX = 54;


function useContainerAtLeast(min) {
  const ref = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setWide(el.clientWidth >= min);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [min]);
  return [ref, wide];
}

// Hardware photos turn on the ring (or lie flat in the strip on a narrow
// panel); app screenshots get the flat screen viewer at every width.
function Gallery({ items, wide }) {
  if (items[0]?.type === 'screen') return <ScreenGallery items={items} />;
  return wide ? <RingGallery items={items} /> : <HardwareStrip items={items} />;
}

/* A project's media, as tabs: the recorded demo, the stills, and the
   architecture drawing, whichever of them it has. They are views of one
   project, not stacked blocks: stacked, whatever came first got read longest
   and the rest was scrolled past. Tabs give each the full width. The demo
   leads where there is one, then the stills. */
function MediaTabs({ project, tabs, playing }) {
  const [tab, setTab] = useState(tabs[0].id);
  const [panelRef, wide] = useContainerAtLeast(WIDE_PANEL_PX);
  const tablistRef = useRef(null);
  const Diagram = ARCHITECTURE[project.architecture];

  // Anchors the tab strip under the nav when the newly shown panel would run
  // past the bottom of the screen — and only then, so a tab change that is
  // already fully visible doesn't move the page.
  const anchor = useCallback(() => {
    const list = tablistRef.current;
    if (!list) return;
    requestAnimationFrame(() => {
      const panel = list.parentElement;
      if (!panel) return;
      const bottom = panel.getBoundingClientRect().bottom;
      if (bottom <= window.innerHeight - TAB_BAR_PX) return;
      list.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }, []);

  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === tab);
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = tabs[(i + delta + tabs.length) % tabs.length];
    setTab(next.id);
    document.getElementById(`mtab-${next.id}`)?.focus();
    anchor();
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div
        ref={tablistRef}
        role="tablist"
        aria-label={`${project.name} media`}
        onKeyDown={onKeyDown}
        className="glass-control flex w-fit scroll-mt-[68px] gap-1 rounded-none p-1.5"
      >
        {tabs.map(({ id, label }) => {
          const on = tab === id;
          return (
            <button
              key={id}
              id={`mtab-${id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`mpanel-${id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => {
                setTab(id);
                anchor();
              }}
              className={`min-h-11 rounded-none px-4 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                on ? 'bg-white/10 text-text-primary' : 'text-text-primary/70 hover:text-text-primary'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* minmax(0,1fr) above and min-w-0 here: the strip's max-content width
          would otherwise size the track and drag the diagram past the screen. */}
      <div
        ref={panelRef}
        id={`mpanel-${tab}`}
        role="tabpanel"
        aria-labelledby={`mtab-${tab}`}
        tabIndex={0}
        className="min-w-0"
      >
        {tab === 'architecture' && <Diagram />}
        {tab === 'media' && <Gallery items={project.items} wide={wide} />}
        {tab === 'demo' && <DemoVideo project={project} playing={playing} />}
      </div>
    </div>
  );
}

function DemoVideo({ project, playing }) {
  return (
    <div className={MEDIA_WELL}>
      {/* Autoplaying muted video instead of a GIF: it reads the same and
          decodes far cheaper. playsInline keeps iOS from going fullscreen. */}
      <PreviewVideo src={project.video} poster={project.poster} label={`${project.name} demo`} playing={playing} />
    </div>
  );
}

function PreviewMedia({ project, playing }) {
  const Diagram = ARCHITECTURE[project.architecture];
  const tabs = [
    project.video && { id: 'demo', label: 'Demo' },
    project.items?.length && {
      id: 'media',
      label: project.mediaLabel ?? (project.id === 'k9-pavlov' ? 'Hardware' : 'Screens'),
    },
    Diagram && { id: 'architecture', label: 'Architecture' },
  ].filter(Boolean);

  if (tabs.length > 1) return <MediaTabs project={project} tabs={tabs} playing={playing} />;
  if (Diagram) return <Diagram />;
  if (project.items?.length) return <Gallery items={project.items} wide />;
  if (project.video) return <DemoVideo project={project} playing={playing} />;

  return (
    <div className={`${MEDIA_WELL} flex-col gap-3 text-text-dim`}>
      <Film size={22} />
      <p className="font-mono text-xs uppercase tracking-wider">// preview coming soon</p>
    </div>
  );
}

// The project, opened. A dialog rather than a pane under the grid: the grid is
// the thing worth looking at, and a detail block below it pushed the grid off
// screen and made every tap a scroll hunt.
function ProjectModal({ project, onClose }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      // Focus stays inside the dialog while it is open.
      const focusable = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const opener = document.activeElement;
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      // Back to whatever opened it, so a keyboard reader keeps their place.
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [project, onClose]);

  // Portalled to <body>: `main` is a stacking context, and a dialog inside it
  // is capped at main's level, under the fixed nav and dock.
  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Close project"
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-void/85"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={project.name}
            tabIndex={-1}
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.99 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="glass-pane relative max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-t-none outline-none sm:rounded-none lg:max-w-6xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-bone/15 bg-ink-raised px-5 py-3 sm:px-7">
              <p className="label min-w-0 truncate text-text-muted">Project</p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="glass-control flex h-9 w-9 shrink-0 items-center justify-center rounded-none text-text-primary"
              >
                <X size={15} />
              </button>
            </div>
            {/* Two columns from `lg`: the words on the left, the thing itself
                beside them. Stacked in one narrow column the dialog was a
                picture and then a wall of copy under it, and reading about
                the project meant scrolling the picture away. On a phone the
                media still leads and the copy follows. */}
            <div className="px-5 pb-6 pt-1 sm:px-7 sm:pb-7 lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.25fr)] lg:items-start lg:gap-9 lg:pt-3">
              <div className="min-w-0 lg:order-2">
                <PreviewMedia project={project} playing />
              </div>

              <div className="mt-5 min-w-0 lg:order-1 lg:mt-0">
                {/* Every project has at least one badge here, so the title
                    below sits at the same height from dialog to dialog. */}
                <div className="flex flex-wrap items-center gap-2">
                  {project.language && (
                    <span className="flex items-center gap-1.5 rounded-none border border-base-hairline px-2.5 py-1 font-mono text-[10.5px] text-text-muted">
                      <LanguageDot language={project.language} />
                      {project.language}
                    </span>
                  )}
                  {project.private && (
                    <span className="flex items-center gap-1 rounded-none border border-base-hairline px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-text-muted">
                      <Lock size={10} /> private code
                    </span>
                  )}
                </div>
                <h3 className="display-sm mt-3 text-[38px] lg:text-[52px]">
                  {project.name}
                </h3>
                <p className="label mt-2 text-accent-body">{project.context ?? project.tagline}</p>

                <p className="mt-4 text-[15px] leading-relaxed text-text-primary/85">
                  {project.summary ?? project.description}
                </p>

                {project.notice && (
                  <p className="mt-3 flex items-start gap-2 border-l-2 border-accent-body/60 pl-3 text-[13px] leading-relaxed text-text-muted">
                    <Info size={14} className="mt-[3px] shrink-0" aria-hidden="true" />
                    <span>{project.notice}</span>
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <TechTag key={tag} name={tag} />
                  ))}
                </div>

                {/* The long account, for whoever wants it. The summary above
                    is what the dialog opens on. */}
                {project.summary && project.description && (
                  <Fold more="Read the full story" less="Show less">
                    <p className="pt-3 text-[14.5px] leading-relaxed text-text-primary/78">{project.description}</p>
                  </Fold>
                )}

                {(project.githubUrl || project.liveUrl) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${project.name} on GitHub`}
                        className="btn btn-ghost glass-control min-h-10 text-[13px]"
                      >
                        <GithubMark size={14} />
                        <span>Source</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${project.name} live site`}
                        className="btn btn-ghost glass-control min-h-10 text-[13px]"
                      >
                        <PlayCircle size={14} />
                        <span>Live</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default function ProjectBrowser() {
  // `openId` is null whenever the dialog is shut.
  const [openId, setOpenId] = useState(null);
  const openProjectData = openId ? PROJECTS.find((p) => p.id === openId) : null;

  const select = useCallback((id) => setOpenId(id), []);
  const closeModal = useCallback(() => setOpenId(null), []);

  // Other sections open projects by name: the experience cards, for one.
  useEffect(() => {
    const onOpen = (e) => {
      const id = e.detail?.id;
      if (PROJECTS.some((p) => p.id === id)) select(id);
    };
    window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
  }, [select]);

  return (
    <section id="projects" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader
          title="Projects"
          lead="The work I’d show first: two systems in use at government organizations in Bahrain, then the projects where I learned the most. Each one opens with its demo, its screens or how it’s wired."
        />

        <div className="mt-10 md:mt-16">
          <Exhibition projects={FEATURED} onOpen={select} />
        </div>

        {/* The smaller projects live on GitHub, not here: the page is for the
            work worth a reader's time, and the rest is one click away. */}
        <Reveal delay={0.05} className="mt-20 block md:mt-28">
          <a
            href="https://github.com/Alasmawi"
            target="_blank"
            rel="noreferrer"
            className="group flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-t border-bone/15 pt-6"
          >
            <span>
              <span className="label block text-text-muted">Everything else</span>
              <span className="display-sm mt-3 flex items-center gap-3 text-[30px] transition-colors group-hover:text-accent-bright sm:text-[44px]">
                <GithubMark size={28} />
                github.com/Alasmawi
              </span>
            </span>
            <span className="max-w-[44ch] text-[15px] leading-relaxed text-text-primary/70">
              {GITHUB_NOTE}
            </span>
          </a>
        </Reveal>
      </div>

      <ProjectModal project={openProjectData} onClose={closeModal} />
    </section>
  );
}
