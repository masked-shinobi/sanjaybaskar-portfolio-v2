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
- Public reads require no login. The separate same-origin save endpoint requires a signed résumé admin session; the existing Studio authorization and admin shortcut are unchanged.
- The viewer uses safe text nodes and a narrow styling syntax, restricts image URLs to the existing project's Sanity CDN, and has its own hash CSP. The portfolio permits same-origin frames; only the résumé route accepts same-origin embedding.
- Export PDF uses the supplied html2canvas and jsPDF workflow with a selectable text layer and clickable links. Print is a fallback. The viewer loads the original pinned CDN scripts and fonts.
- The new documentation and tests do not require credentials; API tests mock Sanity. Run `cd apps/web && npm test` and verify the production preview on desktop and mobile after deployment.



## Visual editing and links

The Studio Résumé editor tool remains available after Studio authentication. Choose a document if the login flow clears the selection. Click text or a photo to edit. Preview enables drag and gravity. Save draft, then Review, rename or publish to use Studio publication controls. Existing draft revisions are checked before saving. Discard reloads the current Studio version. New résumé opens Studio creation. Duplicate and delete are available in the document menu.

Generate link points to the published document on sanjaybaskar.me. The URL stays the same through published revisions. Drafts and temporary viewer adjustments are excluded. The public viewer is read-only and the Studio editor uses the same template in an isolated iframe. Authenticated résumé admins can also publish through the web backend. The portfolio theme remains selected when leaving the résumé library.

## Standalone résumé and inline editing

The library now opens `/resume?id=<id>` directly, matching the supplied résumé HTML. Previous hash links redirect to the standalone page. The card's Edit button adds `&edit=1`, prompting for the résumé admin password if not already logged in. The viewer's Admin login button starts the same flow; authenticated users can switch between Edit and Preview. Preview, Discard, Save, All résumés, Generate link, and PDF export stay on the page. Customisations are temporary until a successful save.

## One-time password setup (web Vercel project)

In the web project **sanjaybaskar-portfolio-v2 → Settings → Environment Variables**, configure:

| Variable | Value |
| --- | --- |
| `RESUME_ADMIN_PASSWORD` | Your own strong, unique password (16–256 characters; preferably randomly generated, or at least five random words). |
| `SANITY_WRITE_TOKEN` | A Sanity Editor API token for project `m85wpxjx`, dataset `production`. |

Mark both variables sensitive, configure Production (and Preview only if you intend to allow preview deployments to write production data), then redeploy. Never prefix them with `NEXT_PUBLIC_`, commit them, or share them in chat. For local testing, configure them in the web app's untracked `.env.local`. There is no default password; missing or weak configuration fails closed. The existing six-digit Studio shortcut PIN is separate and does not grant writing access.

Visitors can view, export and share the published résumé, and use hover zoom and gravity. Admin login unlocks text, photograph, colour and layout edits and publishing. The session cookie is HttpOnly, Secure, SameSite=Strict, and scoped to the résumé API; it expires after eight hours and is shared by résumé pages on the same browser and host. Logout clears the browser cookie; changing either secret and redeploying invalidates all existing signed sessions. The browser never receives the Sanity token. Same-origin checks prevent cross-site login, save and logout; the login endpoint has a best-effort per-instance/IP attempt limiter. Configure a Vercel WAF rate-limit rule for `POST /api/resumes/auth` if available for distributed brute-force protection. Do not use a short PIN or predictable password.

Save publishes the selected document directly with an optimistic revision check. A pending Studio draft blocks the save rather than overwriting someone else's work. Existing Studio editing remains supported. Check the deployed viewer logged out, log in, edit and save a noncritical field, verify the Studio document and shared URL, and log out.

## Photo delivery, portfolio theme and rename

The public résumé uses a same-origin image endpoint, `GET /api/resumes/photo?id=<document-id>&v=<revision>`, for the published Sanity photo. The server resolves only the visible résumé's own image, requests a bounded JPEG from the project CDN, rejects redirects and non-image responses, and never forwards the read token to the CDN. This avoids cross-origin canvas/image failures and keeps the picture usable in PDF exports. Replacing a portrait updates the returned image URL with the new revision.

The résumé list and standalone viewer respect the site's selected Liquid Glass, Google or Windows design, palette/custom colour, and light/dark choice. The printable paper and its independently saved accent remain unchanged. No theme value is written into the Sanity document. The Studio iframe retains the original paper template.

Choose **Rename** on a résumé card to update its title. If not logged in, enter the configured résumé admin password; the existing eight-hour session works in the library as well. The server writes only the title with the existing revision and draft-conflict checks, preserving the document ID, content, and existing shared link. Reload the list if another editor changes the document first.
