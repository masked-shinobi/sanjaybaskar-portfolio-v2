import {ResumeEditor} from './ResumeEditor'
import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes,singletons} from './schema'
import {structure} from './structure'
export default defineConfig({
  name:'portfolio', title:'Sanjay Baskar | Portfolio Studio',
  projectId:'m85wpxjx', dataset:'production',
  tools: previous=>[...previous,{name:'resume-editor',title:'Résumé editor',component:ResumeEditor}],
  plugins:[structureTool({structure}),visionTool({defaultApiVersion:'2025-02-19'})],
  schema:{types:schemaTypes,templates: previous=>previous.filter(t=>!singletons.includes(t.schemaType))},
  document:{
    newDocumentOptions: previous=>previous.filter(t=>!singletons.includes(t.templateId)),
    actions:(previous,context)=>singletons.includes(context.schemaType)
      ? previous.filter(a=>a.action && ['publish','discardChanges','restore'].includes(a.action))
      : previous
  }
})

