import assert from 'node:assert/strict'
import {test} from 'node:test'
import {seedDocuments} from '../packages/content/src/seed-data'
import {coverFallback,availableLinks,portraitFallback} from '../packages/content/src/placeholders'
import type {Project,Homepage} from '../packages/content/src/models'
test('all seed IDs unique and featured references resolve',()=>{
 const ids=seedDocuments.map(d=>d._id);assert.equal(new Set(ids).size,ids.length)
 const home=seedDocuments.find(d=>d._type==='homepage') as Homepage
 assert.equal(home.featuredProjects?.length,3)
 for(const ref of home.featuredProjects??[])assert.ok(ids.includes(ref._ref))
})
test('six projects with unique slugs, no invented images or links',()=>{
 const projects=seedDocuments.filter((d):d is Project=>d._type==='project')
 assert.equal(projects.length,6);assert.equal(new Set(projects.map(p=>p.slug.current)).size,6)
 for(const p of projects){assert.ok(!p.cover);assert.deepEqual(availableLinks(p),{repository:null,demo:null});assert.equal(coverFallback(p).title,p.title)}
 assert.equal(portraitFallback(null),'SB')
})
test('singletons are fixed and seven skill categories exist',()=>{
 for(const type of ['profile','homepage','siteSettings'])assert.equal(seedDocuments.filter(d=>d._type===type&&d._id===type).length,1)
 assert.equal(seedDocuments.filter(d=>d._type==='skillCategory').length,7)
})
import {parse,evaluate} from 'groq-js'
import {portfolioQuery,projectBySlugQuery,postBySlugQuery} from '../packages/content/src/queries'
import {enabledSections} from '../packages/content/src/placeholders'
test('GROQ returns seeded content and preserves featured ordering',async()=>{
 const content=await (await evaluate(parse(portfolioQuery),{dataset:seedDocuments})).get()
 assert.equal(content.projects.length,6)
 assert.deepEqual(content.featuredProjects.map((p:Project)=>p._id),['project.trashnetx','project.storeit','project.resume'])
 assert.equal(content.posts.length,0)
 assert.ok(!enabledSections(content).includes('articles'))
})
test('hidden projects and future articles stay out of public queries',async()=>{
 const dataset=seedDocuments.map(d=>d._id==='project.trashnetx'?{...d,visible:false}:d)
 const content=await (await evaluate(parse(portfolioQuery),{dataset})).get()
 assert.equal(content.projects.length,5)
 assert.equal(content.featuredProjects.length,2)
 const detail=await (await evaluate(parse(projectBySlugQuery),{dataset,params:{slug:'trashnetx'}})).get()
 assert.equal(detail,null)
 const post=await (await evaluate(parse(postBySlugQuery),{dataset:[{_id:'post.future',_type:'post',slug:{current:'future'},publishedAt:'2099-01-01T00:00:00Z'}],params:{slug:'future'}})).get()
 assert.equal(post,null)
})
test('empty dataset yields null singletons and arrays',async()=>{
 const content=await (await evaluate(parse(portfolioQuery),{dataset:[]})).get()
 assert.equal(content.profile,null);assert.equal(content.homepage,null);assert.equal(content.settings,null)
 assert.deepEqual(content.projects,[]);assert.deepEqual(content.featuredProjects,[])
})
