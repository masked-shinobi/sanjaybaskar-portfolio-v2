import test from 'node:test'
import assert from 'node:assert/strict'
import {createResumeSaveHandler as makeSave} from '../lib/resume-save.mjs'
import {createResumeAuthHandler,getResumeAdminToken} from '../lib/resume-auth.mjs'
const origin='https://portfolio.test'
const config={password:'test-only-strong-password',token:'test-only-editor-token'}
const token='Bearer '+config.token
const login=await createResumeAuthHandler({getConfig:()=>config,checkLimit:()=>0})(new Request(origin+'/api/resumes/auth',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({password:config.password})}))
const cookie=login.headers.get('set-cookie').split(';')[0]
const createResumeSaveHandler=options=>makeSave({...options,authorize:r=>getResumeAdminToken(r,config)})
const body={id:'resume-default',revision:'revision1',changes:{headline:'Updated headline',accent:'#112233',showPhoto:true,layout:'{"head":[2,3]}',content:{name:'Sanjay',profile:'Updated profile'}}}
const request=(b=body,headers={})=>new Request(origin+'/api/resumes/save',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json',...headers},body:JSON.stringify(b)})
const row={_id:'resume-default',_type:'resume',visible:true,_rev:'revision1'}
test('rejects absent authorisation, cross-origin requests and invalid fields before network calls',async()=>{
 const handle=createResumeSaveHandler({fetcher:()=>assert.fail('unexpected upstream call')})
 assert.equal((await handle(request(body,{Cookie:'',Authorization:token}))).status,401)
 assert.equal((await handle(request(body,{Origin:'https://other.test'}))).status,403)
 assert.equal((await handle(request({...body,id:'drafts.resume-default'}))).status,400)
 assert.equal((await handle(request({...body,changes:{...body.changes,content:{privateKey:'bad'}}}))).status,400)
 assert.equal((await handle(request({...body,changes:{...body.changes,layout:'{"head":[1,"bad"]}'}}))).status,400)
})
test('published save uses the server token, narrow fields and revision-guarded patch',async()=>{
 let calls=0
 const handle=createResumeSaveHandler({fetcher:async(url,opts)=>{
  calls++
  assert.equal(opts.headers.Authorization,token)
  if(calls===1){assert.match(url,/data\/query\/production/);assert.equal(new URL(url).searchParams.get('perspective'),'raw');return Response.json({result:[row]})}
  assert.match(url,/data\/mutate\/production/)
  const m=JSON.parse(opts.body).mutations[0].patch
  assert.equal(m.id,body.id);assert.equal(m.ifRevisionID,'revision1')
  assert.deepEqual(Object.keys(m.set).sort(),['accent','content','headline','layout','showPhoto'])
  assert.equal(m.set.content.profile,'Updated profile')
  return Response.json({results:[{document:{_rev:'revision2'}}]})
 }})
 const r=await handle(request())
 assert.equal(r.status,200);assert.equal((await r.json()).revision,'revision2');assert.equal(calls,2)
})
test('refuses a stale version, a pending Studio draft, or an unrelated document',async()=>{
 for(const [rows,status] of [[[{...row,_rev:'old'}],409],[[row,{_id:'drafts.resume-default',_type:'resume'}],409],[[{...row,_type:'profile'}],404]]){
  let calls=0
  const handle=createResumeSaveHandler({fetcher:async()=>{calls++;return Response.json({result:rows})}})
  assert.equal((await handle(request())).status,status);assert.equal(calls,1)
 }
})
test('permission failures do not report success or leak upstream data',async()=>{
 let calls=0
 const handle=createResumeSaveHandler({fetcher:async()=>++calls===1?Response.json({result:[row]}):Response.json({secret:'do not echo'},{status:403})})
 const r=await handle(request())
 assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/do not echo/)
})
test('photo upload references the new asset and does not expose the server token',async()=>{
 let calls=0
 const handle=createResumeSaveHandler({fetcher:async(url,opts)=>{
  calls++
  if(calls===1)return Response.json({result:[row]})
  if(calls===2){assert.match(url,/assets\/images/);assert.equal(opts.headers['Content-Type'],'image/jpeg');return Response.json({document:{_id:'image-abcdef-220x283-jpg',url:'https://cdn.sanity.io/images/m85wpxjx/production/abcdef-220x283.jpg'}})}
  const m=JSON.parse(opts.body).mutations[0].patch
  assert.equal(m.set.photo.asset._ref,'image-abcdef-220x283-jpg')
  return Response.json({results:[{document:{_rev:'revision2'}}]})
 }})
 const r=await handle(request({...body,changes:{...body.changes,photo:'data:image/jpeg;base64,/9j/2Q=='}}))
 assert.equal(r.status,200);assert.equal(calls,3);const result=await r.json();assert.equal(result.photoUrl,'/api/resumes/photo?id=resume-default&v=revision2');assert.doesNotMatch(JSON.stringify(result),/test-only-editor-token/)
})

test('authenticated list rename only updates title with revision guard and stable ID',async()=>{
 let calls=0
 const handle=createResumeSaveHandler({fetcher:async(url,opts)=>{
  if(++calls===1)return Response.json({result:[row]})
  const patch=JSON.parse(opts.body).mutations[0].patch
  assert.deepEqual(patch,{id:body.id,ifRevisionID:'revision1',set:{title:'AI Developer'}})
  return Response.json({results:[{document:{_rev:'revision2'}}]})
 }})
 const rename={id:body.id,revision:body.revision,changes:{title:' AI Developer '}}
 assert.equal((await handle(request(rename,{Cookie:''}))).status,401)
 assert.equal((await handle(request({...rename,changes:{title:'Bad',visible:false}}))).status,400)
 assert.equal((await handle(request({...rename,changes:{title:'   '}}))).status,400)
 assert.equal((await handle(request({...rename,changes:{title:'x'.repeat(81)}}))).status,400)
 assert.equal((await handle(request(rename))).status,200)
 assert.equal(calls,2)
 const stale=createResumeSaveHandler({fetcher:async()=>Response.json({result:[{...row,_rev:'newer'}]})})
 assert.equal((await stale(request(rename))).status,409)
})
