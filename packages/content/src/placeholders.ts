import type {Project,Profile,PortfolioContent} from './models'
/** Presentation hints, not fake assets or fabricated project results. */
export const portraitFallback=(profile:Profile|null)=>profile?.name.split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase() || 'SB'
export const coverFallback=(project:Project)=>({kind:'typographic' as const,title:project.title,label:project.category})
export function availableLinks(project:Project){return {repository:project.repositoryUrl||null,demo:project.demoUrl||null}}
export function enabledSections(content:PortfolioContent){
 return (content.settings?.sections??[]).filter(s=>s.enabled&& (s.key!=='articles'||content.posts.length>0)).map(s=>s.key)
}
