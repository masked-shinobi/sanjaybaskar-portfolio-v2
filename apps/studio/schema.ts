import {defineField,defineType, type SchemaTypeDefinition} from 'sanity'
import {resume,resumeContent} from './resume'
import {AdminPasscodeInput} from './adminPasscodeInput'
const str=(name:string,title:string,required=false)=>defineField({name,title,type:'string',validation:r=>required?r.required():r})
const txt=(name:string,title:string,required=false)=>defineField({name,title,type:'text',rows:4,validation:r=>required?r.required():r})
const url=(name:string,title:string)=>defineField({name,title,type:'url',validation:r=>r.uri({scheme:['https','http']})})
const num=(name:string,title:string)=>defineField({name,title,type:'number'})
const flag=(name:string,title:string,initialValue=true)=>defineField({name,title,type:'boolean',initialValue})
const strings=(name:string,title:string)=>defineField({name,title,type:'array',of:[{type:'string'}]})
const image=(name:string,title:string)=>defineField({name,title,type:'image',options:{hotspot:true},fields:[str('alt','Alternative text',true)]})
const slug=defineField({name:'slug',title:'Slug',type:'slug',options:{source:'title'},validation:r=>r.required()})
const order=num('order','Display order')
const visible=flag('visible','Visible on website')
const body=defineField({name:'body',title:'Content',type:'array',of:[{type:'block'}, {type:'image',fields:[str('alt','Alternative text',true)]}]})
const seo=defineField({name:'seo',title:'SEO',type:'object',fields:[str('title','Page title'),txt('description','Meta description'),image('image','Social sharing image')]})
const ref=(name:string,title:string,type:string)=>defineField({name,title,type:'reference',to:[{type}]})
const period=()=>[str('start','Start (YYYY or YYYY-MM)',true),str('end','End (YYYY or YYYY-MM)'),flag('ongoing','Ongoing',false)]
const doc=(name:string,title:string,fields: ReturnType<typeof defineField>[],select:Record<string,string>={title:'title'}):SchemaTypeDefinition=>defineType({name,title,type:'document',fields,preview:{select}})
export const singletons=['profile','homepage','siteSettings','adminAccess']
export const sectionNames=['projects','about','skills','experience','education','achievements','certifications','activities','services','articles','contact']
export const schemaTypes:SchemaTypeDefinition[]=[
 resume, resumeContent,
 defineType({name:'adminAccess',title:'Admin access',type:'document',initialValue:{enabled:false},fields:[
  defineField({name:'enabled',title:'Enable hidden Studio shortcut',type:'boolean',initialValue:false,description:'Only enables the portfolio shortcut. Studio still requires your Sanity login.'}),
  defineField({name:'encryptedPasscode',title:'Six-digit passcode',type:'string',description:'Set or rotate the PIN using the encrypted input. Never enter a plaintext PIN in the dataset.',components:{input:AdminPasscodeInput},validation:r=>r.custom((value,context)=>{
   if (!value) return context.document?.enabled===true?'Set an encrypted passcode before enabling the shortcut.':true
   return /^rsa-oaep-v1:[A-Za-z0-9+/]{342}==$/u.test(value)||'Invalid encrypted passcode; use the input above.'
  })})
 ],preview:{prepare:()=>({title:'Admin access',subtitle:'Hidden Studio shortcut'})}}),
 doc('profile','Personal profile',[str('name','Full name',true),str('headline','Professional headline',true),str('availability','Availability'),txt('bio','Biography',true),image('portrait','Portrait'),defineField({name:'resume',title:'Résumé PDF',type:'file',options:{accept:'application/pdf'}}),num('leetcodeSolved','LeetCode problems (minimum)'),url('leetcodeUrl','LeetCode profile'),num('scholarshipYears','Merit scholarship years')],{title:'name',subtitle:'headline',media:'portrait'}),
 doc('homepage','Homepage',[str('title','Hero title',true),txt('intro','Hero introduction',true),str('eyebrow','Eyebrow'),str('primaryCta','Primary button label'),str('secondaryCta','Secondary button label'),defineField({name:'featuredProjects',title:'Featured projects (ordered)',type:'array',of:[{type:'reference',to:[{type:'project'}]}]}),seo]),
 doc('siteSettings','Site settings',[str('title','Site title',true),url('siteUrl','Canonical website URL'),url('github','GitHub'),url('linkedin','LinkedIn'),str('email','Public contact email'),defineField({name:'sections',title:'Sections (drag to reorder)',type:'array',of:[{type:'object',fields:[defineField({name:'key',title:'Section',type:'string',options:{list:sectionNames},validation:r=>r.required()}),flag('enabled','Enabled')],preview:{select:{title:'key',enabled:'enabled'},prepare:({title,enabled})=>({title,subtitle:enabled?'Visible':'Hidden'})}}],validation:r=>r.custom(v=>{const keys=(v??[]).map((x:any)=>x.key);return new Set(keys).size===keys.length||'Each section may appear only once'})}),seo]),
 doc('project','Projects',[str('title','Project name',true),slug,str('category','Category',true),txt('summary','Short description',true),strings('technologies','Technologies'),image('cover','Cover image'),defineField({name:'gallery',title:'Screenshots',type:'array',of:[{type:'image',options:{hotspot:true},fields:[str('alt','Alternative text',true)]}]}),url('repositoryUrl','Repository URL'),url('demoUrl','Live demo / marketplace'),txt('challenge','Problem / challenge'),txt('approach','Technical approach'),txt('outcome','Verified outcome'),body,order,visible,seo],{title:'title',subtitle:'category',media:'cover'}),
 doc('experience','Experience',[str('title','Position',true),str('organization','Organization',true),str('kind','Experience type'),...period(),strings('highlights','Responsibilities and contributions'),url('organizationUrl','Organization URL'),image('logo','Logo'),order,visible],{title:'organization',subtitle:'title',media:'logo'}),
 doc('education','Education',[str('title','Degree',true),str('institution','Institution',true),str('location','Location'),num('graduationYear','Expected graduation year'),num('cgpa','CGPA'),num('cgpaScale','CGPA scale'),strings('highlights','Academic achievements'),image('logo','Institution logo'),order,visible],{title:'institution',subtitle:'title',media:'logo'}),
 doc('skillCategory','Skill categories',[str('title','Category',true),strings('skills','Skills'),order,visible]),
 doc('certification','Certifications',[str('title','Certification',true),str('issuer','Issuer',true),num('year','Year'),url('credentialUrl','Credential verification URL'),image('certificate','Certificate image'),order,visible],{title:'title',subtitle:'issuer',media:'certificate'}),
 doc('achievement','Awards & achievements',[str('title','Recognition',true),str('organization','Event / organization',true),num('year','Year'),txt('summary','Description'),image('proof','Supporting image'),url('proofUrl','Verification link'),order,visible],{title:'title',subtitle:'organization',media:'proof'}),
 doc('activity','Activities',[str('title','Activity',true),str('role','Role',true),str('dateLabel','Date'),txt('summary','Description'),image('photo','Photo'),order,visible]),
 doc('service','Services & interests',[str('title','Title',true),defineField({name:'kind',title:'Classification',type:'string',options:{list:['service','researchInterest']},validation:r=>r.required()}),txt('summary','Short description',true),order,visible]),
 doc('post','Articles',[str('title','Article title',true),slug,txt('summary','Excerpt',true),defineField({name:'publishedAt',title:'Publication date',type:'datetime'}),image('cover','Cover'),body,order,visible,seo])
]


