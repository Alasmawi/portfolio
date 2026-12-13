import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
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
    d.role && `Role: ${d.role}`,
    d.note && `\n${d.note}`,
  ]
    .filter(Boolean)
    .join('\n');
  return `mailto:${EMAIL}?subject=${encodeURIComponent('CV request')}&body=${encodeURIComponent(body)}`;
}

export default function CvRequestDialog() {
  const ref = useRef(null);
  // idle | sending | sent | error | handed-off
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');

  const open = useCallback(() => {
    setState((s) => (s === 'sent' ? s : 'idle'));
    setError('');
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const close = useCallback(() => {
    ref.current?.close();
    if (window.location.hash === CV_HASH) history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    const off = onCvRequest(open);
    // /cv redirects to /#cv; open on arrival, and when #cv is reached on a page
    // that's already open (a pasted link, the back button).
    const fromHash = () => {
      if (window.location.hash === CV_HASH) open();
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => {
      off();
      window.removeEventListener('hashchange', fromHash);
    };
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const draft = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      company: f.company.value.trim(),
      role: f.role.value.trim(),
      note: f.note.value.trim(),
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
    <dialog
      ref={ref}
      aria-labelledby="cv-title"
      onClick={(e) => e.target === ref.current && close()}
      onClose={close}
      className="m-auto w-[min(560px,calc(100vw-24px))] border border-bone/15 bg-ink p-0 text-bone backdrop:bg-black/70"
    >
      <div className="relative p-6 sm:p-8">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid h-11 w-11 place-items-center text-bone/70 hover:text-bone">
          <X size={18} />
        </button>

        <p className="label text-text-muted">Curriculum vitae</p>
        <h2 id="cv-title" className="display-sm mt-2 text-[34px]">
          Request my CV
        </h2>

        {state === 'sent' ? (
          <div className="mt-6" role="status">
            <p className="flex items-start gap-3 text-[15.5px] leading-relaxed">
              <Check size={18} className="mt-1 shrink-0 text-accent-body" aria-hidden="true" />
              Thanks. Your request is with me, and the current CV will reach your inbox once I’ve looked it over,
              usually within a day.
            </p>
            <button type="button" onClick={close} className="btn btn-primary mt-7">
              Done
            </button>
          </div>
        ) : state === 'handed-off' ? (
          <div className="mt-6" role="status">
            <p className="text-[15.5px] leading-relaxed text-text-primary/85">
              Your mail app should have opened with the request written out. If it didn’t, email{' '}
              <a href={`mailto:${EMAIL}`} className="underline underline-offset-4">
                {EMAIL}
              </a>{' '}
              and I’ll send it over.
            </p>
            <button type="button" onClick={close} className="btn btn-primary mt-7">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 grid gap-4" noValidate={false}>
            <p className="text-[15px] leading-relaxed text-text-primary/75">
              I send the current version myself, so leave your details and it will come to your inbox.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="field">
                <label htmlFor="cv-name">Name</label>
                <input id="cv-name" name="name" required autoComplete="name" autoFocus className="input" />
              </div>
              <div className="field">
                <label htmlFor="cv-email">Work email</label>
                <input id="cv-email" name="email" type="email" required autoComplete="email" className="input" />
              </div>
              <div className="field">
                <label htmlFor="cv-company">Company</label>
                <input id="cv-company" name="company" required autoComplete="organization" className="input" />
              </div>
              <div className="field">
                <label htmlFor="cv-role">
                  Role <span className="normal-case tracking-normal opacity-60">(optional)</span>
                </label>
                <input id="cv-role" name="role" className="input" placeholder="The position you’re hiring for" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="cv-note">
                Note <span className="normal-case tracking-normal opacity-60">(optional)</span>
              </label>
              <textarea id="cv-note" name="note" rows={3} className="input" />
            </div>
            {/* Honeypot: hidden from people and screen readers. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

            {error && (
              <p role="alert" className="text-[14px] text-accent-bright">
                {error}
              </p>
            )}

            <button type="submit" disabled={sending} className="btn btn-primary btn-block mt-1 disabled:opacity-70">
              {sending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {sending ? 'Sending' : 'Send request'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
