import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

export const canonical = 'https://sanjaybaskar.me/'
const defaultTitle = 'Sanjay Baskar | Software Development & AI/ML Research'
const defaultDescription = 'Explore Sanjay Baskar’s software projects, AI/ML research, experience, academic achievements and technical skills.'
const defaultName = 'Sanjay Baskar'
const text = value => typeof value === 'string' ? value.trim() : ''
const first = (...values) => values.map(text).find(Boolean) || ''
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
// Never let CMS text terminate a script element or inject markup.
export const scriptJson = value => JSON.stringify(value).replace(/[<\u2028\u2029]/g, char => ({'<':'\\u003c','\u2028':'\\u2028','\u2029':'\\u2029'}[char]))
function httpsUrl(value, hostname) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && (!hostname || url.hostname === hostname) ? url.href : ''
  } catch { return '' }
}
function replaceRequired(html, pattern, replacement) {
  if (!pattern.test(html)) throw Error('Portfolio template marker is missing')
  return html.replace(pattern, () => replacement)
}
export function parseTemplate(source) {
  const html = source.replace(/\r\n?/g, '\n')
  const endpoint = JSON.parse(html.match(/^const endpoint=(.*);$/m)[1])
  const snapshot = JSON.parse(html.match(/^const snapshot=(.*);$/m)[1])
  return {html, endpoint, snapshot}
}
let templatePromise
export function getTemplate() {
  const load = () => readFile(join(process.cwd(), 'public', 'portfolio.html'), 'utf8').then(parseTemplate)
  // Keep dev edits instant; only cache the immutable production template.
  if (process.env.NODE_ENV !== 'production') return load()
  return templatePromise ||= load().catch(error => { templatePromise = undefined; throw error })
}
export async function getRows(template, token, fetcher = fetch) {
  if (!token) return template.snapshot
  try {
    const response = await fetcher(template.endpoint, {
      headers: {Authorization: 'Bearer ' + token},
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) throw Error('Sanity request failed')
    const {result} = await response.json()
    if (!Array.isArray(result) || result.some(row => !row || typeof row !== 'object' || Array.isArray(row))) throw Error('Invalid portfolio response')
    return result
  } catch {
    // Do not log credentials, upstream bodies, or URLs.
    console.warn('Serving portfolio snapshot: CMS unavailable')
    return template.snapshot
  }
}
export function renderPortfolio(template, rows) {
  // Defense in depth: admin settings must never enter the rendered snapshot.
  rows = rows.filter(row => row?._type !== 'adminAccess' && row?._id !== 'adminAccess')
  const one = id => rows.find(row => row._id === id) || {}
  const profile = one('profile'), home = one('homepage'), settings = one('siteSettings')
  const edu = rows.find(row => row._type === 'education')
  const name = first(profile.name, defaultName)
  const title = first(home.seo?.title, settings.seo?.title, defaultTitle)
  const description = first(home.seo?.description, settings.seo?.description, defaultDescription)
  const image = httpsUrl(home.seo?.imageUrl, 'cdn.sanity.io') || httpsUrl(settings.seo?.imageUrl, 'cdn.sanity.io')
  const sameAs = [httpsUrl(settings.github), httpsUrl(settings.linkedin)].filter(Boolean)
  const schema = {
    '@context': 'https://schema.org', '@type': 'ProfilePage', '@id': canonical + '#profile',
    url: canonical, name: title, description,
    mainEntity: {
      '@type': 'Person', '@id': canonical + '#person', name, url: canonical,
      ...(text(profile.headline) && {jobTitle: text(profile.headline)}),
      ...(sameAs.length && {sameAs})
    }
  }
  const meta = (key, value, property = false) => '<meta ' + (property ? 'property' : 'name') + '="' + key + '" content="' + escapeHtml(value) + '">'
  const head = [
    '<title>' + escapeHtml(title) + '</title>',
    meta('description', description),
    '<link rel="canonical" href="' + canonical + '">',
    meta('og:type', 'website', true), meta('og:title', title, true),
    meta('og:description', description, true), meta('og:url', canonical, true),
    meta('og:site_name', name, true),
    meta('twitter:card', image ? 'summary_large_image' : 'summary'),
    meta('twitter:title', title), meta('twitter:description', description),
    ...(image ? [meta('og:image', image, true), meta('twitter:image', image)] : []),
    '<script type="application/ld+json">' + scriptJson(schema) + '</script>'
  ].join('\n')
  let html = replaceRequired(template.html, /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/, '<!-- SEO:START -->\n' + head + '\n<!-- SEO:END -->')
  html = replaceRequired(html, /^const snapshot=.*;$/m, 'const snapshot=' + scriptJson(rows) + ';')
  // Supply the exact initial hero text in HTML for crawlers and first paint.
  const initialMeta = (profile.headline ? '<strong>' + escapeHtml(profile.headline) + '.</strong> ' : '') +
    (edu ? escapeHtml(((edu.title || '').split(' – ')[0] || 'Degree') + ' student at ' + edu.institution + (edu.graduationYear ? ', graduating ' + edu.graduationYear : '') + '.') : '')
  for (const [id, value] of Object.entries({
    name: escapeHtml(name), headline: escapeHtml(home.title || profile.headline || ''),
    availability: escapeHtml(profile.availability || ''), meta: initialMeta
  })) {
    const pattern = new RegExp('(<(?:span|h1|p)\\b[^>]*\\bid="' + id + '">)[\\s\\S]*?(</(?:span|h1|p)>)')
    if (!pattern.test(html)) throw Error('Hero template marker missing: ' + id)
    html = html.replace(pattern, (_, open, close) => open + value + close)
  }
  return html
}
export function securityPolicy(html) {
  // Hash the exact final inline code, including the published content snapshot.
  const hashes = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match =>
    "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'")
  return [
    "default-src 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
    "form-action 'none'", "script-src " + hashes.join(' '), "script-src-attr 'none'",
    // CSS custom properties and SVG filter styles are needed by the glass engine.
    "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data: https://cdn.sanity.io",
    "connect-src 'self'", "frame-src 'self'", "worker-src 'none'"
  ].join('; ')
}


