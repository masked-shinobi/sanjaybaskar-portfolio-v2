# Sanjay Baskar portfolio — web frontend

## Local setup

Use Node.js 22.22.2 or a newer compatible LTS (Node 24 was used for the Stage 9 build). From the repository root:

```sh
cd apps/web
npm ci --workspaces=false
npm test
npm run build
npm run start
```

For development use `npm run dev`. Copy `.env.example` to `.env.local` and enter your existing Sanity **Viewer** token locally. The server reads `SANITY_READ_TOKEN`; never prefix it with `NEXT_PUBLIC_`, commit it, or paste it into chat. Without a credential or if the CMS is temporarily unavailable, the site serves the checked-in published snapshot. Each authenticated page request fetches the current published documents without caching. No re-seeding is required.

The HTML preview at `public/portfolio.html` also opens directly from disk, with its adjacent fonts and favicon. On the hosted site that path redirects to `/` to avoid competing copies.

## Stage 9: SEO and security

- Homepage → SEO overrides Site settings → SEO on a field-by-field basis. Missing values fall back to the checked-in title and description; the matching Open Graph and Twitter fields and ProfilePage/Person JSON-LD are server-rendered. Add a real SEO image later in Studio; absent images are intentionally omitted.
- Canonical origin is intentionally fixed to `https://sanjaybaskar.me/`. Sitemap, robots and canonical metadata agree. If the domain changes, update all three together. There are no individual project URLs yet; do not add imaginary pages to the sitemap.
- The first-paint hero has server-rendered text. The existing interaction engine still renders the full sections in the browser.
- The query is published-only, uses an explicit projection, and excludes grades. A public Sanity dataset is not a private data store: hiding CGPA in the website does not make the stored value private.
- CSP hashes the final inline scripts after data insertion; CMS text is escaped. Inline styles must remain permitted for the optical filters and animations; Trusted Types are not enforced in this pass because the existing SVG renderer uses HTML insertion. Other headers block framing and restrict browser device permissions. HSTS is added in Vercel production; preview responses carry noindex.
- The updated homepage uses local Roboto (400 and 700) for Material mode and the existing Bricolage Grotesque as the contact-heading fallback when Outfit is not installed. Roboto is vendored under SIL OFL 1.1 (see `public/fonts/roboto/OFL.txt`); the font policy stays same-origin. All three Google Fonts subsets are vendored from Fontsource's `@fontsource-variable/bricolage-grotesque@5.3.1` (font v9) under SIL OFL 1.1; see `public/fonts/bricolage-v9/OFL.txt`. Latin is preloaded and versioned assets are cached for a year. This removes the third-party font stylesheet request.
- No new runtime dependencies; no changes to the Sanity schema or documents.

## Vercel deployment (next stage)

1. In Vercel import the GitHub repository `masked-shinobi/sanjaybaskar-portfolio-v2`.
2. Select **Next.js** and set **Root Directory** to `apps/web` (not repository root or `apps/studio`). The web app intentionally has its own lockfile.
3. Choose Node.js 24.x (or compatible supported LTS). Install command: `npm ci --workspaces=false`. Build command: `npm run build`. Leave output directory at its Next.js default. These commands are provided by `vercel.json`.
4. Add the existing read-only `SANITY_READ_TOKEN` to the Vercel project environment variables for Production and, if you want live content in previews, Preview. Do not add write/deploy tokens. No frontend CORS change is needed for server-side querying.
5. Deploy a preview first; verify the checks below. Connect the custom domain only after approval and use Vercel's domain-specific DNS instructions. Do not change the live domain DNS prematurely.
6. After the custom domain is serving the new production build over HTTPS, verify the canonical URL, sitemap, robots, headers and published SEO update. Then submit the sitemap in Google Search Console if desired. Content enrichment comes after deployment.

## Verification

- `npm test`: metadata fallbacks, SEO precedence, script injection escaping, CSP hashes, published projection, fresh CMS reads, fallback behavior, sitemap.
- `npm run build` and `npm audit --omit=dev --workspaces=false`.
- Run the production server, visit `/`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, and check that `/portfolio.html` redirects. Check the browser console for CSP errors, and verify the font loads from the same origin.
- In Studio, optionally set a temporary Homepage SEO title and publish, refresh the frontend, check page source, then restore the original value. Do not alter any content solely for testing without owner approval.
- Recheck wallpaper, refraction, dock, project filters, all three design themes and saved preferences. Run Lighthouse on the deployed production URL; local measurements do not certify deployed performance or real-device graphics quality.

### Optional optical refraction regression test

The Clear glass preference controls all glass surfaces through one CSS mode. SVG displacement remains attached during scrolling and dragging; lower graphics tiers reduce map sampling resolution without changing the optical strength or switching refraction off. Shared filters are cached by geometry, prewarmed near the viewport, and swapped only after their replacement is ready. To check actual SVG maps, every surface, active scrolling, pointer/keyboard/touch switch behavior, and CSP in Chromium, run the production server, then in a separate terminal in `apps/web`:

