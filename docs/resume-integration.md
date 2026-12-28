# Résumé library and Studio workflow

The existing portfolio remains the home page (Liquid Glass, Google and Windows themes). The hero and contact links open `#resumes`. Each published visible résumé has a stable hash link `#resume/<document-id>` and a text-selectable viewer at `/resume?id=<document-id>`.

## Manage in Studio
After deploying the updated Studio, select **Résumés → Résumés → Software Engineering**. Edit the headline, contact details, experience, projects, skills, research, certifications, photo or accent colour and click **Publish**. Changes appear when visitors next open or refresh the résumé. Lists use one item per line; `**bold**` emphasizes words. The four experience slots follow the supplied template; clearing all entries in a slot hides it. Create or duplicate a document for another role, give it a distinct name/headline, set its order, and publish it. Unpublish or switch off Show on portfolio to remove it from the public library.

The default résumé was imported from the supplied HTML, including the original portrait and the contact details/CGPA supplied in that file. The existing homepage CGPA visibility is unchanged. Review these fields and any old dates/claims before sharing. Since production is public, do not enter private contact information or secrets.

## Deployment and seeding
Deploy the monorepo Studio and web application through their existing Vercel projects. The new document type must be included in the Studio build; no new hosting or token is needed for public reads. The published document `resume-default` is already seeded in production. For recovery, the checked-in seed is used only if that exact document does not exist:

```sh
npm run seed -- --resume-only
npm run seed -- --resume-only --apply
```

The apply command requires SANITY_WRITE_TOKEN locally. Never put it in client code or a repository. The seed references a portrait asset in the configured production dataset.

## Architecture and security
- GET /api/resumes reads just published visible cards from Sanity with no caching. GET /resume reads one document by parameterized ID and renders its paper template.
- No browser writes, no `?manage` permission bypass, no public write endpoint. The existing Studio authorization and admin shortcut are unchanged.
- The viewer uses safe text nodes and a narrow styling syntax, restricts image URLs to the existing project's Sanity CDN, and has its own hash CSP. The portfolio permits same-origin frames; only the résumé route accepts same-origin embedding.
- Printing opens the browser's Save as PDF dialog (select A4, background graphics if needed); selectable text replaces the raster screenshot export. Long résumé content may print across pages.
- The new documentation and tests do not require credentials; API tests mock Sanity. Run `cd apps/web && npm test` and verify the production preview on desktop and mobile after deployment.

