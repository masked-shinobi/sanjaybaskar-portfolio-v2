import {publicClient,projectId,dataset} from '../packages/content/src/client'
const count=await publicClient().fetch<number>('count(*)')
console.log(`Sanity public API reachable: ${projectId}/${dataset}; published documents: ${count}`)
