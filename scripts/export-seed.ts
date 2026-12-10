import {mkdir,writeFile} from 'node:fs/promises'
import {seedDocuments} from '../packages/content/src/seed-data'
await mkdir('seed',{recursive:true})
await writeFile('seed/portfolio.ndjson',seedDocuments.map(doc=>JSON.stringify(doc)).join('\n')+'\n')
console.log(`Exported ${seedDocuments.length} documents to seed/portfolio.ndjson`)
