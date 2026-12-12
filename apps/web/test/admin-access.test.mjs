import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {encryptAdminPasscode} from '../../studio/adminPasscodeCrypto.ts'
import {createAdminHandler, createAttemptLimiter, getAdminAccess, verifyAdminPasscode, STUDIO_URL} from '../lib/admin-access.mjs'
import {parseTemplate, renderPortfolio} from '../lib/portfolio.mjs'

const {publicKey,privateKey} = generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{format:'jwk'},privateKeyEncoding:{format:'jwk'}})
const key = JSON.stringify(privateKey), pub = JSON.stringify(publicKey)
const pin = '012345'
const encryptedPasscode = await encryptAdminPasscode(pin,pub)
const config = {enabled:true,encryptedPasscode}
const origin = 'https://www.sanjaybaskar.me'
const req = (body, headers={}) => new Request(origin+'/api/admin-access',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)})
const handler = options => createAdminHandler({getConfig:async()=>config,privateKey:()=>key,checkLimit:()=>0,...options})

test('Studio encryption is randomized, interoperable and preserves leading zeroes',async()=>{
  assert.ok(encryptedPasscode.startsWith('rsa-oaep-v1:'))
  assert.notEqual(encryptedPasscode,await encryptAdminPasscode(pin,pub))
  assert.equal(verifyAdminPasscode(pin,config,key),true)
  assert.equal(verifyAdminPasscode('012346',config,key),false)
  for(const invalid of ['12345','1234567','a12345','',123456]) assert.equal(verifyAdminPasscode(invalid,config,key),false)
  await assert.rejects(encryptAdminPasscode('12345',pub))
  await assert.rejects(encryptAdminPasscode(pin,key))
})

test('disabled, absent and corrupted keys/ciphertext all fail closed',()=>{
  for(const [cfg,secret] of [[null,key],[{...config,enabled:false},key],[config,''],[config,'bad'],[{...config,encryptedPasscode:pin},key],[{...config,encryptedPasscode:'rsa-oaep-v1:'+ 'A'.repeat(342)+'=='},key]]) assert.equal(verifyAdminPasscode(pin,cfg,secret),false)
})

test('POST accepts correct passcode and redirects only to fixed Studio URL',async()=>{
  const result=await handler({getConfig:async()=>({...config,studioUrl:'https://evil.example/'})})(req({pin}))
  assert.equal(result.status,200)
  assert.deepEqual(await result.json(),{ok:true,url:STUDIO_URL})
  assert.equal(result.headers.get('cache-control'),'no-store')
  const denied=await handler()(req({pin:'999999'}))
  assert.equal(denied.status,401);assert.deepEqual(await denied.json(),{ok:false})
})

test('origin, content type, malformed or oversized input and missing configuration are rejected',async()=>{
  assert.equal((await handler()(req({pin},{origin:'https://evil.example'}))).status,403)
  assert.equal((await handler()(req({pin},{'sec-fetch-site':'cross-site'}))).status,403)
  assert.equal((await handler()(req({pin},{'content-type':'text/plain'}))).status,415)
  for(const body of ['{',null,{}, {pin:123456}, {pin:'12345'}, {pin:'9'.repeat(500)}]) assert.equal((await handler()(req(body))).status,400)
  assert.equal((await handler({privateKey:()=>''})(req({pin}))).status,503)
  assert.equal((await handler({getConfig:async()=>null})(req({pin}))).status,503)
  assert.equal((await handler({getConfig:async()=>{throw Error('failure')}})(req({pin}))).status,503)
})

test('attempt limiter blocks sixth request and resets after five minutes',async()=>{
  let time=1;const limit=createAttemptLimiter({now:()=>time});const gate=handler({checkLimit:limit});
  for(let i=0;i<5;i++) assert.equal((await gate(req({pin:'999999'}))).status,401)
  const limited=await gate(req({pin}));assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'300')
  time+=300000;assert.equal((await gate(req({pin}))).status,200)
})

test('admin query is separate, published and uncached; frontend query excludes admin settings',async()=>{
  const found=await getAdminAccess('test-token',async(url,options)=>{
    const parsed=new URL(url)
    assert.equal(parsed.searchParams.get('perspective'),'published')
    assert.match(parsed.searchParams.get('query'),/_id == "adminAccess"/)
    assert.equal(options.cache,'no-store');assert.equal(options.headers.Authorization,'Bearer test-token')
    return Response.json({result:config})
  });assert.deepEqual(found,config)
  const template=parseTemplate(await readFile(new URL('../public/portfolio.html',import.meta.url),'utf8'))
  const query=new URL(template.endpoint).searchParams.get('query')
  assert.doesNotMatch(query,/adminAccess|encryptedPasscode|cgpa/i)
  assert.doesNotMatch(renderPortfolio(template,[...template.snapshot,{_type:'adminAccess',_id:'adminAccess',...config}]),/rsa-oaep-v1:|ADMIN_ACCESS_PRIVATE_KEY|encryptedPasscode/)
})
