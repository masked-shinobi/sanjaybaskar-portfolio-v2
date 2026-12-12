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
- The same Bricolage Grotesque optical-size and weight variable font is served locally. All three Google Fonts subsets are vendored from Fontsource's `@fontsource-variable/bricolage-grotesque@5.3.1` (font v9) under SIL OFL 1.1; see `public/fonts/bricolage-v9/OFL.txt`. Latin is preloaded and versioned assets are cached for a year. This removes the third-party font stylesheet request.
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
- Recheck wallpaper, refraction, dock, project filters and readiness notification. Run Lighthouse on the deployed production URL; local measurements do not certify deployed performance or real-device graphics quality.

### Optional optical refraction regression test

The Clear glass preference controls all glass surfaces through one CSS mode. SVG displacement remains attached during scrolling and dragging; lower graphics tiers reduce map sampling resolution without changing the optical strength or switching refraction off. Shared filters are cached by geometry, prewarmed near the viewport, and swapped only after their replacement is ready. To check actual SVG maps, every surface, active scrolling, pointer/keyboard/touch switch behavior, and CSP in Chromium, run the production server, then in a separate terminal in `apps/web`:

```sh
npm install --no-save --package-lock=false --workspaces=false playwright-core@1.66.0
npx playwright-core install chromium
node test/refraction.browser.mjs
```

The browser test uses both real scroll samples and synthetic slow animation frames in fresh desktop/mobile contexts. This optional test-only dependency is not part of the production installation. Set `GLASS_TEST_URL` if testing a different port or deployment.
