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
  assert.match(html,/document\.body\.dataset\.glassEngine='compatible';installWallpaperRefraction\(\);return;\s*\}\s*document\.body\.dataset\.glassEngine='svg';/)
  assert.match(html,/body\.clear\[data-glass-engine="svg"\] \[data-glass-surface\]\{backdrop-filter:var\(--glass-optic,none\)/)
  assert.match(html,/document\.body\.classList\.toggle\('clear',glassActive\(\)\)/)
  assert.match(html,/const glassActive=\(\)=>enabled&&design==='liquid'/)
})

const geometrySource=html.match(/function wallLensGeometry\([\s\S]*?(?=function installWallpaperRefraction)/)?.[0]
assert.ok(geometrySource)
const geometry=runInNewContext(geometrySource+'\n({wallLensGeometry,wallLensSample,wallLensPath})')
test('curved rim samples real wallpaper with stronger optical magnification inward from each edge',()=>{
 const bands=geometry.wallLensGeometry(920,420,44)
 assert.equal(bands.length,4)
 assert.ok(bands.every((b,i)=>b.scale>1&&(i===0||b.scale<bands[i-1].scale)))
 assert.equal(bands[0].outer,0)
 assert.equal(bands[0].inner,bands[1].outer)
 assert.equal(bands[1].inner,bands[2].outer)
 assert.equal(bands[2].inner,bands[3].outer)
 assert.ok(bands[3].inner<=44)
 const w={left:-50,top:-80,width:1120,height:1500},box={left:150,top:200,width:920,height:420}
 const unwarped=geometry.wallLensSample(w,box,920,420,1)
 assert.equal(unwarped.x,-200)
 assert.equal(unwarped.y,-280)
 const warped=geometry.wallLensSample(w,box,920,420,bands[0].scale)
 assert.ok(warped.width>unwarped.width&&warped.x<unwarped.x)
 assert.ok(warped.height>unwarped.height&&warped.y<unwarped.y)
 const tiny=geometry.wallLensGeometry(20,16,99)
 assert.ok(tiny.at(-1).inner<8)
 assert.match(geometry.wallLensPath(920,420,44,0),/^M44 0 H876 Q/)
})
test('wallpaper optics use shared source, curved clipping, visibility scheduling and toggle',()=>{
 assert.match(html,/id:'wall-optical-artwork'/)
 assert.match(html,/href:'#wall-optical-artwork'/)
 assert.match(html,/'clip-rule':'evenodd'/)
 assert.match(html,/wallLensSample\(wr,box,W,H,g.scale\)/)
 assert.match(html,/body\.clear\[data-wall-lens-mode="geometry"\] \.wall-refraction\{display:block\}/)
 assert.match(html,/rootMargin:'45% 0px'/)
})
