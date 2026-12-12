import {getTemplate, getRows, renderPortfolio, securityPolicy} from '../lib/portfolio.mjs'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const template = await getTemplate()
  const rows = await getRows(template, process.env.SANITY_READ_TOKEN)
  const html = renderPortfolio(template, rows)
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': securityPolicy(html)
    }
  })
}
