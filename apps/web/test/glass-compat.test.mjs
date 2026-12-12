import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const html=readFileSync(new URL('../public/portfolio.html',import.meta.url),'utf8')
const selection=html.match(/const appleMobile=[\s\S]*?const refractionSupported=[^\n]+;/)?.[0]
assert.ok(selection,'renderer selection must be testable from the delivered script')
function supports({userAgent='',vendor='',maxTouchPoints=0,chrome=false,svg=true}={}){
  return runInNewContext(selection+'\nrefractionSupported',{
    navigator:{userAgent,vendor,maxTouchPoints},
    window:{chrome:chrome?{}:undefined,CSS:{supports:(property,value)=>property==='backdrop-filter'&&value==='url("#lg")'&&svg}}
  })
}
test('Chromium desktop and Android retain genuine SVG displacement',()=>{
  assert.equal(supports({userAgent:'Chrome/159.0.0.0',vendor:'Google Inc.'}),true)
  assert.equal(supports({userAgent:'Android Chrome/159.0.0.0',vendor:'Google Inc.',maxTouchPoints:5}),true)
  assert.equal(supports({chrome:true,svg:false}),false)
})
test('iPad Chrome, iPad desktop mode and Safari use compatible optics even if URL syntax parses',()=>{
  assert.equal(supports({userAgent:'iPad CriOS/159.0.0.0',chrome:true,maxTouchPoints:5}),false)
  assert.equal(supports({userAgent:'Macintosh Chrome/159.0.0.0',vendor:'Apple Computer, Inc.',maxTouchPoints:5,chrome:true}),false)
  assert.equal(supports({userAgent:'Macintosh Safari/605.1.15',vendor:'Apple Computer, Inc.'}),false)
  assert.equal(supports({userAgent:'Firefox/145.0'}),false)
})
test('fallback is global, prefixed, gated by Clear glass and independent of scroll scheduling',()=>{
  assert.match(html,/body\.clear:not\(\[data-glass-engine="svg"\]\) :is\(\.glass,\.tile,\.hero,\.btn,\.chip,\.status,\.themes,\.switchrow,\.switch,\.switch \.knob,#dock,#lens\)\{/)
  assert.match(html,/-webkit-backdrop-filter:var\(--compatible-optic\);\s*backdrop-filter:var\(--compatible-optic\)/)
  assert.match(html,/document\.body\.dataset\.glassEngine='compatible';return;\s*\}\s*document\.body\.dataset\.glassEngine='svg';/)
  assert.match(html,/body\.clear\[data-glass-engine="svg"\] \[data-glass-surface\]\{backdrop-filter:var\(--glass-optic,none\)/)
  assert.match(html,/document\.body\.classList\.toggle\('clear',enabled\)/)
})
