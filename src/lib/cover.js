// An open project covers the whole page. While it does, `data-project-open` is on
// <html> and the page's own space stops drawing (CosmicField listens for this).
export const COVER_EVENT = 'portfolio:cover';

export function setCovered(on) {
  if (on) document.documentElement.dataset.projectOpen = '';
  else delete document.documentElement.dataset.projectOpen;
  window.dispatchEvent(new Event(COVER_EVENT));
}
