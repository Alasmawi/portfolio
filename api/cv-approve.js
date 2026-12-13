// GET  /api/cv-approve?t=TOKEN  shows who asked, with a Send button
// POST /api/cv-approve          sends the CV to them
//
// The email link only opens the confirmation page. Mail scanners (Outlook,
// Gmail, corporate gateways) open links in emails on their own, so a link that
// sent the CV on GET would send it to everyone the moment the email arrived.
// The send happens on the POST from the button, which only a person presses.
import { config, escapeHtml, page, sendEmail, verify } from './_lib/cv.js';

const FILE_NAME = 'Abdulla_Alasmawi_CV.pdf';

function expired() {
  return page(
    'Link expired',
    `<p class="label">CV request</p><h1>This link has expired or isn’t valid.</h1>
     <p class="muted">Approve links last two weeks. Reply to the person directly from the request email instead.</p>`,
    410
  );
}

export async function GET(request) {
  const cfg = config();
  if (!cfg.ready) return page('Not configured', '<h1>CV requests aren’t configured yet.</h1>', 503);
  const token = new URL(request.url).searchParams.get('t');
  const req = verify(token, cfg.secret);
  if (!req) return expired();

  const e = Object.fromEntries(Object.entries(req).map(([k, v]) => [k, escapeHtml(v)]));
  const when = new Date(req.at).toUTCString().replace(/:\d\d GMT$/, ' UTC');
  return page(
    `Send CV to ${req.name}?`,
    `<p class="label">CV request · ${escapeHtml(when)}</p>
     <h1>Send your CV to ${e.name}?</h1>
     <dl>
       <dt>Email</dt><dd>${e.email}</dd>
       <dt>Company</dt><dd>${e.company}</dd>
       ${e.role ? `<dt>Role</dt><dd>${e.role}</dd>` : ''}
     </dl>
     ${e.note ? `<p class="note">${e.note}</p>` : ''}
     <form method="post" action="/api/cv-approve">
       <input type="hidden" name="t" value="${escapeHtml(token)}">
       <div class="row">
         <button type="submit" name="action" value="send">Send CV</button>
         <button type="submit" name="action" value="decline" class="ghost">Decline politely</button>
       </div>
     </form>
     <p class="muted">Closing this page sends nothing.</p>`
  );
}

export async function POST(request) {
  const cfg = config();
  if (!cfg.ready) return page('Not configured', '<h1>CV requests aren’t configured yet.</h1>', 503);
  const form = await request.formData().catch(() => null);
  const req = verify(form?.get('t'), cfg.secret);
  if (!req) return expired();
  const action = form.get('action');
  const name = escapeHtml(req.name);

  try {
    if (action === 'decline') {
      await sendEmail(cfg, {
        to: req.email,
        reply_to: cfg.owner,
        subject: 'Your CV request',
        text: `Hi ${req.name},\n\nThanks for your interest. I'm not able to share my CV for this request, but you're welcome to reach me on LinkedIn: https://linkedin.com/in/alasmawi\n\nAbdulla Alasmawi`,
      });
      return page('Declined', `<p class="label">CV request</p><h1>Declined. ${name} has been sent a short, polite note.</h1>`);
    }

    // Fetched at send time, so replacing the file at CV_FILE_URL updates
    // every CV sent from then on.
    const file = await fetch(cfg.fileUrl);
    if (!file.ok) throw new Error(`CV file ${file.status}`);
    const content = Buffer.from(await file.arrayBuffer()).toString('base64');

    await sendEmail(cfg, {
      to: req.email,
      reply_to: cfg.owner,
      subject: 'CV, Abdulla Alasmawi',
      text: `Hi ${req.name},\n\nThanks for asking. My CV is attached. If it would help to talk through any of the work, reply to this email or find me at https://linkedin.com/in/alasmawi.\n\nAbdulla Alasmawi\nhttps://alasmawi.dev`,
      attachments: [{ filename: FILE_NAME, content }],
    });
  } catch (err) {
    console.error('cv-approve', err);
    return page('Not sent', `<p class="label">CV request</p><h1>That didn’t send.</h1><p class="muted">${escapeHtml(err.message)}</p>`, 502);
  }

  return page('Sent', `<p class="label">CV request</p><h1>Sent to ${name}.</h1><p class="muted">${escapeHtml(req.email)}</p>`);
}
