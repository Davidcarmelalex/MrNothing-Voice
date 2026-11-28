# Sign-in code emails

Templates are pasted by hand: the dashboard is the live copy, this folder is the source.

| File | Dashboard field (Auth, Email Templates) |
| --- | --- |
| `signup-code.html` | "Confirm signup" |
| `signin-code.html` | "Magic Link" |

The subject of both is `{{ .Token }} is your Twring code`.

The only template variable is `{{ .Token }}`. The logos load from `https://twring.com/email/` (the files live in `apps/site/email/`, published with the site).

Settings (Auth, SMTP and Providers):

- SMTP host, port, user and sender: the Twring sender set up for the project.
- Code length 6, expiry 600 seconds.
- Email rate limit: 120 an hour.

`preview-signup.png` and `preview-signin.png` show each email with the code `482913`.
