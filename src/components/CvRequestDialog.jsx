import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { EMAIL } from '../data/navLinks';
import { CV_HASH, onCvRequest } from '../lib/cvRequest';

// The CV isn't a download. A visitor leaves their name, email and company; I
// get an email with an Approve link, and the CV goes to them only once I press
// it (api/cv-request.js, api/cv-approve.js).
//
// Until the API is configured on Vercel it answers 503, and the dialog hands a
// prefilled email to the visitor's mail app instead, so the button never dead-ends.

function mailtoFor(d) {
  const body = [
    'Hi Abdulla,',
    '',
    'Could you send me your CV?',
    '',
    `Name: ${d.name}`,
    `Company: ${d.company}`,
  ].join('\n');
  return `mailto:${EMAIL}?subject=${encodeURIComponent('CV request')}&body=${encodeURIComponent(body)}`;
}

export default function CvRequestDialog() {
  const ref = useRef(null);
  // idle | sending | sent | error | handed-off
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');

  const show = useCallback(() => {
    const el = ref.current;
    if (!el || el.open) return;
    setState((s) => (s === 'sending' ? s : 'idle'));
    setError('');
    el.showModal();
    document.body.style.overflow = 'hidden'; // the page behind stays still
    // With a mouse, start in the first field. On a phone that would throw the
    // keyboard over the sheet before it has been read.
    if (window.matchMedia('(pointer: fine)').matches) el.querySelector('input')?.focus();
    else el.querySelector('h2')?.focus();
  }, []);

  // Closing always goes through the dialog's own close, whichever way it was
  // asked for: the button, Escape, the backdrop or the browser's Back.
  const close = useCallback(() => ref.current?.close(), []);
  const onClosed = useCallback(() => {
    document.body.style.overflow = '';
    if (window.location.hash !== CV_HASH) return; // Back closed it
    if (window.history.state?.cv) window.history.back();
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    // The open sheet has its own step in the history, so Back closes it.
    const off = onCvRequest(() => {
      if (window.location.hash !== CV_HASH) window.history.pushState({ cv: true }, '', CV_HASH);
      show();
    });
    // /cv redirects to /#cv; open on arrival, and whenever #cv is reached on a
    // page that's already open (a pasted link, Forward).
    const follow = () => {
      if (window.location.hash === CV_HASH) show();
      else close();
    };
    if (window.location.hash === CV_HASH) show();
    window.addEventListener('popstate', follow);
    window.addEventListener('hashchange', follow);
    return () => {
      off();
      window.removeEventListener('popstate', follow);
      window.removeEventListener('hashchange', follow);
    };
  }, [show, close]);

  const submit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const draft = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      company: f.company.value.trim(),
      website: f.website.value,
    };
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/cv-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        f.reset();
        setState('sent');
        return;
      }
      if (data.fallback === 'mailto' || res.status === 404) {
        window.location.href = mailtoFor(draft);
        setState('handed-off');
        return;
      }
      setError(data.error || 'Something went wrong. Please try again.');
      setState('error');
    } catch {
      window.location.href = mailtoFor(draft);
      setState('handed-off');
    }
  };

  const sending = state === 'sending';

  return (
    // A sheet from the bottom edge on a phone, a centred box from `sm` up.
    // The form stays mounted, so what was typed survives closing it.
    <dialog
      ref={ref}
      aria-labelledby="cv-title"
      onClick={(e) => e.target === ref.current && close()}
      onClose={onClosed}
      className="mx-0 mb-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain border-t border-bone/15 bg-ink p-0 text-bone backdrop:bg-black/70 sm:m-auto sm:w-[480px] sm:border"
    >
      <div className="relative p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] sm:p-8">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 grid h-12 w-12 place-items-center text-bone/80 hover:text-bone">
          <X size={20} aria-hidden="true" />
        </button>

        <h2 id="cv-title" tabIndex={-1} className="display-sm pr-12 text-[34px] outline-none">
          {state === 'sent' ? 'Request sent' : 'Request my CV'}
        </h2>

        {state === 'sent' ? (
          <div className="mt-4" role="status">
            <p className="text-[16px] leading-relaxed text-text-primary/85">
              Thanks. I’ll look it over and email you the current CV, usually within a day.
            </p>
            <button type="button" onClick={close} className="btn btn-primary btn-block mt-6">
              Done
            </button>
          </div>
        ) : state === 'handed-off' ? (
          <div className="mt-4" role="status">
            <p className="text-[16px] leading-relaxed text-text-primary/85">
              Your mail app should have opened with the request written out. If it didn’t, email{' '}
              <a href={`mailto:${EMAIL}`} className="underline underline-offset-4">
                {EMAIL}
              </a>{' '}
              and I’ll send it over.
            </p>
            <button type="button" onClick={close} className="btn btn-primary btn-block mt-6">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 grid gap-4">
            <p className="text-[16px] leading-relaxed text-text-primary/80">I’ll email it to you myself, usually within a day.</p>
            <div className="field">
              <label htmlFor="cv-email">Email</label>
              <input id="cv-email" name="email" type="email" inputMode="email" required autoComplete="email" className="input" />
            </div>
            <div className="field">
              <label htmlFor="cv-name">Name</label>
              <input id="cv-name" name="name" required autoComplete="name" className="input" />
            </div>
            <div className="field">
              <label htmlFor="cv-company">Company or organisation</label>
              <input id="cv-company" name="company" required autoComplete="organization" className="input" />
            </div>
            {/* Honeypot: hidden from people and screen readers. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

            {error && (
              <p role="alert" className="text-[15px] text-accent-bright">
                {error}
              </p>
            )}

            <button type="submit" disabled={sending} className="btn btn-primary btn-block mt-1 disabled:opacity-70">
              {sending ? 'Sending…' : 'Request CV'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
