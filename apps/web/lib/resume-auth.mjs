import {createHash, createHmac, randomBytes, timingSafeEqual} from 'node:crypto'
import {createAttemptLimiter} from './admin-access.mjs'

const lifetime = 8 * 60 * 60
const limiter = createAttemptLimiter({limit: 5, windowMs: 15 * 60 * 1000})
const digest = value => createHash('sha256').update(value).digest()
const config = () => ({password: process.env.RESUME_ADMIN_PASSWORD, token: process.env.SANITY_WRITE_TOKEN})
const ready = c => typeof c?.password === 'string' && c.password.length >= 16 && c.password.length <= 256 && typeof c.token === 'string' && /^[A-Za-z0-9._~+/=-]{12,2048}$/.test(c.token)
const signature = (value,c) => createHmac('sha256', c.token).update('resume-session-v1\0'+c.password+'\0'+value).digest('base64url')
const local = request => {
  const url = new URL(request.url)
  return url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname) && !process.env.VERCEL
}
const secure = request => new URL(request.url).protocol === 'https:' || local(request)
const cookieName = request => local(request) ? 'resume-admin-local' : '__Secure-resume-admin'
const cookie = (request,value,age) => cookieName(request)+'='+value+'; Path=/api/resumes; HttpOnly; SameSite=Strict; Max-Age='+age+(local(request)?'':'; Secure')
export const sameOrigin = request => request.headers.get('origin') === new URL(request.url).origin && (!request.headers.get('sec-fetch-site') || request.headers.get('sec-fetch-site') === 'same-origin')

export function getResumeAdminToken(request,c=config(),now=Date.now()) {
  if(!secure(request)||!ready(c))return null
  const name=cookieName(request)+'='
  const matches=(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(name))
  if(matches.length!==1)return null
  const value=matches[0].slice(name.length)
  const match=/^(\d{10,12})\.([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/.exec(value)
  if(!match)return null
  const expiry=Number(match[1]),seconds=Math.floor(now/1000)
  if(expiry<=seconds||expiry>seconds+lifetime)return null
  const expected=signature(match[1]+'.'+match[2],c)
  return timingSafeEqual(Buffer.from(expected),Buffer.from(match[3]))?c.token:null
}
const json=(status,body,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow',...headers}})
async function readPassword(request){
  const reader=request.body?.getReader()
  if(!reader)throw Error()
  const parts=[];let size=0
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();throw Error()}parts.push(value)}}finally{reader.releaseLock()}
  const body=JSON.parse(Buffer.concat(parts).toString('utf8'))
  if(typeof body?.password!=='string'||body.password.length>256)throw Error()
  return body.password
}

export function createResumeAuthHandler({getConfig=config,checkLimit=limiter,now=Date.now}={}){
 return async request=>{
  if(!secure(request))return json(403,{error:'HTTPS is required.'})
  const c=getConfig()
  if(request.method==='GET')return json(200,{admin:!!getResumeAdminToken(request,c,now())})
  if(!sameOrigin(request))return json(403,{error:'Invalid request origin.'})
  if(request.method==='DELETE')return json(200,{admin:false},{'Set-Cookie':cookie(request,'',0)})
  if(request.method!=='POST')return json(405,{error:'Method not allowed.'})
  if(!ready(c))return json(503,{error:'Résumé admin is not configured. Add the server environment variables.'})
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json(415,{error:'Invalid request format.'})
  const key=(process.env.VERCEL?request.headers.get('x-forwarded-for')?.split(',')[0].trim():null)||'local'
  const retry=checkLimit(key.slice(0,100))
  if(retry)return json(429,{error:'Too many attempts. Try again later.'},{'Retry-After':String(retry)})
  let supplied
  try{supplied=await readPassword(request)}catch{return json(400,{error:'Invalid password input.'})}
  if(!timingSafeEqual(digest(supplied),digest(c.password)))return json(401,{error:'Incorrect password.'})
  const value=(Math.floor(now()/1000)+lifetime)+'.'+randomBytes(32).toString('base64url')
  return json(200,{admin:true},{'Set-Cookie':cookie(request,value+'.'+signature(value,c),lifetime)})
 }
}
