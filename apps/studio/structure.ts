import type {StructureResolver} from 'sanity/structure'
const groups = [
 ['Portfolio',['project','experience','education','skillCategory']],
 ['Résumés',['resume']],
 ['Recognition',['certification','achievement','activity']],
 ['Writing & services',['service','post']]
] as const
export const structure:StructureResolver = S=>S.list().title('Portfolio Studio').items([
  ...([['profile','Personal profile'],['homepage','Homepage'],['siteSettings','Site settings'],['adminAccess','Admin access']] as const).map(([type,title])=>S.listItem().id(type).title(title).child(S.document().schemaType(type).documentId(type).title(title))),
  ...groups.flatMap(([title,types])=>[S.divider(),S.listItem().title(title).id(title.toLowerCase().replace(/[^a-z]/g,'')).child(S.list().title(title).items(types.map(type=>S.documentTypeListItem(type))))])
])


