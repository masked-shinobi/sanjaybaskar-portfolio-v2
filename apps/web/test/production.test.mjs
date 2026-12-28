import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Script,runInNewContext} from 'node:vm'
import {readFile} from 'node:fs/promises'
import {canonical, getRows, parseTemplate, renderPortfolio, securityPolicy} from '../lib/portfolio.mjs'

const template = parseTemplate(await readFile(new URL('../public/portfolio.html', import.meta.url), 'utf8'))
const document = (rows,id) => rows.find(row => row._id === id)
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
const snapshot = html => JSON.parse(html.match(/^const snapshot=(.*);$/m)[1])

test('default metadata, canonical, structured data and first-paint hero', () => {
  const html = renderPortfolio(template, template.snapshot)
  assert.match(html, /<title>Sanjay Baskar \| Software Development &amp; AI\/ML Research<\/title>/)
  assert.match(html, /<meta name="description" content="Explore Sanjay Baskar/)
  assert.match(html, /<h1 id="name">Sanjay Baskar<\/h1>/)
  assert.equal(schema(html).url, canonical)
  assert.equal(schema(html).mainEntity['@type'], 'Person')
  assert.equal(schema(html).mainEntity.sameAs.length, 2)
  assert.deepEqual(snapshot(html), template.snapshot)
})

test('homepage SEO takes priority; blank fields use site SEO; image must be HTTPS Sanity CDN', () => {
  const rows = structuredClone(template.snapshot)
  document(rows,'homepage').seo = {title:'Homepage title', description:' ', imageUrl:'javascript:alert(1)'}
  document(rows,'siteSettings').seo = {title:'Site title', description:'Site description', imageUrl:'https://cdn.sanity.io/images/example/production/test.png'}
  const html = renderPortfolio(template, rows)
  assert.match(html, /<title>Homepage title<\/title>/)
  assert.match(html, /name="description" content="Site description"/)
  assert.match(html, /property="og:image" content="https:\/\/cdn.sanity.io\//)
  assert.match(html, /name="twitter:card" content="summary_large_image"/)
  assert.equal(schema(html).description, 'Site description')
})

test('CMS strings are escaped in markup and both JSON script contexts', () => {
  const rows = structuredClone(template.snapshot)
  const hostile = '</script><script>alert("injection")</script><img src=x onerror=alert(1)>'
  document(rows,'homepage').seo = {title:hostile, description:hostile}
  document(rows,'profile').name = hostile
  const html = renderPortfolio(template, rows)
  assert.ok(!html.includes(hostile))
  assert.equal([...html.matchAll(/<script\b/g)].length, [...template.html.matchAll(/<script\b/g)].length + 1)
  assert.equal(schema(html).mainEntity.name, hostile)
  assert.equal(document(snapshot(html),'profile').name, hostile)
  assert.match(html, /&lt;\/script&gt;/)
})

test('enforced script hashes match the exact delivered source after CMS updates', () => {
  for (const rows of [template.snapshot, template.snapshot.map(r => r._id === 'profile' ? {...r, availability:'Updated'} : r)]) {
    const html = renderPortfolio(template, rows)
    const policy = securityPolicy(html)
    for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      assert.ok(policy.includes("'sha256-" + createHash('sha256').update(m[1]).digest('base64') + "'"))
    }
    assert.ok(!policy.split('; ').find(x=>x.startsWith('script-src ')).includes('unsafe-inline'))
    assert.match(policy, /frame-ancestors 'none'/)
    assert.match(policy, /img-src 'self' data:/)
  }
})

test('published query only projects public fields; CGPA not in fallback', () => {
  const url = new URL(template.endpoint)
  assert.equal(url.searchParams.get('perspective'), 'published')
  assert.match(url.searchParams.get('query'), /seo\{title,description/)
  assert.doesNotMatch(url.searchParams.get('query'), /cgpa/i)
  assert.ok(template.snapshot.every(row => !Object.hasOwn(row,'cgpa') && !Object.hasOwn(row,'cgpaScale')))
})

test('CMS fetch is server-authenticated, uncached, fresh per request; missing token uses snapshot', async () => {
  let times = 0
  const fetcher = async (endpoint, options) => {
    assert.equal(endpoint, template.endpoint)
    assert.equal(options.headers.Authorization, 'Bearer test-only-token')
    assert.equal(options.cache, 'no-store')
    assert.ok(options.signal)
    return new Response(JSON.stringify({result:[{_id:'profile',availability:'Version '+ ++times}]}))
  }
  assert.deepEqual(await getRows(template, '', fetcher), template.snapshot)
  assert.equal((await getRows(template,'test-only-token',fetcher))[0].availability,'Version 1')
  assert.equal((await getRows(template,'test-only-token',fetcher))[0].availability,'Version 2')
  assert.doesNotMatch(renderPortfolio(template, await getRows(template,'test-only-token',fetcher)), /test-only-token/)
})

test('failed or malformed upstream falls back safely', async () => {
  for (const fetcher of [
    async () => { throw Error('offline') },
    async () => new Response('',{status:503}),
    async () => new Response('{"result":{}}'),
    async () => new Response('{"result":[null]}')
  ]) assert.deepEqual(await getRows(template,'test-only-token',fetcher), template.snapshot)
})

test('robots and sitemap agree on the canonical domain', async () => {
  const robots = await readFile(new URL('../public/robots.txt', import.meta.url),'utf8')
  const sitemap = await readFile(new URL('../public/sitemap.xml', import.meta.url),'utf8')
  assert.ok(robots.includes('Sitemap: ' + canonical + 'sitemap.xml'))
  assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'))
})

test('production and preview config policies apply only in their respective environments', async () => {
  const previous = process.env.VERCEL_ENV
  try {
    process.env.VERCEL_ENV = 'production'
    const prod = (await import('../next.config.mjs?production')).default
    const prodHeaders = (await prod.headers())[0].headers
    assert.ok(prodHeaders.some(h=>h.key==='Strict-Transport-Security'))
    assert.ok(!prodHeaders.some(h=>h.key==='X-Robots-Tag'))
    process.env.VERCEL_ENV = 'preview'
    const preview = (await import('../next.config.mjs?preview')).default
    const previewHeaders = (await preview.headers())[0].headers
    assert.ok(previewHeaders.some(h=>h.key==='X-Robots-Tag' && h.value.includes('noindex')))
    assert.ok(!previewHeaders.some(h=>h.key==='Strict-Transport-Security'))
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = previous
  }
})

 test('updated theme controls and same-origin font assets keep the published CMS contract intact', async () => {
  const html=renderPortfolio(template,template.snapshot)
  assert.match(html,/id="design-btn"/)
  assert.match(html,/data-set="liquid"/)
  assert.match(html,/data-set="google"/)
  assert.match(html,/data-set="windows"/)
  assert.match(html,/portfolio\.design/)
  assert.doesNotMatch(html,/fonts\.googleapis\.com|fonts\.gstatic\.com/)
  for(const file of ['roboto-400.woff','roboto-700.woff','OFL.txt']){
    assert.ok((await readFile(new URL('../public/fonts/roboto/'+file,import.meta.url))).length>0)
  }
  assert.match(securityPolicy(html),/font-src 'self'/)
  assert.deepEqual(snapshot(html),template.snapshot)
})

test('three themes restore safely and only Liquid Glass enables optical refraction', () => {
  const source=template.html
  const setup=source.match(/const preferenceKey=.*?const glassActive=.*?;/s)?.[0]
  assert.ok(setup)
  for(const [saved,expected] of [['liquid','liquid'],['google','google'],['windows','windows'],['invalid','liquid']]){
    for(const enabled of [true,false]){
      const localStorage={getItem:key=>key==='portfolio.design'?saved:key==='portfolio.preferences.v1'?JSON.stringify({enabled}):null}
      const result=runInNewContext(setup+'\nJSON.stringify({design,glass:glassActive()})',{localStorage,matchMedia:()=>({matches:false}),palettes:[0,1,2]})
      assert.deepEqual(JSON.parse(result),{design:expected,glass:expected==='liquid'&&enabled})
    }
  }
})

test('PIN dialog uses theme tokens and preserves server-only CMS and PIN verification', () => {
  const html=renderPortfolio(template,template.snapshot)
  assert.match(html,/body\[data-design="liquid"\] #admin-dialog/)
  assert.match(html,/body:is\(\[data-design="google"\],\[data-design="windows"\]\) #admin-dialog\{\s*background:var\(--card\);color:var\(--ink\)/)
  assert.match(html,/body\[data-design="google"\] #admin-dialog\{border-radius:28px\}/)
  assert.match(html,/body\[data-design="windows"\] #admin-dialog\{border-radius:8px\}/)
  assert.match(html,/fetch\('\/api\/admin-access'/)
  assert.doesNotMatch(html,/fetch\(endpoint|loadLive\(/)
  for(const m of template.html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
  assert.match(securityPolicy(html),/connect-src 'self'/)
})
