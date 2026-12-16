# Blog admin setup

## Current test deployment

The default build uses `https://piyustripathi.github.io/creatiobs`. The admin is at `https://piyustripathi.github.io/creatiobs/admin/`. The OAuth Worker must be redeployed after changing `CMS_ORIGIN` to `https://piyustripathi.github.io`. The GitHub OAuth callback is `https://creatiobs-cms-auth.creatiobs.workers.dev/callback`.

The build adds noindex to the GitHub Pages test site. When moving to Hostinger, set `SITE_URL` to the production URL for the build, update the CMS public media folder and Worker origin, and deploy the generated `dist` contents. Use the production sitemap in Search Console.

The website uses Decap CMS, GitHub and GitHub Pages. The admin is at `/admin/`. Login requires a GitHub account with write access to the repository. Publishing commits a Markdown article and any uploaded images to `main`. GitHub Actions builds the article HTML, Journal listing and sitemap and deploys them to Pages.

## One-time setup

1. Push these changes to `PiyusTripathi/creatiobs` on `main`. If using another repository or branch, update `admin/config.yml` and the workflow branch.
2. In GitHub repository Settings → Pages, set Source to GitHub Actions. Ensure Actions is enabled. Configure the custom domain in Pages if using `creatiobs.com`.
3. Create a Cloudflare account and deploy the included OAuth Worker. From the `oauth-worker` directory run `npx wrangler login` then `npx wrangler deploy`. Note the HTTPS Worker URL, for example `https://creatiobs-cms-auth.YOUR-SUBDOMAIN.workers.dev`.
4. In GitHub Settings → Developer settings → OAuth Apps, register a new OAuth app. Set Homepage URL to the actual site URL and Authorization callback URL to the Worker URL followed by `/callback`. Generate a client secret.
5. From `oauth-worker`, run `npx wrangler secret put GITHUB_CLIENT_ID` and `npx wrangler secret put GITHUB_CLIENT_SECRET`. Enter the corresponding values at the prompts. Keep the secret out of Git and browser code.
6. Set `CMS_ORIGIN` in `oauth-worker/wrangler.toml` to the exact site origin (for example `https://creatiobs.com`, without a path) and redeploy with `npx wrangler deploy`. Set `backend.base_url` in `admin/config.yml` to the Worker URL. Commit and push these configuration changes.
7. Give the client’s GitHub account write access to the repository via Settings → Collaborators. The GitHub OAuth app requests repository access. Review the access screen before authorizing. This access permits repository edits beyond blog posts, so only invite trusted editors. If that is too broad, use a separately scoped content repository or a managed CMS with restricted editor roles.
8. Open the live `/admin/` page, sign in with GitHub and authorize the OAuth app. Create an article in Journal Articles and publish. Check the Actions run and then open the new link in Journal. The admin only works after the above connection is configured.

The Worker and GitHub OAuth app must be configured in your own accounts. The Worker URL in the CMS config is a placeholder until step 6. If the site is served on another origin, update the Worker origin accordingly. For a project Pages URL, also adjust the canonical domain and CMS media paths to the actual deployment path before publishing.

## Writing and SEO

Enter a descriptive SEO title, search description, heading, category, author, date and article content. Upload a featured image and provide its description when using one. The filename is derived from the entry title and becomes the URL. Avoid changing it after publication because old links will break.

The build creates a public HTML page with a title, description, canonical URL and Article structured data, adds a Journal link and updates `sitemap.xml`. Verify the site in Google Search Console and submit `https://creatiobs.com/sitemap.xml` once. Google decides whether and when to index and rank pages. Original useful content and relevant links matter. There is no guaranteed position.

## Local preview

Install Node.js 22, run `npm ci` and `npm run build`. Serve the `dist` directory with a local static server. CMS login requires the deployed OAuth setup. Existing hand written articles remain in `blog/`; new CMS articles are stored in `content/articles/`.
