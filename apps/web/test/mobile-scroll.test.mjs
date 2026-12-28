import {readFileSync} from 'node:fs'
import {Script,runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'

const source=readFileSync(new URL('../public/portfolio.html',import.meta.url),'utf8')
const script=source.match(/<script>([\s\S]*?)<\/script>/)[1]
test('all devices use native scroll, with compact phone sections',()=>{
 new Script(script)
 const style=source.match(/<style>([\s\S]*?)<\/style>/)[1]
 assert.match(style,/html\{scroll-behavior:smooth;scroll-snap-type:none\}/)
 assert.doesNotMatch(style,/scroll-snap-type:y (?:mandatory|proximity)/)
 assert.match(style,/@media\(max-width:700px\)\{\s*html\{scroll-snap-type:none\}\s*\.sec\{scroll-snap-align:none;scroll-snap-stop:normal\}\s*#content>\.sec\{min-height:0;padding-block:32px\}/)
 assert.match(style,/#content>\.sec:last-child\{padding-bottom:calc\(108px \+ env\(safe-area-inset-bottom,0px\)\)/)
 assert.ok(script.includes("const phoneLayout=matchMedia('(max-width:700px)')"))
})
test('phone touch policy only blocks an intentional drag and resets across resize',()=>{
 const handlers=new Map()
 const document={addEventListener:(t,fn)=>handlers.set(t,fn),removeEventListener:t=>handlers.delete(t)}
 const phoneLayout={matches:true}
 const code=script.match(/function holdMove[^\n]+/)[0]+'\n'+script.match(/function syncTouchPolicy[\s\S]*?\n\}/)[0]
 const c={on:false}
 const sync=runInNewContext(code+'\nsyncTouchPolicy',{document,phoneLayout,c})
 sync();assert.equal(handlers.has('touchmove'),false)
 phoneLayout.matches=false;sync()
 let count=0
 const touch={cancelable:true,preventDefault(){count++}}
 handlers.get('touchmove')(touch);assert.equal(count,0)
 c.on=true;handlers.get('touchmove')(touch);assert.equal(count,1)
 phoneLayout.matches=true;sync();assert.equal(handlers.has('touchmove'),false)
})
test('phone schedules distant maps, builds approaching glass immediately and retains prepared optics',()=>{
 const code=script.match(/function prepareNear[\s\S]*?\n\}/)[0]
 const records=new Map(),phoneLayout={matches:true},queue=new Set(),built=[]
 const prepare=runInNewContext(code+'\nprepareNear',{phoneLayout,records,innerHeight:844,innerWidth:390,queue,enqueue:e=>queue.add(e),build:e=>built.push(e)})
 const box={top:1300,bottom:1500,left:0,right:390}
 const el={getBoundingClientRect:()=>box}
 records.set(el,{entry:null});prepare(el);assert.ok(queue.has(el));assert.equal(built.length,0)
 box.top=900;prepare(el);assert.equal(built.length,1);assert.equal(queue.size,0)
 records.get(el).entry={id:'rf0'};prepare(el);assert.equal(built.length,1)
 phoneLayout.matches=false;records.get(el).entry=null;box.top=1300;prepare(el);assert.equal(built.length,2)
})

test('sections are visible without scroll reveal work on all devices',()=>{
 const style=source.match(/<style>([\s\S]*?)<\/style>/)[1]
 assert.doesNotMatch(style,/\.rv\{[^}]*opacity:0/)
 assert.doesNotMatch(script,/function syncReveals/)
 assert.match(style,/#content>\.sec\{min-height:0;padding-block:32px\}/)
})
