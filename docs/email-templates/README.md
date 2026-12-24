# Account emails (Firebase Authentication)

The "Wstęga" look for account emails, chosen by Kamil on 24.12.2026. This folder
replaces the older drafts in the app repo (`yovoice`, `docs/email-templates/`).

| Email | What Firebase lets us change | Value |
|---|---|---|
| Password reset | sender, subject, body | `YO Voice`, `Reset your YO Voice password`, `password-reset.html` |
| Email address verification | sender, subject | `YO Voice`, `Verify your email for YO Voice` |
| Email address change | sender, subject | `YO Voice`, `Your YO Voice sign-in email was changed` |
| Multi-factor enrollment | sender, subject | `YO Voice`, `Two-step verification was added to your YO Voice account` |

- The action URL is one setting for all of them: `https://yovoice.app/auth/action`.
- Change them by hand in Firebase Console → Authentication → Templates. The API
  refused this change on 27.08.2026 (`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`); do not
  retry it with a wider mask, which could overwrite the SMTP password.
- Do not touch "SMTP settings" there.
- Keep `%LINK%` and `%EMAIL%` exactly as written; Firebase fills them in.
- The images are served from `public/email/`. Emails already sent point at those
  addresses, so never rename, move or delete them.
- Firebase locks the body of the verification and email-change messages. Sending
  them in this look needs our own server; see `docs/STAN.md`.
