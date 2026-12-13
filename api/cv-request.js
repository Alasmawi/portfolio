// POST /api/cv-request
//
// A visitor asks for the CV. Nothing is sent to them here: I get an email with
// their details and an Approve link, and the CV only goes out once I press it
// (see cv-approve.js). The visitor gets a short "request received" note so
// they know it landed.
import { TOKEN_TTL_DAYS, cleanRequest, config, escapeHtml, json, sendEmail, sign } from './_lib/cv.js';

export async function POST(request) {
  const cfg = config();
  // Not configured yet: the site falls back to a prefilled email.
  if (!cfg.ready) return json(503, { ok: false, fallback: 'mailto' });

  let input;
  try {
    input = await request.json();
  } catch {
    return json(400, { ok: false, error: 'Bad request.' });
  }
  // Honeypot: a field people never see. Bots fill it in; pretend it worked.
  if (input.website) return json(200, { ok: true });

  const { data, error } = cleanRequest(input);
  if (error) return json(422, { ok: false, error });

  const token = sign({ ...data, at: Date.now(), exp: Date.now() + TOKEN_TTL_DAYS * 864e5 }, cfg.secret);
  const approveUrl = `${cfg.site}/api/cv-approve?t=${encodeURIComponent(token)}`;
  const e = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, escapeHtml(v)]));

  try {
    await sendEmail(cfg, {
      to: cfg.owner,
      reply_to: data.email,
      subject: `CV request: ${data.name}, ${data.company}`,
      text: [
        `${data.name} (${data.email}) asked for your CV.`,
        `Company: ${data.company}`,
        data.role && `Role: ${data.role}`,
        data.note && `\nNote:\n${data.note}`,
        `\nReview and approve: ${approveUrl}`,
        `\nIgnore this email to decline. The link expires in ${TOKEN_TTL_DAYS} days.`,
      ]
        .filter(Boolean)
        .join('\n'),
      html: `<div style="font:15px/1.5 system-ui,sans-serif;color:#0e0f12">
        <p><strong>${e.name}</strong> (${e.email}) asked for your CV.</p>
        <table style="border-collapse:collapse">
          <tr><td style="color:#666;padding:2px 16px 2px 0">Company</td><td>${e.company}</td></tr>
          ${e.role ? `<tr><td style="color:#666;padding:2px 16px 2px 0">Role</td><td>${e.role}</td></tr>` : ''}
        </table>
        ${e.note ? `<p style="white-space:pre-wrap;border-left:2px solid #b0122b;padding-left:10px">${e.note}</p>` : ''}
        <p style="margin:24px 0"><a href="${approveUrl}" style="background:#0e0f12;color:#efe9dd;padding:12px 18px;text-decoration:none;font-weight:600">Review and send CV</a></p>
        <p style="color:#666;font-size:13px">Ignore this email to decline. The link opens a confirmation page; nothing is sent until you press Send there. It expires in ${TOKEN_TTL_DAYS} days.</p>
      </div>`,
    });

    // Best effort: the visitor's acknowledgement shouldn't fail the request.
    await sendEmail(cfg, {
      to: data.email,
      reply_to: cfg.owner,
      subject: 'Your CV request',
      text: `Hi ${data.name},\n\nThanks for asking for my CV. I've got your request and will send the current version to this address shortly.\n\nAbdulla Alasmawi\nalasmawi.dev`,
    }).catch(() => {});
  } catch (err) {
    console.error('cv-request', err);
    return json(502, { ok: false, error: 'Couldn’t send the request right now.', fallback: 'mailto' });
  }

  return json(200, { ok: true });
}
