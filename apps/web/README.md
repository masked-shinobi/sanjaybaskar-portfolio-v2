Sanjay Baskar portfolio
======================

Use apps/web as the hosting root. From this directory run npm ci --workspaces=false, then npm run dev. For production run npm run build and npm start. Use Node 22.22.2 or newer compatible LTS. Set SANITY_READ_TOKEN as a server-only Viewer credential in the host environment or local .env.local for published CMS updates. Without a reader credential the site serves the included published snapshot. Public/portfolio.html (lowercase public directory) also opens offline. The website explicitly selects education fields and omits grades. Section order, visibility and featured references follow Studio settings.
