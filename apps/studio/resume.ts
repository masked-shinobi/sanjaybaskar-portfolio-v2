import {defineField, defineType} from 'sanity'
import defaultResume from '../../seed/resume-default.json'

const groups: {name:string;title:string;fields:[string,string][]}[] = [
  {name: "header", title: "Personal details", fields: [["name", "Full name"], ["adr", "Education / address line"], ["tel", "Telephone"], ["mail", "Email"], ["web", "Website (without https://)"], ["git", "GitHub username"], ["in", "LinkedIn profile slug"]]},
  {name: "profile", title: "Profile", fields: [["h1", "Heading"], ["profile", "Profile summary"]]},
  {name: "projects", title: "Projects", fields: [["h2", "Heading"], ["pr1", "Projects — left column"], ["pr2", "Projects — right column"]]},
  {name: "experience", title: "Experience", fields: [["h3", "Heading"], ["at", "Experience 1 — Role"], ["aw", "Experience 1 — Location / type"], ["ao", "Experience 1 — Organization"], ["ad", "Experience 1 — Dates"], ["al", "Experience 1 — Highlights"], ["bt", "Experience 2 — Role"], ["bw", "Experience 2 — Location / type"], ["bo", "Experience 2 — Organization"], ["bd", "Experience 2 — Dates"], ["bl", "Experience 2 — Highlights"], ["ct", "Experience 3 — Role"], ["cw", "Experience 3 — Location / type"], ["co", "Experience 3 — Organization"], ["cd", "Experience 3 — Dates"], ["cl", "Experience 3 — Highlights"], ["dt", "Experience 4 — Role"], ["dw", "Experience 4 — Location / type"], ["do", "Experience 4 — Organization"], ["dd", "Experience 4 — Dates"], ["dl", "Experience 4 — Highlights"]]},
  {name: "skills", title: "Skills", fields: [["h4", "Heading"], ["sk1", "Skills — left column"], ["sk2", "Skills — right column"]]},
  {name: "research", title: "Research & activities", fields: [["h5", "Heading"], ["r1h", "Research subheading"], ["r1", "Research entries"], ["r2h", "Committee subheading"], ["r2", "Committee entries"], ["r3h", "Activities subheading"], ["r3", "Activity entries"]]},
  {name: "certs", title: "Certifications", fields: [["h6", "Heading"], ["cert", "Certifications and achievements"]]},
  {name: "footer", title: "Footer", fields: [["f1", "Date label"], ["f2", "Footer text"], ["f3", "Page label"]]},
]
const long = new Set(['profile','pr1','pr2','al','bl','cl','dl','sk1','sk2','r1','r2','r3','cert'])
export const resumeContent = defineType({
  name:'resumeContent', title:'Résumé content', type:'object',
  fieldsets: groups.map(({name,title})=>({name,title,options:{collapsible:true,collapsed:name!=='header'}})),
  fields: groups.flatMap(({name,fields})=>fields.map(([key,title])=>long.has(key)
    ? defineField({name:key,title,type:'text',fieldset:name,description:'One item per line for lists. Use **bold** to emphasize words.',validation:r=>r.max(5000)})
    : defineField({name:key,title,type:'string',fieldset:name,description:'Use **bold** where needed.',validation:r=>r.max(5000)})))
})
export const resume = defineType({
  name:'resume',title:'Résumés',type:'document',
  initialValue:{visible:true,order:0,accent:'#dc3522',showPhoto:true,photo:defaultResume.photo,content:defaultResume.content},
  orderings:[{title:'Display order',name:'displayOrder',by:[{field:'order',direction:'asc'},{field:'title',direction:'asc'}]}],
  fields:[
    defineField({name:'title',title:'Résumé name',type:'string',validation:r=>r.required().max(80)}),
    defineField({name:'headline',title:'Professional headline',type:'string',validation:r=>r.required().max(160)}),
    defineField({name:'visible',title:'Show on portfolio',type:'boolean',initialValue:true}),
    defineField({name:'order',title:'Display order',type:'number',validation:r=>r.integer().min(0)}),
    defineField({name:'accent',title:'Paper accent (hex colour)',type:'string',validation:r=>r.regex(/^#[0-9a-fA-F]{6}$/)}),
    defineField({name:'showPhoto',title:'Show photograph',type:'boolean',initialValue:true}),
    defineField({name:'photo',title:'Photograph',type:'image',hidden:({document})=>document?.showPhoto===false}),
    defineField({name:'layout',title:'Section positions',type:'text',hidden:true}),
    defineField({name:'content',title:'Résumé content',type:'resumeContent',validation:r=>r.required()})
  ],
  preview:{select:{title:'title',subtitle:'headline',media:'photo'}}
})
