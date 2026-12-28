import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {listResumes,getResume,listResponse,renderResume,resumePolicy,validId,photoResponse,photoPath,resumeResponse} from '../lib/resumes.mjs'
const row={_id:'resume-default',_rev:'revision1',title:'Software Engineering',headline:'Original',accent:'#112233',content:{name:'Sanjay',profile:'Original'},photoUrl:'https://cdn.sanity.io/images/m85wpxjx/production/abcdef-220x283.jpg',showPhoto:true}
const mock=(result,inspect=()=>{})=>({token:'server-secret',fetcher:async (url,opts)=>{inspect(new URL(url),opts);return Response.json({result})}})
test('published-only list, server token, no cache and multiple variants',async()=>{
 const rows=await listResumes(mock([row,{...row,_id:'second',title:'AI'}, {...row,_id:'drafts.example'}],(url,opts)=>{
  assert.equal(url.searchParams.get('perspective'),'published');assert.match(url.searchParams.get('query'),/visible == true/);assert.equal(opts.cache,'no-store');assert.equal(opts.headers.Authorization,'Bearer server-secret')
 }))
 assert.deepEqual(rows.map(x=>x.id),['resume-default','second']);assert.equal(rows[0].content,undefined);assert.equal(rows[0].revision,'revision1')
})
test('detail is parameterized and reflects fresh CMS edits; invalid IDs do not fetch',async()=>{
 const fresh=await getResume('resume-default',mock({...row,headline:'Changed',content:{profile:'Updated'}},url=>assert.equal(JSON.parse(url.searchParams.get('$id')),'resume-default')))
 assert.equal(fresh.headline,'Changed');assert.equal(fresh.content.profile,'Updated')
 assert.equal(await getResume('drafts.resume-default',mock(row,()=>assert.fail('invalid ID fetched'))),null)
 assert.equal(await getResume('resume-default',mock(null)),null)
 assert.equal(validId('bad"'),false)
})
test('API failure is distinct from an empty published collection',async()=>{
 assert.equal((await listResponse(mock([]))).status,200)
 assert.equal((await listResponse({fetcher:async()=>{throw Error('offline')}})).status,503)
})
test('viewer blocks untrusted photo URLs and escapes serialized CMS content',async()=>{
 const item=await getResume('resume-default',mock({...row,photoUrl:'https://example.com/x',accent:'red;evil',content:{profile:'</script><script>alert(1)</script>'}}))
 assert.equal(item.photoUrl,'');assert.equal(item.accent,'#dc3522')
 const template=await readFile(new URL('../lib/resume-template.html',import.meta.url),'utf8')
 const html=renderResume(template,item)
 assert.ok(!html.includes('</script><script>alert(1)'))
 assert.match(resumePolicy(html),/frame-ancestors 'self'/)
 assert.doesNotMatch(resumePolicy(html),/script-src[^;]*unsafe-inline/)
})

