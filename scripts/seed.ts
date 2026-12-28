import 'dotenv/config'
import {readFileSync} from 'node:fs'
import {createClient} from '@sanity/client'
import {seedDocuments} from '../packages/content/src/seed-data'
import {projectId,dataset,apiVersion} from '../packages/content/src/client'
const args=new Set(process.argv.slice(2))
if([...args].some(a=>!['--apply','--resume-only'].includes(a))) throw new Error('Usage: npm run seed [-- --apply] [--resume-only]')
const resumeDefault=JSON.parse(readFileSync(new URL('../seed/resume-default.json',import.meta.url),'utf8'))
const documents=args.has('--resume-only')?[resumeDefault]:[...seedDocuments,resumeDefault]
console.log(`Seed plan: ${documents.length} documents for ${projectId}/${dataset}. Existing documents are preserved.`)
if(!args.has('--apply')){
 console.log('Dry run; no data written. Pass --apply and configure SANITY_WRITE_TOKEN to import.')
 console.table(documents.map(({_id,_type})=>({_id,_type})))
}else{
 const token=process.env.SANITY_WRITE_TOKEN
 if(!token) throw new Error('Set SANITY_WRITE_TOKEN locally before applying seed data.')
 const client=createClient({projectId,dataset,apiVersion,useCdn:false,token})
 // createIfNotExists is idempotent; references and their targets are in the same transaction.
 const tx=client.transaction()
 for(const doc of documents) tx.createIfNotExists({...doc} as {_id:string;_type:string;[key:string]:unknown})
 const result=await tx.commit({visibility:'sync'})
 console.log('Seed transaction completed:',result.transactionId)
}

