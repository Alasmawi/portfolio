import { useCallback, useEffect, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import Reveal from './ui/Reveal';
import SectionHeader, { FRAME, SECTION_PAD, SECTION_Y } from './ui/SectionHeader';
import Exhibition from '../showcase/Exhibition';
import RingGallery from './ui/RingGallery';
import ScreenGallery from './ui/ScreenGallery';
import HardwareStrip from './ui/HardwareStrip';
import K9Architecture from './ui/K9Architecture';
import BayyanArchitecture from './ui/BayyanArchitecture';
import CosmicReveal from './ui/CosmicReveal';
import Fold from './ui/Fold';
import Lines from './ui/Lines';
import LoadImg from './ui/LoadImg';
import { FEATURED, PROJECTS } from '../data/projects';
import { OPEN_PROJECT_EVENT, openProject, projectIdFromPath, projectPath } from '../lib/openProject';

const ARCHITECTURE = { k9: K9Architecture, bayyan: BayyanArchitecture };

const GITHUB_NOTE =
  'Smaller projects, including a web server, a Unix shell and a ray tracer.';

// One reserved box for every kind of preview media, so switching project can't
// move what is underneath it. A fixed height, not max-h: the previews are
// screen recordings at a dozen aspect ratios, and object-contain letterboxes
// the odd one out rather than moving the title and description below.
const MEDIA_WELL =
  'relative flex h-[248px] w-full items-center justify-center rounded-lg bg-white/[0.03] ' +
  'shadow-[inset_0_0_0_1px_rgba(239,233,221,0.09)] sm:h-[320px] md:h-[400px]';

function PreviewVideo({ src, poster, label, playing }) {
  const ref = useRef(null);
  const [shows, setShows] = useState(false); // a frame of the recording is up
  const [waiting, setWaiting] = useState(playing);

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
    // Refused (low power mode): the poster stands, with no scan. A superseded
    // play() rejects with an AbortError, and the newer one carries on.
    if (playPromise) playPromise.catch((e) => e.name !== 'AbortError' && setWaiting(false));
    return undefined;
  }, [src, playing]);

  return (
    <>
      {/* The poster is an image of its own under the video, because a video
          never says when its poster has arrived. Skeleton, then the still with
          a scan over it while the recording buffers, then the recording. */}
      <LoadImg src={poster} alt="" className="absolute inset-0 h-full w-full object-contain" />
      {waiting && <span className="scan absolute inset-0" aria-hidden="true" />}
      <video
        ref={ref}
        aria-label={label}
        className={`relative h-full w-full object-contain ${shows ? 'opacity-100' : 'opacity-0'}`}
        onPlaying={() => {
          setShows(true);
          setWaiting(false);
        }}
        onWaiting={() => setWaiting(true)}
        onError={() => setWaiting(false)}
        loop
        muted
        playsInline
        preload="none"
      />
    </>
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
              className={`min-h-11 rounded-none px-4 text-[15px] font-medium transition-colors ${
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

// The project, opened: name first, then what it is, what it showed, and the
// thing itself. CosmicReveal draws the ground under it.
function ProjectDetail({ project }) {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-[14vh] sm:px-8 lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.25fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12 lg:gap-y-7 lg:pt-[10vh]">
      <div className="min-w-0">
        <div className="overflow-hidden pt-1">
          <h2 className="reveal-rise display text-[clamp(52px,16vw,84px)] lg:text-[clamp(56px,6vw,96px)]">{project.name}</h2>
        </div>
        <div className="reveal-item" style={{ '--i': 1 }}>
          <p className="mt-3 text-[15px] text-accent-body">{project.context ?? project.tagline}</p>
          <p className="mt-4 text-[17px] leading-relaxed text-text-primary">{project.summary ?? project.description}</p>
        </div>

        {project.proof?.length > 0 && (
          <ul className="reveal-item mt-5 space-y-1 border-l-4 border-[#B0122B] pl-4 text-[16px] font-semibold text-text-primary" style={{ '--i': 2 }}>
            {project.proof.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}

        {(project.githubUrl || project.liveUrl) && (
          <div className="reveal-item mt-6 flex flex-wrap gap-3" style={{ '--i': 3 }}>
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                Visit the site
              </a>
            )}
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="btn btn-ghost glass-control">
                Source on GitHub
              </a>
            )}
          </div>
        )}
      </div>

      <div className="reveal-item mt-8 min-w-0 lg:row-span-2 lg:mt-0" style={{ '--i': 4 }}>
        <PreviewMedia project={project} playing />
      </div>

      <div className="reveal-item mt-7 min-w-0 lg:mt-0" style={{ '--i': 5 }}>
        <p className="text-[15px] leading-relaxed text-text-muted">
          Built with {project.tags.join(', ')}.{project.private && ' The code is private.'}
        </p>
        {project.notice && <p className="mt-3 text-[15px] leading-relaxed text-text-muted">{project.notice}</p>}
        {project.summary && project.description && (
          <Fold more="Read the full story" less="Show less" className="mt-3 border-t border-bone/15 pt-2">
            <p className="py-3 text-[16px] leading-relaxed text-text-primary/85"><Lines>{project.description}</Lines></p>
          </Fold>
        )}
      </div>
    </div>
  );
}

export default function ProjectBrowser() {
  // The address decides what is open, so Back, Forward and a shared link all
  // work: /projects/<id> is that project, anything else is the page.
  const known = (id) => (PROJECTS.some((p) => p.id === id) ? id : null);
  const [view, setView] = useState(() => ({ id: known(projectIdFromPath()), origin: null }));
  const project = view.id ? PROJECTS.find((p) => p.id === view.id) : null;

  const open = useCallback((id, origin) => {
    window.history.pushState({ fromPage: true }, '', projectPath(id));
    setView({ id, origin });
  }, []);

  const close = useCallback(() => {
    // Opened from the page: the page is one step back. Arrived on the link:
    // there is nothing behind it, so the address becomes the page's.
    if (window.history.state?.fromPage) window.history.back();
    else {
      window.history.replaceState(null, '', '/#projects');
      setView((v) => ({ ...v, id: null }));
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const id = projectIdFromPath();
      setView((v) => ({ id: PROJECTS.some((p) => p.id === id) ? id : null, origin: v.origin }));
    };
    const onOpen = (e) => {
      const { id, origin } = e.detail ?? {};
      if (PROJECTS.some((p) => p.id === id)) open(id, origin);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
    };
  }, [open]);

  return (
    <section id="projects" className={`relative ${SECTION_Y} ${SECTION_PAD}`}>
      <div className={FRAME}>
        <SectionHeader
          title="Projects"
          lead="Two systems built for government, and three projects of my own."
        />

        <div className="mt-10 md:mt-16">
          <Exhibition projects={FEATURED} onOpen={openProject} />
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
                github.com/Alasmawi
              </span>
            </span>
            <span className="max-w-[44ch] text-[16px] leading-relaxed text-text-primary/70">
              {GITHUB_NOTE}
            </span>
          </a>
        </Reveal>
      </div>

      <CosmicReveal item={project} origin={view.origin} onClose={close}>
        {(p) => <ProjectDetail key={p.id} project={p} />}
      </CosmicReveal>
    </section>
  );
}