test('interactive viewer retains original controls and escapes injected document state',async()=>{
 const {Script}=await import('node:vm')
 const template=await readFile(new URL('../lib/resume-template.html',import.meta.url),'utf8')
 const html=renderResume(template,{...row,id:row._id,layout:'{"head":[1,2]}',content:{name:'</script><img onerror=bad>'}})
 const src=html.match(/<script id="app">([\s\S]*?)<\/script>/)[1]
 new Script(src)
 for(const control of ['Edit','Photo','Hover zoom','Move','Gravity','Reset layout','Generate link','Export PDF','Custom colour','Save draft'])assert.ok(src.includes(control),control)
 assert.match(src,/renderingMode:'invisible'/)
 assert.match(src,/P.link\(/)
 assert.doesNotMatch(html,/<img onerror=bad>/)
 assert.doesNotMatch(src,/window\.claude/)
 assert.match(src,/portfolio\.design/);assert.match(src,/portfolio\.preferences/)
 assert.match(resumePolicy(html),/matter\.min\.js/)
})
test('layout survives CMS read without exposing editor privileges',async()=>{
 const data=await getResume(row._id,mock({...row,layout:'{"h2":[12,35]}',editor:true,host:'https://invalid.test'}))
 assert.equal(data.layout,'{"h2":[12,35]}')
 assert.equal(data.editor,undefined)
 assert.equal(data.host,undefined)
})

test('photo is served on the same origin from only the published résumé asset, without sending credentials to CDN',async()=>{
 const request=new Request('https://portfolio.test/api/resumes/photo?id=resume-default')
 let count=0
 const jpeg=Buffer.from('/9j/2Q==','base64')
 const res=await photoResponse(request,{token:'server-secret',fetcher:async(url,opts)=>{
  count++
  if(count===1){assert.equal(new URL(url).searchParams.get('perspective'),'published');assert.equal(opts.headers.Authorization,'Bearer server-secret');return Response.json({result:row})}
  assert.equal(new URL(url).origin,'https://cdn.sanity.io');assert.equal(new URL(url).searchParams.get('fm'),'jpg');assert.equal(opts.redirect,'error');assert.equal(opts.headers,undefined)
  return new Response(jpeg,{headers:{'Content-Type':'image/jpeg'}})
 }})
 assert.equal(res.status,200);assert.equal(count,2);assert.equal(res.headers.get('content-type'),'image/jpeg');assert.deepEqual(Buffer.from(await res.arrayBuffer()),jpeg)
 const page=await resumeResponse(new Request('https://portfolio.test/resume?id=resume-default'),mock(row))
 assert.equal(page.status,200);assert.match(await page.text(),/\/api\/resumes\/photo\?id=resume-default/)
 assert.match(page.headers.get('Content-Security-Policy'),/img-src 'self'/)
 assert.equal(photoPath(row._id,row._rev),'/api/resumes/photo?id=resume-default&v=revision1')
})
test('photo endpoint prevents arbitrary fetches, invalid IDs and unsafe responses',async()=>{
 const req=new Request('https://portfolio.test/api/resumes/photo?id=resume-default')
 for(const photoUrl of ['https://example.com/a.jpg','https://cdn.sanity.io/images/other/production/abcdef-220x283.jpg','https://cdn.sanity.io/images/m85wpxjx/production/abcdef-220x283.svg']){
   assert.equal((await photoResponse(req,mock({...row,photoUrl}))).status,404)
 }
 let count=0
 assert.equal((await photoResponse(req,{fetcher:async()=>++count===1?Response.json({result:row}):new Response('<html>bad</html>',{headers:{'Content-Type':'text/html'}})})).status,502)
 assert.equal((await photoResponse(new Request('https://portfolio.test/api/resumes/photo?id=drafts.resume-default'),{fetcher:()=>assert.fail()})).status,404)
})
test('viewer follows saved design, palette, dark mode and custom colour without changing paper accent',async()=>{
 const {runInNewContext}=await import('node:vm')
 const template=await readFile(new URL('../lib/resume-template.html',import.meta.url),'utf8')
 const fn=template.match(/function portfolioTheme\(storage,systemDark\)\{[\s\S]*?\n\}/)[0]
 const settings={'portfolio.design':'windows','portfolio.dark':'1','portfolio.preferences.v1':'{"theme":2,"enabled":false}','portfolio.custom':'#123456'}
 const result=runInNewContext(fn+';JSON.stringify(portfolioTheme(storage,false))',{storage:{getItem:k=>settings[k]}})
 assert.deepEqual(JSON.parse(result),{design:'windows',theme:2,clear:false,dark:true,custom:'#123456'})
 const fallback=runInNewContext(fn+';JSON.stringify(portfolioTheme(storage,true))',{storage:{getItem:()=>null}})
 assert.deepEqual(JSON.parse(fallback),{design:'liquid',theme:0,clear:true,dark:true,custom:'#146c2e'})
 assert.match(template,/#r\{[^}]*background:#fff/)
 assert.match(template,/--ui-primary/);assert.match(template,/addEventListener\('storage',syncPortfolioTheme\)/)
 const home=await readFile(new URL('../public/portfolio.html',import.meta.url),'utf8')
 assert.match(home,/body\.rs-on\[data-design="liquid"\] #rs:before/)
 assert.match(home,/body\.rs-on\[data-design="windows"\] #rs \.rs-item/)
 assert.match(home,/changes:\{title:name\}/)
})
