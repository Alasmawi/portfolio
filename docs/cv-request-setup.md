# CV requests: setup

The CV is not a public file. A visitor fills in the "Request my CV" dialog, I get
an email with their details, and the CV is sent only after I press **Send CV** on
the confirmation page that email links to.

```
Visitor ── form ──▶ /api/cv-request ── email ──▶ me (Review and send CV)
                          │                              │
                          └─ "request received" ─▶ visitor
                                                         ▼
                              /api/cv-approve (GET: confirmation page)
                                                         │ press Send CV
                                                         ▼
                              /api/cv-approve (POST) ── CV attached ──▶ visitor
```

Until the variables below are set, the API answers 503 and the dialog opens a
prefilled email in the visitor's mail app instead (the previous behaviour).

## 1. Resend

1. Create an account at resend.com and add the domain `alasmawi.dev`.
2. Add the DNS records Resend shows (SPF, DKIM) at the domain's DNS host, and
   wait for the domain to show **Verified**.
3. Create an API key with **Sending access** only.

## 2. Host the CV privately

Upload the current PDF somewhere with a direct-download URL that is not linked
anywhere on the site, for example a Vercel Blob store or a Dropbox link ending in
`?dl=1`. To update the CV later, replace the file at the same URL; every CV sent
from then on is the new one.

## 3. Vercel environment variables

Project → Settings → Environment Variables, scope **Production**:

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | the key from step 1 |
| `CV_FROM` | `Abdulla Alasmawi <cv@alasmawi.dev>` |
| `CV_OWNER_EMAIL` | the inbox that receives requests |
| `CV_SIGNING_SECRET` | output of `openssl rand -hex 32` |
| `CV_FILE_URL` | the private URL from step 2 |
| `SITE_URL` | `https://alasmawi.dev` |

Redeploy after saving.

## 4. Check it

1. Open alasmawi.dev, press **Request CV**, and submit with a second address of yours.
2. Confirm the request email arrives, and the second address gets "Your CV request".
3. Open **Review and send CV**, press **Send CV**, and confirm the PDF arrives attached.

## Notes

- Opening the link sends nothing. Email security scanners open links on their own,
  so the send only happens on the button press (a POST).
- Approve links expire after 14 days. There is no database, so pressing Send twice
  on the same link sends the CV twice.
- **Decline politely** sends a short note pointing to LinkedIn. Ignoring the email
  also declines, and sends nothing.
- Rotating `CV_SIGNING_SECRET` invalidates every outstanding approve link.
