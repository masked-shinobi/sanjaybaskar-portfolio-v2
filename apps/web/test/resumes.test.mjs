import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {listResumes,getResume,listResponse,renderResume,resumePolicy,validId} from '../lib/resumes.mjs'
const row={_id:'resume-default',title:'Software Engineering',headline:'Original',accent:'#112233',content:{name:'Sanjay',profile:'Original'},photoUrl:'https://cdn.sanity.io/images/m85wpxjx/production/example.jpg',showPhoto:true}
const mock=(result,inspect=()=>{})=>({token:'server-secret',fetcher:async (url,opts)=>{inspect(new URL(url),opts);return Response.json({result})}})
test('published-only list, server token, no cache and multiple variants',async()=>{
 const rows=await listResumes(mock([row,{...row,_id:'second',title:'AI'}, {...row,_id:'drafts.example'}],(url,opts)=>{
  assert.equal(url.searchParams.get('perspective'),'published');assert.match(url.searchParams.get('query'),/visible == true/);assert.equal(opts.cache,'no-store');assert.equal(opts.headers.Authorization,'Bearer server-secret')
 }))
 assert.deepEqual(rows.map(x=>x.id),['resume-default','second']);assert.equal(rows[0].content,undefined)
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
 assert.doesNotMatch(src,/portfolio\.design|portfolio\.preferences|window\.claude/)
 assert.match(resumePolicy(html),/matter\.min\.js/)
})
test('layout survives CMS read without exposing editor privileges',async()=>{
 const data=await getResume(row._id,mock({...row,layout:'{"h2":[12,35]}',editor:true,host:'https://invalid.test'}))
 assert.equal(data.layout,'{"h2":[12,35]}')
 assert.equal(data.editor,undefined)
 assert.equal(data.host,undefined)
})
