import test from 'node:test'
import assert from 'node:assert/strict'
import {createResumeAuthHandler,getResumeAdminToken} from '../lib/resume-auth.mjs'
const origin='https://portfolio.test'
const config={password:'test-only-strong-password',token:'test-only-editor-token'}
const now=Date.now()
const auth=(options={})=>createResumeAuthHandler({getConfig:()=>config,checkLimit:()=>0,now:()=>now,...options})
const request=(method='POST',body={password:config.password},headers={},base=origin)=>new Request(base+'/api/resumes/auth',{method,headers:{Origin:base,'Content-Type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(body)}:{})})
const loggedIn=async()=>{
 const response=await auth()(request())
 assert.equal(response.status,200)
 assert.deepEqual(await response.json(),{admin:true})
 return response.headers.get('set-cookie')
}
test('login returns only an opaque cookie with secure scope, no secrets',async()=>{
 const raw=await loggedIn()
 assert.match(raw,/^__Secure-resume-admin=/)
 assert.match(raw,/; Path=\/api\/resumes; HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/)
 assert.ok(!raw.includes(config.token)&&!raw.includes(config.password))
 const Cookie=raw.split(';')[0]
 const check=await auth()(request('GET',null,{Cookie}))
 assert.deepEqual(await check.json(),{admin:true})
 assert.equal(getResumeAdminToken(request('GET',null,{Cookie}),config,now),config.token)
})
test('wrong password, absent config, weak password, cross-origin and non-HTTPS fail',async()=>{
 for(const [handler,req,status] of [
 [auth(),request('POST',{password:'no'}),401],
 [auth({getConfig:()=>({password:'weak',token:config.token})}),request(),503],
 [auth({getConfig:()=>({password:config.password})}),request(),503],
 [auth(),request('POST',undefined,{Origin:'https://other.test'}),403],
 [auth(),request('POST',undefined,{},'http://portfolio.test'),403],
 [auth({checkLimit:()=>100}),request(),429],
 [auth(),request('POST',{password:'x'.repeat(3000)}),400],
 ]){
 const result=await handler(req)
 assert.equal(result.status,status);assert.equal(result.headers.get('set-cookie'),null)
 }
})
test('tampered, expired, duplicate or rotated sessions cannot authorize a save',async()=>{
 const Cookie=(await loggedIn()).split(';')[0]
 const req=request('GET',null,{Cookie})
 const invalid=[
 [request('GET',null,{Cookie:Cookie.slice(0,-2)+'xx'}),config,now],
 [req,config,now+8*60*60*1000],
 [req,{...config,password:'different-long-password'},now],
 [req,{...config,token:'different-editor-token'},now],
 [request('GET',null,{Cookie:Cookie+'; '+Cookie}),config,now],
 [request('GET'),config,now]
 ]
 for(const args of invalid)assert.equal(getResumeAdminToken(...args),null)
})
test('logout clears the cookie, cross-origin logout does not',async()=>{
 const Cookie=(await loggedIn()).split(';')[0]
 const blocked=await auth()(request('DELETE',null,{Cookie,Origin:'https://other.test'}))
 assert.equal(blocked.status,403);assert.equal(blocked.headers.get('set-cookie'),null)
 const result=await auth()(request('DELETE',null,{Cookie}))
 assert.equal(result.status,200)
 assert.match(result.headers.get('set-cookie'),/Max-Age=0/)
 assert.deepEqual(await (await auth()(request('GET'))).json(),{admin:false})
})
