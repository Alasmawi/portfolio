// Every "Request CV" button calls openCvRequest(). The dialog, mounted once in
// App, listens for the event, so no button needs to know where it lives.
const EVENT = 'cv-request:open';

export function openCvRequest(e) {
  e?.preventDefault?.();
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onCvRequest(handler) {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

// Buttons keep a real href so they still do something without JavaScript, and
// so /cv (redirected to /#cv) opens the dialog on arrival.
export const CV_HASH = '#cv';
