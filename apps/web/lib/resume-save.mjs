import {validId,photoPath} from './resumes.mjs'
import {getResumeAdminToken,sameOrigin} from './resume-auth.mjs'
const origin='https://m85wpxjx.api.sanity.io/v2025-02-19'
const dataset='production'
const keys=new Set('name adr tel mail web git in h1 profile h2 pr1 pr2 h3 at aw ao ad al bt bw bo bd bl ct cw co cd cl dt dw do dd dl h4 sk1 sk2 h5 r1h r1 r2h r2 r3h r3 h6 cert f1 f2 f3'.split(' '))
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
function validate(body){
 if(!body||!validId(body.id)||typeof body.revision!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(body.revision))throw Error()
 const c=body.changes
 // Rename is a narrow, standalone title-only mutation; never overwrites the paper.
 if(c&&typeof c==='object'&&!Array.isArray(c)&&Object.hasOwn(c,'title')){
  if(Object.keys(c).length!==1||typeof c.title!=='string'||!c.title.trim()||c.title.trim().length>80||/[\x00-\x1f\x7f]/.test(c.title))throw Error()
  return {id:body.id,revision:body.revision,photo:null,set:{title:c.title.trim()}}
 }
 if(!c||typeof c.headline!=='string'||!c.headline.trim()||c.headline.length>160||typeof c.accent!=='string'||!/^#[0-9a-f]{6}$/i.test(c.accent)||typeof c.showPhoto!=='boolean'||typeof c.layout!=='string'||c.layout.length>1500)throw Error()
 const layout=JSON.parse(c.layout)
 if(!layout||Array.isArray(layout)||typeof layout!=='object')throw Error()
 for(const [k,v] of Object.entries(layout))if(!/^(head|h[1-6]|[abcd]t)$/.test(k)||!Array.isArray(v)||v.length!==2||!v.every(x=>Number.isFinite(x)&&Math.abs(x)<5000))throw Error()
 if(!c.content||typeof c.content!=='object'||Array.isArray(c.content))throw Error()
 const content={_type:'resumeContent'}
 for(const [k,v] of Object.entries(c.content)){
  if(!keys.has(k)||typeof v!=='string'||v.length>5000)throw Error()
  content[k]=v
 }
 let photo=null
 if(c.photo!==undefined){
  if(typeof c.photo!=='string'||c.photo.length>250000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(c.photo))throw Error()
  photo=Buffer.from(c.photo.split(',')[1],'base64')
  if(photo[0]!==255||photo[1]!==216||photo[2]!==255)throw Error()
 }
 return {id:body.id,revision:body.revision,photo,set:{headline:c.headline,accent:c.accent,showPhoto:c.showPhoto,layout:JSON.stringify(layout),content}}
}
async function boundedJson(request){
 const reader=request.body?.getReader();if(!reader)throw Error()
 let bytes=0,parts=[]
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>650000){await reader.cancel();throw Error()}parts.push(value)}}finally{reader.releaseLock()}
 return JSON.parse(Buffer.concat(parts).toString('utf8'))
}
export function createResumeSaveHandler({fetcher=fetch,authorize=getResumeAdminToken}={}){
 return async request=>{
  if(!sameOrigin(request))return json(403,{error:'Invalid request origin.'})
  const token=authorize(request)
  if(!token)return json(401,{error:'Admin session expired. Log in again to save.'})
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json(415,{error:'Invalid request format.'})
  let data
  try{data=validate(await boundedJson(request))}catch{return json(400,{error:'Invalid résumé fields or layout.'})}
  const call=(url,options={})=>fetcher(url,{...options,headers:{Authorization:'Bearer '+token,...options.headers},cache:'no-store',signal:AbortSignal.timeout(15000)})
  try{
   const url=new URL(origin+'/data/query/'+dataset)
   url.searchParams.set('query','*[_id in [$id,$draft]]{_id,_type,_rev,visible}')
   url.searchParams.set('$id',JSON.stringify(data.id))
   url.searchParams.set('$draft',JSON.stringify('drafts.'+data.id))
   url.searchParams.set('perspective','raw')
   const response=await call(url.href)
   if(!response.ok)return json(503,{error:'Could not authorize with Sanity. Check the server configuration.'})
   const {result}=await response.json()
   const current=result.find(r=>r._id===data.id&&r._type==='resume'&&r.visible===true)
   if(!current)return json(404,{error:'Published résumé unavailable.'})
   if(current._rev!==data.revision||result.some(r=>r._id==='drafts.'+data.id))return json(409,{error:'The résumé has changed or has a Studio draft. Resolve the draft or reload before saving.'})
   let photoUrl
   if(data.photo){
    const upload=await call(origin+'/assets/images/'+dataset+'?filename=resume-portrait.jpg',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:data.photo})
    if(!upload.ok)return json(503,{error:'Could not upload the photograph. Check the server’s Sanity write token permissions.'})
    const asset=(await upload.json()).document
    if(!asset||!/^image-[a-f0-9]+-\d+x\d+-jpg$/.test(asset._id||''))throw Error()
    data.set.photo={_type:'image',asset:{_type:'reference',_ref:asset._id}}
    photoUrl=true
   }
   const mutation=await call(origin+'/data/mutate/'+dataset+'?returnDocuments=true&visibility=sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mutations:[{patch:{id:data.id,ifRevisionID:data.revision,set:data.set}}]})})
   if(!mutation.ok)return json(mutation.status===409?409:503,{error:mutation.status===409?'The résumé changed. Reload before saving.':'Sanity did not save the résumé. Check the server’s Sanity write token permissions.'})
   const saved=(await mutation.json()).results?.[0]?.document
   if(!saved?._rev)throw Error()
   return json(200,{revision:saved._rev,...(photoUrl&&{photoUrl:photoPath(data.id,saved._rev)})})
  }catch{return json(503,{error:'Save could not be confirmed. Reload and check before retrying.'})}
 }
}
