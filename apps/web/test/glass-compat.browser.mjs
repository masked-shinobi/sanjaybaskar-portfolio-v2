// Optional: install playwright-core and its WebKit browser; run against a production app.
import assert from 'node:assert/strict'
import {webkit} from 'playwright-core'
const browser=await webkit.launch()
const url=process.env.GLASS_TEST_URL||'http://localhost:3000/'
const selector='#design-btn,#design-menu,.hero,.tile,.glass,.switchrow,#dock,#lens,.switch .knob'
try{
 const context=await browser.newContext({viewport:{width:1024,height:1366},hasTouch:true,isMobile:true,
   userAgent:'Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/139.0.0.0 Mobile/15E148 Safari/604.1'})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{window.glassViolations=[];document.addEventListener('securitypolicyviolation',e=>glassViolations.push(e.violatedDirective))})
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.body.dataset.glassEngine==='compatible'&&document.body.dataset.wallLensMode==='geometry')
 await page.waitForFunction(()=>document.querySelector('.hero>.wall-refraction g svg')?.hasAttribute('width'))
 const warped=await page.locator('.hero>.wall-refraction').evaluate(el=>{
   const bands=[...el.querySelectorAll('g>svg')];
   return {widths:bands.map(b=>Number(b.getAttribute('width'))),clipped:el.querySelectorAll('clipPath path').length,uses:el.querySelectorAll('use[href="#wall-optical-artwork"]').length}
 })
 assert.equal(warped.uses,4);assert.equal(warped.clipped,4)
 assert.ok(warped.widths.every((w,i)=>i===0||w<warped.widths[i-1]),'distinct real wallpaper magnifications')

 const audit=async on=>{
   const missing=await page.evaluate(({selector,on})=>Array.from(document.querySelectorAll(selector))
     .filter(e=>e.offsetWidth>=8&&e.offsetHeight>=8)
     .filter(e=>{const s=getComputedStyle(e),f=s.backdropFilter||s.webkitBackdropFilter||'none';return on?f==='none':f!=='none'})
     .map(e=>e.id||e.className),{selector,on})
   assert.deepEqual(missing,[])
   assert.equal(await page.locator('body').evaluate(b=>b.classList.contains('clear')),on)
   assert.equal(await page.getByRole('switch',{name:'Clear glass'}).getAttribute('aria-checked'),String(on))
 }
 await audit(true)
 assert.equal(await page.locator('filter[id^="rf"]').count(),0,'No canvas-based SVG displacement maps in fallback mode')
 const toggle=page.getByRole('switch',{name:'Clear glass'})
 await toggle.tap();await audit(false);assert.equal(await page.locator('.hero>.wall-refraction').evaluate(e=>getComputedStyle(e).display),'none')
 await page.reload({waitUntil:'domcontentloaded'});await audit(false)
 await toggle.tap();await audit(true);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.hero>.wall-refraction')).display==='block')
 await page.getByRole('button',{name:'Tide wallpaper'}).tap();await audit(true)
 await page.evaluate(()=>document.getElementById('projects').scrollIntoView({behavior:'smooth'}))
 await audit(true)
 await page.waitForFunction(()=>Math.abs(document.getElementById('projects').getBoundingClientRect().top)<20)
 await audit(true)
 await page.waitForFunction(()=>document.querySelector('#projects .tile>.wall-refraction g svg')?.hasAttribute('width'))
 await page.getByRole('button',{name:'All projects',exact:true}).tap();await audit(true)
 await page.locator('#projects .pbtn').last().tap();await audit(true)
 await page.reload({waitUntil:'domcontentloaded'});await audit(true)
 assert.deepEqual(await page.evaluate(()=>glassViolations),[])
 assert.deepEqual(errors,[])
 console.log('PASS: WebKit iPad, Clear glass toggle, palette, scroll, dynamic projects, saved preferences and CSP.')
}finally{await browser.close()}
