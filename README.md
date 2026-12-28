# Sanjay Baskar — portfolio v2
Sanity-backed content foundation for a future custom Next.js portfolio with optical Liquid Glass refraction, fluid motion and responsive layouts. This change does not deploy or modify the existing website.

## Getting started
Use Node.js 22 or newer and npm. The project ID and dataset are public identifiers; they are not credentials.

```sh
npm ci
npm run typecheck
npm test
npm run verify:connection
npm run studio
```

Studio is normally available at http://localhost:3333. Sign in with your Sanity account. If prompted, add your local origin in Sanity Manage → API → CORS origins (allow credentials for Studio). Only trusted origins should have credentialed access.

## First content import (one-time)
All portfolio records are in `packages/content/src/seed-data.ts`; exact count is printed by the script. Missing photos, screenshots, résumé, credentials and URLs are optional and intentionally absent. There is no fake media.

**Option 1 — Sanity CLI (recommended, no token required in chat):**
```sh
npm run export:seed
cd apps/studio
npx sanity login
npx sanity dataset import ../../seed/portfolio.ndjson production --missing
```
Review the CLI project/dataset and authenticate as the owner. The `--missing` flag preserves existing documents. Once imported, log into Studio and verify the entries.

**Option 2 — local token:** copy `.env.example` to `.env`, set an editor/write-capable token locally, and run:
```sh
npm run seed                # dry run (no writes)
npm run seed -- --apply     # explicit transaction; createIfNotExists
```
Revoke temporary write tokens when done. Never commit or share tokens; do not put them in public frontend environment variables. Both methods are designed for initial content creation, not overwriting edits.

## Repository structure
- `apps/studio`: Sanity Studio schema, configuration and curated navigation.
- `packages/content`: typed content models, GROQ queries, published and draft clients, fallback helpers and seed data.
- `scripts`: verification, safe seeding, NDJSON generation and automated tests.
- `docs/architecture.md`: future frontend and editorial contract.

## Content editing
Homepage controls the headline, buttons and ordered featured projects. Site settings controls contact, SEO and section order/visibility. Create collections independently and use their display order and visibility fields. The article section starts disabled because no articles were supplied.

The frontend must respect the content contract and fallbacks. Preview client support is present; secure Next.js Draft Mode and click-to-edit live preview will be completed in the frontend phase. All published content is public; drafts are retrieved only with server-side credentials. Do not put private material in public documents or assets.

## Checks
```sh
npm run typecheck
npm test
npm run build
```

This PR contains only the backend and content architecture. The website, shaders, motion design, deployment and domain changes are deliberately out of scope.

This project showcases a personal portfolio.
