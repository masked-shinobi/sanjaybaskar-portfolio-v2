import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

export const dynamic = 'force-dynamic'
export async function GET() {
  let html = await readFile(join(process.cwd(), 'public', 'portfolio.html'), 'utf8')
  if (process.env.SANITY_READ_TOKEN) {
    const endpoint = JSON.parse(html.match(/const endpoint=(.*?);\n/)[1])
    try {
      const response = await fetch(endpoint, {
        headers: {Authorization: 'Bearer ' + process.env.SANITY_READ_TOKEN},
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      })
      if (!response.ok) throw Error('Sanity returned ' + response.status)
      const {result} = await response.json()
      if (!Array.isArray(result)) throw Error('Invalid portfolio response')
      html = html.replace(/const snapshot=.*?;\n/s, () =>
        'const snapshot=' + JSON.stringify(result).replace(/</g, '\\u003c') + ';\n')
    } catch (error) {
      console.warn('Serving portfolio snapshot:', error.message)
    }
  }
  return new Response(html, {headers: {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
}
