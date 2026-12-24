// Opens a project from anywhere on the page: a card, an experience entry.
// ProjectBrowser listens for the event and owns the view; everyone else just
// names the project. The place it was opened from goes along, because the
// cloud grows out of that spot.
export const OPEN_PROJECT_EVENT = 'portfolio:open-project';

// Where on screen an event happened: the pointer, or for a key press (which
// reports 0,0) the middle of the control.
export function originOf(e) {
  if (e?.clientX || e?.clientY) return { x: e.clientX, y: e.clientY };
  const r = e?.currentTarget?.getBoundingClientRect?.();
  if (r?.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

export function openProject(id, e) {
  window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: { id, origin: originOf(e) } }));
}

// Each project has its own address, so one can be sent to someone.
export const projectPath = (id) => `/projects/${id}`;
export const projectIdFromPath = () => window.location.pathname.match(/^\/projects\/([\w-]+)\/?$/)?.[1] ?? null;
