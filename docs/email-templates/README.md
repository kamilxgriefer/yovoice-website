# Account emails (Firebase Authentication)

The "Wstęga" look for account emails, chosen by Kamil on 24.12.2026. This folder
replaces the older drafts in the app repo (`yovoice`, `docs/email-templates/`).

## Status: not active yet (24.12.2026)

Firebase refused these values. Saving the password reset template by hand showed
"Email template updates are currently unavailable for this project. For assistance
with template changes, contact Firebase Support", and a new action URL did not
persist either. Do not keep retrying. A Firebase Support request was sent on
24.12.2026; wait for the reply. Next steps:
[`docs/deployment/account-emails-own-sending.md`](../deployment/account-emails-own-sending.md).

Settings before the attempt, still in place (use them to roll back later):

- Action URL: `https://yovoice-ec54a.firebaseapp.com/__/auth/action`.
- Sender name empty, from `noreply@yovoice.app`.
- Subjects: `Reset your password for %APP_NAME%`, `Verify your email for %APP_NAME%`,
  `Your sign-in email was changed for %APP_NAME%`. The multi-factor subject was not
  written down; note it before changing it.
- Password reset body: the Firebase default text.

## Values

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
- `public/email/sig-*.png` belong to Kamil's personal Gmail signature ("Dok"), not to
  a Firebase template. The same rule applies: never rename, move or delete them.
- Firebase locks the body of the verification and email-change messages. Sending
  them in this look needs our own server; see the plan linked above.
