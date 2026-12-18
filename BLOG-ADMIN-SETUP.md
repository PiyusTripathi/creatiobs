# Email login for Journal Admin

The Worker uses Google sign-in for approved email addresses. Editors need Google accounts and do not need GitHub accounts. A server-side GitHub token publishes articles and images to the repository.

## One-time setup

1. Create a Google Cloud project. Configure the OAuth consent screen for external users and create a Web application OAuth client. If the app is in testing, add each editor as a test user. Set the authorized redirect URI to `https://creatiobs-cms-auth.creatiobs.workers.dev/callback`. See https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid.
2. Create a GitHub fine-grained personal access token under your account with access only to `PiyusTripathi/creatiobs` and Contents read/write permission. Set an expiry and rotate it when needed.
3. In `oauth-worker/wrangler.toml`, add `ALLOWED_EMAILS` under `[vars]` with the approved Google email addresses separated by commas.
4. Run `npx wrangler deploy` from `oauth-worker`.
5. Set each Worker secret with `npx wrangler secret put NAME`, entering the value at the prompt. Names are `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_TOKEN` and `SESSION_SECRET`. Generate a random session secret of at least 32 characters. Keep secrets out of Git and chat.
6. Push the website changes to GitHub. Open `https://creatiobs-cms-auth.creatiobs.workers.dev/` and sign in with an approved Google account. The editor can publish, edit and delete articles. GitHub Actions builds the website after each change.

The prior Cloudflare Access and GitHub OAuth setup is no longer required. Remove old OAuth secrets when the new login works. If moving to Hostinger, configure a deployment pipeline for the generated `dist` directory and set `SITE_URL` to the production URL.
