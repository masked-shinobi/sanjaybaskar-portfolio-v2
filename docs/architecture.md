# Content architecture and design handoff

## Boundaries
The content layer is deliberately independent of the future Next.js frontend, shared UI library, WebGL/SVG refraction system and motion engine. The web application should use the shared client/query package rather than duplicate content. Sanity stores editable copy and assets; optical properties, layout tokens and animation belong in code.

## Content types
| Type | ID strategy | Main purpose |
| --- | --- | --- |
| profile | fixed `profile` | Identity, bio, availability, photo, résumé, LeetCode count |
| homepage | fixed `homepage` | Hero, CTA labels, ordered featured project references |
| siteSettings | fixed `siteSettings` | Contact, canonical URL, ordered sections, SEO |
| project | collection | Slug, summary, technologies, optional visuals, case study |
| experience | collection | Organization, period, highlights; dates retain supplied precision |
| education | collection | Degree, CGPA, graduation year, scholarship |
| skillCategory | collection | Categorized skills |
| certification | collection | Credential details, optional verification |
| achievement | collection | Awards and recognition |
| activity | collection | Organizing and volunteering |
| service | collection | Offered services and research interests |
| post | collection | Future articles, publication date and portable text |

Fixed-ID singleton editing is enforced through Studio navigation, templates and document actions; this is an editorial convention rather than a database-level uniqueness constraint. Collections have optional ordering and visibility. Public queries exclude explicitly hidden documents, including featured projects, and future-dated articles. The frontend should use `enabledSections` to honor display settings.

## Frontend data contract
`getPortfolio()` returns typed singleton documents or null, plus ordered collection arrays. `getProject(slug)` and `getPost(slug)` return null if not found or hidden. Sanity image and file assets are references; resolve asset URLs through Sanity image URL tooling or explicit GROQ projections in the web implementation. Missing data must not crash rendering.

- Portrait missing: original SB monogram (initials helper).
- Cover missing: typography-based project cover labeled with actual title/category; not a fictional screenshot.
- Repository/demo missing: hide the corresponding action.
- Résumé missing: hide or disable download with honest messaging.
- Certificate image/URL missing: render title, issuer and year, omit verification action.
- Missing metrics and case study details: omit, do not invent.
- Empty articles or disabled sections: omit section/navigation entry.
- Empty dataset: render an explicit content-not-yet-published state, not misleading fabricated records.

## Preview/security
Published queries use the published perspective and CDN. For trusted authenticated draft preview, construct the draft client with a server-only Viewer token; no token is required for reading this public dataset. Future Next.js integration must authenticate draft-mode entry, use uncached draft fetches, and keep the token server-only. Click-to-edit presentation, live updates and hosting are not implemented in this backend PR.

## Design requirements for phase 2
Original brand identity, not an Apple logo. Optical refraction (scene-aware displacement, chromatic dispersion, reactive specular edge light) is the core of the material exploration rather than simply blur and translucent cards. Use functional glass controls selectively over an aligned editorial content layer. Prototype a shader with fallback, validate contrast and keyboard/touch control, respect reduced motion and mobile performance, then implement responsive layouts based on the approved desktop/mobile concepts.

References: [Apple Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), [Apple HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Sanity perspectives](https://www.sanity.io/docs/content-lake/perspectives).
