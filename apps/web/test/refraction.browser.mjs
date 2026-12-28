// Optional regression check against an already running secured production app.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const url = process.env.GLASS_TEST_URL || 'http://localhost:3000/'
const browser = await chromium.launch({
  headless: true,
  ...(process.env.GLASS_CHROMIUM_PATH && {executablePath: process.env.GLASS_CHROMIUM_PATH}),
  ...(process.env.GLASS_CHROMIUM_ARGS && {args: JSON.parse(process.env.GLASS_CHROMIUM_ARGS)})
})

try {
  for (const viewport of [{width: 1440, height: 900}, {width: 390, height: 844}]) {
    const mobile = viewport.width < 600
    const context = await browser.newContext({viewport, hasTouch: mobile})
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => {if (m.type() === 'error') errors.push(m.text())})
    await page.addInitScript(() => {
      window.glassViolations = []
      document.addEventListener('securitypolicyviolation', e => glassViolations.push(e.violatedDirective))
      window.glassTransitions = []
      window.glassSamples = []
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = cb => window.glassSlow ? setTimeout(() => raf(cb), 36) : raf(cb)
      document.addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => glassTransitions.push(document.body.dataset.graphics))
          .observe(document.body, {attributes: true, attributeFilter: ['data-graphics']})
      })
      window.glassSurfaceSelector = '#design-btn,#design-menu,.hero,.tile,.glass,.switchrow,#dock,#lens,.switch .knob'
      window.glassAudit = (enabled, visibleOnly = false) => {
        const surfaces = [...document.querySelectorAll(glassSurfaceSelector)].filter(e => {
          if(e.offsetWidth<8||e.offsetHeight<8)return false
          if(!visibleOnly)return true
          const r=e.getBoundingClientRect()
          return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth
        })
        const missing = surfaces.filter(e => {
          const filter = getComputedStyle(e).backdropFilter
          if(!enabled)return filter!=='none'
          const id = filter.match(/#(rf\d+)/)?.[1]
          const svg = id && document.getElementById(id)
          return !svg?.querySelector('feDisplacementMap') ||
            !svg.querySelector('feImage')?.getAttribute('href')?.startsWith('data:image/png')
        })
        return {total:surfaces.length, missing:missing.map(e=>e.id||e.className)}
      }
    })

    const response = await page.goto(url, {waitUntil: 'domcontentloaded'})
    assert.equal(response.status(), 200)
    assert.ok(response.headers()['content-security-policy'], 'test against the secured Next.js route')
    const active = (visibleOnly=false) => page.waitForFunction(visibleOnly => {
      const result=glassAudit(true,visibleOnly)
      return result.total>0&&result.missing.length===0
    },visibleOnly,{timeout:30000,polling:100})
    const assertGlobal=async enabled=>{
      const result=await page.evaluate(enabled=>glassAudit(enabled),enabled)
      assert.ok(result.total>=20,'exercise every class of glass components')
      assert.deepEqual(result.missing,[])
      assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('clear')),enabled)
      assert.equal(await page.getByRole('switch',{name:'Clear glass'}).getAttribute('aria-checked'),String(enabled))
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio.preferences.v1')).enabled),enabled)
      return result.total
    }
    const toggle=page.getByRole('switch',{name:'Clear glass'})
    const knobSettle=enabled=>page.waitForFunction(on=>{
      const s=document.querySelector('.switch'),k=s.querySelector('.knob')
      const a=s.getBoundingClientRect(),b=k.getBoundingClientRect()
      return Math.abs(on?a.right-b.right:b.left-a.left)<5
    },enabled,{timeout:8000,polling:80})

    await active()
    const surfaces=await assertGlobal(true)
    await knobSettle(true)
    // True global preference, both pointer clicks and touch taps.
    if(mobile)await toggle.tap();else await toggle.click()
    await assertGlobal(false);await knobSettle(false)
    await page.reload({waitUntil:'domcontentloaded'})
    await assertGlobal(false);await knobSettle(false)
    if(mobile)await toggle.tap();else await toggle.click()
    await active();await assertGlobal(true);await knobSettle(true)
    // Native keyboard activation must change it exactly once.
    await toggle.focus();await page.keyboard.press('Space')
    await assertGlobal(false);await knobSettle(false)
    await page.keyboard.press('Enter')
    await assertGlobal(true);await knobSettle(true)

    // Dragging the switch on desktop must not be followed by a second toggle.
    if(!mobile){
      let b=await toggle.boundingBox()
      await page.mouse.move(b.x+b.width-12,b.y+b.height/2);await page.mouse.down()
      await page.mouse.move(b.x+5,b.y+b.height/2,{steps:6});await page.mouse.up()
      await assertGlobal(false);await knobSettle(false)
      b=await toggle.boundingBox()
      await page.mouse.move(b.x+12,b.y+b.height/2);await page.mouse.down()
      await page.mouse.move(b.x+b.width-5,b.y+b.height/2,{steps:6});await page.mouse.up()
      await assertGlobal(true);await knobSettle(true)
      // Inspect a real dragged panel, not just an idle computed style.
      const h=await page.locator('.hero').boundingBox()
      await page.mouse.move(h.x+24,h.y+35);await page.mouse.down()
      await page.mouse.move(h.x+90,h.y+78,{steps:5})
      assert.ok(await page.locator('.hero').evaluate(e=>e.classList.contains('dragging')))
      assert.deepEqual(await page.evaluate(()=>glassAudit(true,true).missing),[])
      await page.mouse.up()
    }

    // A palette change must leave glass enabled everywhere.
    await page.getByRole('button',{name:'Tide wallpaper'}).click()
    assert.equal(await page.locator('body').getAttribute('data-theme'),'2')
    await assertGlobal(true)

    // Stress the adaptive engine for continuous motion. It must visit the
    // lower tiers while every visible surface remains genuinely refractive.
    await page.evaluate(()=>{
      window.glassSlow=true
      window.glassPulse=setInterval(()=>{
        dispatchEvent(new Event('scroll'))
        glassSamples.push(glassAudit(true,true))
      },55)
    })
    await page.waitForFunction(()=>glassTransitions.includes('performance'),{},
      {timeout:18000,polling:100})
    assert.ok(await page.evaluate(()=>document.body.classList.contains('effects-moving')))
    assert.deepEqual(await page.evaluate(()=>glassAudit(true,true).missing),[])
    await page.evaluate(()=>{clearInterval(glassPulse);window.glassSlow=false})
    assert.ok(await page.evaluate(()=>glassSamples.length>=12))
    assert.deepEqual(await page.evaluate(()=>glassSamples.flatMap(s=>s.missing)),[])
    await active();await assertGlobal(true)

    // Record actual scrolling between sections; each sampled visible surface,
    // including the fixed dock and moving lens, must retain its filter.
    await page.evaluate(()=>{
      window.glassScrollSamples=[]
      const sample=()=>glassScrollSamples.push({y:scrollY,...glassAudit(true,true)})
      window.glassScrollSampler=sample
      addEventListener('scroll',sample,{passive:true})
      document.getElementById('projects').scrollIntoView({behavior:'smooth'})
    })
    await page.waitForFunction(()=>Math.abs(document.getElementById('projects').getBoundingClientRect().top)<10,
      {},{timeout:18000,polling:100})
    await page.evaluate(()=>removeEventListener('scroll',glassScrollSampler))
    const scrolling=await page.evaluate(()=>glassScrollSamples)
    assert.ok(new Set(scrolling.map(s=>s.y)).size>=2,'sampled real scrolling rather than a stationary viewport')
    assert.deepEqual(scrolling.flatMap(s=>s.missing),[])
    await active()
    // A CMS-driven detail redraw introduces fresh buttons and chips.
    await page.getByRole('button',{name:'All projects',exact:true}).click()
    await active()
    const project=page.locator('#projects .pbtn').last()
    await project.click()
    await active();await assertGlobal(true)
    await page.reload({waitUntil:'domcontentloaded'})
    await active();await assertGlobal(true)
    assert.equal(await page.locator('body').getAttribute('data-theme'),'2')
    assert.deepEqual(await page.evaluate(()=>glassViolations),[])
    assert.deepEqual(errors,[])
    console.log(`PASS: ${viewport.width}x${viewport.height}; ${surfaces} global surfaces; real scroll samples: ${scrolling.length}; switches, drag, adaptive tier, dynamic content, persistence, CSP`)
    await context.close()
  }
} finally {
  await browser.close()
}
