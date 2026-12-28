import {useEffect,useRef,useState} from 'react'
import {useClient} from 'sanity'
import template from '../web/lib/resume-template.html?raw'
import seed from '../../seed/resume-default.json'

type Resume = typeof seed & {_rev:string;layout?:string;photoUrl?:string}
const valid = /^[a-zA-Z0-9_-]{1,128}$/
const fields = Object.keys(seed.content).filter(k=>k!=='_type')
const query = '*[_type=="resume" && _id in [$id,$draft]]{_id,_rev,title,headline,content,layout,accent,showPhoto,photo,"photoUrl":photo.asset->url}'
export function ResumeEditor(){
  const client=useClient({apiVersion:'2025-02-19'})
  const [id,setId]=useState(()=>new URLSearchParams(location.search).get('id')||'')
  const [items,setItems]=useState<{_id:string;title:string}[]>([])
  const [status,setStatus]=useState('')
  const [source,setSource]=useState('')
  const [reload,setReload]=useState(0)
  const frame=useRef<HTMLIFrameElement>(null)
  useEffect(()=>{
    client.fetch('*[_type=="resume"] | order(title asc){_id,title}',{}, {perspective:'drafts'}).then(setItems).catch(()=>setStatus('Unable to load résumés.'))
  },[client])
  useEffect(()=>{
    setSource('')
    if(!valid.test(id))return
    let active=true,busy=false
    const draft='drafts.'+id
    let current:Resume|undefined
    setStatus('Loading…')
    client.fetch<Resume[]>(query,{id,draft},{perspective:'raw'}).then(rows=>{
      if(!active)return
      current=rows.find(row=>row._id===draft)||rows.find(row=>row._id===id)
      if(!current){setStatus('Résumé unavailable. Choose another document.');return}
      const state=JSON.stringify({...current,id,editor:true,host:location.origin}).replaceAll('<','\\u003c')
      setSource(template.replace('type="application/json">{}</script>',()=> 'type="application/json">'+state+'</script>'))
      setStatus('')
    }).catch(()=>{if(active)setStatus('Unable to load this résumé.')})
    async function receive(event:MessageEvent){
      if(!current||!active||busy||event.origin!=='null'||event.source!==frame.current?.contentWindow)return
      if(event.data?.type==='resume:discard'){setReload(n=>n+1);return}
      if(event.data?.type!=='resume:save')return
      busy=true
      const reply=(type:string,message='')=>{if(active)frame.current?.contentWindow?.postMessage({type,message},'*')}
      try{
        const c=event.data.changes
        if(typeof c.headline!=='string'||!c.headline.trim()||c.headline.length>160||!/^#[0-9a-f]{6}$/i.test(c.accent)||typeof c.layout!=='string'||c.layout.length>1500)throw Error()
        const content:Record<string,string>={_type:'resumeContent'}
        for(const key of fields){
          const value=c.content[key]??''
          if(typeof value!=='string'||value.length>5000)throw Error()
          if(value)content[key]=value
        }
        const changes:Record<string,unknown>={content,headline:c.headline,accent:c.accent,showPhoto:c.showPhoto===true,layout:c.layout}
        if(c.photo){
          if(typeof c.photo!=='string'||c.photo.length>250000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(c.photo))throw Error()
          const file=await (await fetch(c.photo)).blob()
          const asset=await client.assets.upload('image',file,{filename:'resume-portrait.jpg'})
          changes.photo={_type:'image',asset:{_type:'reference',_ref:asset._id}}
        }
        if(!active)return
        if(current._id===draft){
          const saved=await client.patch(draft).ifRevisionId(current._rev).set(changes).commit()
          current={...current,_rev:saved._rev}
        }else{
          const published=await client.getDocument(id)
          if(!published||published._type!=='resume'||published._rev!==current._rev)throw Error()
          const {_rev,_createdAt,_updatedAt,...rest}=published
          const saved=await client.create({...rest,...changes,_type:'resume',_id:draft})
          current={...current,_id:draft,_rev:saved._rev}
        }
        reply('resume:saved')
        setStatus('Draft saved. Open the document to review and publish.')
      }catch{
        reply('resume:error','Save failed. Check your permissions or reload if the document changed.')
      }finally{busy=false}
    }
    window.addEventListener('message',receive)
    return ()=>{active=false;window.removeEventListener('message',receive)}
  },[client,id,reload])
  return <div style={{height:'100%',display:'flex',flexDirection:'column'}}>
    <div style={{padding:12,display:'flex',gap:16,flexWrap:'wrap',alignItems:'center'}}>
      <select aria-label="Choose résumé" value={id} onChange={e=>setId(e.target.value)}>
        <option value="">Choose résumé</option>
        {items.map(item=><option key={item._id} value={item._id}>{item.title}</option>)}
      </select>
      <a href="/intent/create/type=resume">New résumé</a>
      {valid.test(id)&&<a href={'/intent/edit/id='+id+';type=resume'}>Review, rename or publish</a>}
      <span role="status">{status}</span>
    </div>
    {source&&<iframe key={id+reload} title="Visual résumé editor" ref={frame} sandbox="allow-scripts allow-downloads allow-modals allow-popups" srcDoc={source} style={{flex:1,border:0,width:'100%',minHeight:420}}/>}
  </div>
}
