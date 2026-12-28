import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {scriptJson} from './portfolio.mjs'

const endpoint = 'https://m85wpxjx.api.sanity.io/v2025-02-19/data/query/production'
const listQuery = '*[_type == "resume" && visible == true] | order(order asc, title asc, _id asc){_id,_rev,title,headline,accent}'
const detailQuery = '*[_type == "resume" && visible == true && _id == $id][0]{_id,_rev,title,headline,accent,showPhoto,layout,content,"photoUrl":photo.asset->url}'
export const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
export const accent = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#dc3522'
const text = (value,max) => typeof value === 'string' ? value.slice(0,max) : ''
async function read(query, params, {fetcher=fetch,token=process.env.SANITY_READ_TOKEN}={}) {
  const url = new URL(endpoint)
  url.searchParams.set('query',query)
  url.searchParams.set('perspective','published')
  for(const [key,value] of Object.entries(params))url.searchParams.set('$'+key,JSON.stringify(value))
  const res = await fetcher(url.href,{cache:'no-store',signal:AbortSignal.timeout(5000),headers:token?{Authorization:'Bearer '+token}:{}})
  if(!res.ok)throw Error('CMS unavailable')
  const data=await res.json()
  if(!Object.hasOwn(data,'result'))throw Error('Invalid CMS response')
  return data.result
}
function item(row) {
  if(!row||!validId(row._id)||!text(row.title,80).trim())return null
  return {id:row._id,revision:text(row._rev,128),title:text(row.title,80),headline:text(row.headline,160),accent:accent(row.accent)}
}
export async function listResumes(options){
  const rows=await read(listQuery,{},options)
  if(!Array.isArray(rows))throw Error('Invalid CMS response')
  return rows.map(item).filter(Boolean)
}
export async function getResume(id,options){
  if(!validId(id))return null
  const row=await read(detailQuery,{id},options)
  const meta=item(row)
  if(!meta||meta.id!==id)return null
  const content=Object.fromEntries(Object.entries(row.content||{}).filter(([key,value])=>/^[a-z][a-z0-9]{0,7}$/.test(key)&&typeof value==='string').map(([key,value])=>[key,text(value,5000)]))
  const photoUrl=typeof row.photoUrl==='string'&&photoPattern.test(row.photoUrl)?row.photoUrl:''
  return {...meta,revision:text(row._rev,128),content,layout:text(row.layout,1500),photoUrl,showPhoto:row.showPhoto===true}
}
export const photoPath=(id,revision='')=>'/api/resumes/photo?id='+encodeURIComponent(id)+'&v='+encodeURIComponent(revision)
const photoPattern=/^https:\/\/cdn\.sanity\.io\/images\/m85wpxjx\/production\/[A-Za-z0-9]+-\d+x\d+\.(?:jpg|jpeg|png|webp|gif|avif|tiff|pjpg)$/i
export async function photoResponse(request,{fetcher=fetch,token=process.env.SANITY_READ_TOKEN}={}){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
 const fail=status=>new Response(null,{status,headers})
 const id=new URL(request.url).searchParams.get('id')
 if(!validId(id))return fail(404)
 try{
  const row=await read('*[_type == "resume" && visible == true && _id == $id][0]{_id,"photoUrl":photo.asset->url}',{id},{fetcher,token})
  if(row?._id!==id||typeof row.photoUrl!=='string'||!photoPattern.test(row.photoUrl))return fail(404)
  const url=new URL(row.photoUrl)
  url.searchParams.set('w','600');url.searchParams.set('h','800');url.searchParams.set('fit','max');url.searchParams.set('fm','jpg')
  // No CMS credentials are forwarded to the CDN. Disallow redirects and oversized or non-image bodies.
  const response=await fetcher(url.href,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)})
  if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='image/jpeg'||!response.body)return fail(502)
  const reader=response.body.getReader();const parts=[];let size=0
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2*1024*1024){await reader.cancel();return fail(502)}parts.push(value)}}finally{reader.releaseLock()}
  const bytes=Buffer.concat(parts)
  if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return fail(502)
  return new Response(bytes,{headers:{...headers,'Content-Type':'image/jpeg'}})
 }catch{return fail(502)}
}
export const listResponse = async options => {
  try{return Response.json(await listResumes(options),{headers:{'Cache-Control':'no-store'}})}
  catch{return Response.json({error:'Résumés are temporarily unavailable.'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
export function renderResume(template,data){
  return template.replace(/(<script id="state" type="application\/json">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+scriptJson(data)+b)
}
export function resumePolicy(html){
  const hashes=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'")
  return ["default-src 'none'","base-uri 'none'","object-src 'none'","frame-ancestors 'self'","form-action 'none'","script-src https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js "+hashes.join(' '),"script-src-attr 'none'","style-src 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","img-src 'self' data: blob: https://cdn.sanity.io","connect-src 'self' https://cdn.sanity.io","frame-src 'self' blob:"].join('; ')
}
export async function resumeResponse(request,options){
  const headers={'Cache-Control':'no-store','X-Frame-Options':'SAMEORIGIN','X-Robots-Tag':'noindex, nofollow'}
  try{
    const data=await getResume(new URL(request.url).searchParams.get('id'),options)
    if(!data)return new Response('Résumé not found.',{status:404,headers})
    const template=await readFile(join(process.cwd(),'lib','resume-template.html'),'utf8')
    const html=renderResume(template,{...data,photoUrl:data.photoUrl?photoPath(data.id,data.revision):''})
    return new Response(html,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':resumePolicy(html)}})
  }catch{return new Response('Résumé temporarily unavailable. Please try again.',{status:503,headers})}
}