```sh
npm install --no-save --package-lock=false --workspaces=false playwright-core@1.66.0
npx playwright-core install chromium
node test/refraction.browser.mjs
```

The browser test uses both real scroll samples and synthetic slow animation frames in fresh desktop/mobile contexts. This optional test-only dependency is not part of the production installation. Set `GLASS_TEST_URL` if testing a different port or deployment.


## Hidden Studio shortcut (admin access)

- On the public homepage, tap/click the large name ten times consecutively (each tap within three seconds of the previous tap). On a keyboard, focus the heading and press Enter or Space ten times. The existing h1 stays intact for SEO. The modal uses a native dialog, masked numeric input and an on-screen keypad; the sixth digit submits the PIN. Escape or Close dismisses it. No admin link is added to the navigation.
- This is an optional **convenience shortcut**, not an authentication or authorization mechanism. The Studio is independently protected by Vercel and Sanity sign-in; keep those protections in place. The direct Studio URL still works without the shortcut. The PIN is not a password for Sanity.
- The `production` dataset is public. The **Admin access** singleton stores only a randomized RSA-OAEP/SHA-256 encrypted PIN, never a plaintext six-digit value or a guessable bare hash. Studio encrypts using a browser-visible public key; the matching private key must be held only by the server. No PIN, private key or encrypted configuration is projected into the portfolio HTML. The server queries only the published `adminAccess` document on demand, verifies the PIN, then returns a fixed Studio URL. It fails closed without the key, a published encrypted PIN or enabled access.
- Deploy both apps from the same reviewed commit after configuring a fresh 2048-bit RSA key pair in their respective Vercel projects. The JWK format must be JSON (not PEM). Put the **private JWK** in the web project's sensitive, server-only `ADMIN_ACCESS_PRIVATE_KEY` variable (Production). Put only the matching **public JWK** in the Studio project's `SANITY_STUDIO_ADMIN_ACCESS_PUBLIC_KEY` variable (Production). Never put the private JWK in a `SANITY_STUDIO_` or `NEXT_PUBLIC_` variable, repo, chat, CMS document or deployment log. If you need preview testing, configure an independent pair and test dataset/configuration; do not reuse production secrets. Generate a pair using Node's `generateKeyPairSync('rsa', {modulusLength:2048, publicKeyEncoding:{format:'jwk'}, privateKeyEncoding:{format:'jwk'}})` and transfer via your secure environment-variable workflow. Do not print the private key. Both apps must be redeployed after adding environment variables.
- When both are deployed, sign in directly at `https://sanjaybaskar-portfolio-studio.vercel.app/`. Open **Admin access**, enter and confirm your preferred six digits, click **Set encrypted passcode**, toggle **Enable hidden Studio shortcut**, then **Publish**. No default PIN is seeded. The fixed-ID singleton is created on first publish. To rotate, repeat the input steps and publish; to disable, switch off and publish. If encryption keys are replaced, reconfigure both deployments, then enter and publish a new PIN. Never manually patch a plaintext PIN into Sanity.
- The same-origin POST is uncached, limits body size and accepts only six ASCII digits. Five attempts per IP per five-minute window are allowed by an in-process best-effort throttle; Vercel's separate instances can have independent counters. For a robust distributed rate limit, configure a Vercel Firewall rate-limit rule for **POST `/api/admin-access`** (e.g. five requests per IP per five minutes, subject to the plan's support). This is not a substitute for Sanity sign-in, which remains the actual security boundary. No credentials or PIN values are logged by the application. Do not disable Vercel protection for testing.
- Run `npm test` in `apps/web` from the complete repository to test real browser-side crypto interoperability, wrong and correct PINs, fail-closed cases, cross-origin requests, cache controls, rate limiting and public projection exclusions. Run the ordinary web and Studio builds. For a standalone browser check using an ephemeral key pair and simulated Studio destination, run `python -m pip install playwright`, `python -m playwright install chromium`, then `python test/admin-access.browser.py` from `apps/web`. Set `CHROMIUM_PATH` if using a system Chromium. Verify the actual deployed browser UI after both environments are configured; use a test PIN only in a test environment.

## Homepage design integration

The updated template retains the published-only Sanity endpoint, fallback snapshot, server-rendered SEO and existing admin-access route. Liquid Glass, Google-inspired Material and Windows-inspired Fluent modes, dark mode and the custom palette are browser-local preferences; they do not write to Sanity. All three themes use native scrolling; optical map preparation pauses outside Liquid Glass. The hidden ten-click PIN dialog inherits the chosen theme, light/dark setting and accent; it still uses the same server-side PIN verification and fixed Studio redirect.

Run `npm test` for unit regressions. With Python Playwright and Chromium installed, run `CHROMIUM_PATH=/path/to/chromium python test/homepage.browser.py` from this directory for the local CMS-rendered theme, PIN dialog and CSP smoke check. The fixture uses snapshot content and no live credentials.
