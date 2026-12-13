// Shared by the two CV functions. Files under api/_lib are not routes.
//
// The flow has no database. A request is packed into a signed token: the
// visitor's details plus an expiry, signed with CV_SIGNING_SECRET. The token
// rides in the Approve link of the email I receive, and the approve function
// trusts nothing that isn't inside a token it can verify.
//
// Environment (Vercel → Settings → Environment Variables):
//   RESEND_API_KEY     Resend API key (resend.com, free tier is plenty)
//   CV_FROM            Sender, e.g. "Abdulla Alasmawi <cv@alasmawi.dev>"; the
//                      domain must be verified in Resend
//   CV_OWNER_EMAIL     Where requests go for approval (my inbox)
//   CV_SIGNING_SECRET  Long random string: openssl rand -hex 32
//   CV_FILE_URL        Private direct-download URL of the current CV PDF
//                      (Vercel Blob, S3 presigned, or a Dropbox ?dl=1 link)
//   SITE_URL           https://alasmawi.dev (used to build the Approve link)
import { createHmac, timingSafeEqual } from 'node:crypto';

export const TOKEN_TTL_DAYS = 14;

export function config() {
  const env = process.env;
  const cfg = {
    resendKey: env.RESEND_API_KEY,
    from: env.CV_FROM,
    owner: env.CV_OWNER_EMAIL,
    secret: env.CV_SIGNING_SECRET,
    fileUrl: env.CV_FILE_URL,
    site: (env.SITE_URL || 'https://alasmawi.dev').replace(/\/$/, ''),
  };
  cfg.ready = Boolean(cfg.resendKey && cfg.from && cfg.owner && cfg.secret && cfg.fileUrl);
  return cfg;
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');

export function sign(payload, secret) {
  const body = b64url(JSON.stringify(payload));
  const mac = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
}

export function verify(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Trims, caps lengths, and rejects what can't be a real request. Returns
// { data } or { error }.
export function cleanRequest(input) {
  const take = (v, max) => String(v ?? '').trim().slice(0, max);
  const data = {
    name: take(input.name, 120),
    email: take(input.email, 200).toLowerCase(),
    company: take(input.company, 160),
    role: take(input.role, 160),
    note: take(input.note, 1000),
  };
  if (!data.name) return { error: 'Please add your name.' };
  if (!EMAIL_RE.test(data.email)) return { error: 'That email address doesn’t look right.' };
  if (!data.company) return { error: 'Please add your company or organization.' };
  return { data };
}

export async function sendEmail(cfg, message) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: cfg.from, ...message }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Resend ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

// A plain page in the site's colours, for the approve screens.
export function page(title, inner, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0f12;color:#efe9dd;
       font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;padding:24px}
  main{max-width:520px;width:100%}
  .label{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#a3a4ab}
  h1{font-size:28px;line-height:1.15;margin:.4em 0 .6em;font-weight:800}
  dl{display:grid;grid-template-columns:110px 1fr;gap:8px 16px;border-top:1px solid #2c2e35;padding-top:16px;margin:0 0 24px}
  dt{color:#a3a4ab;font-size:13px}dd{margin:0}
  .note{white-space:pre-wrap;border-left:2px solid #b0122b;padding-left:12px;margin:0 0 24px;color:#d6d0c4}
  .row{display:flex;gap:10px;flex-wrap:wrap}
  button,a.btn{min-height:48px;padding:0 20px;font:600 15px system-ui,sans-serif;cursor:pointer;
       border:1.5px solid #efe9dd;background:#efe9dd;color:#0e0f12;text-decoration:none;display:inline-flex;align-items:center}
  button.ghost{background:transparent;color:#efe9dd;border-color:rgba(239,233,221,.55)}
  p.muted{color:#a3a4ab;font-size:14px}
</style></head><body><main>${inner}</main></body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
