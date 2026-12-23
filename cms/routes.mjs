import mapping from './tools/destinations.json' with {type:'json'}

export const isTour=path=>/^\/tour\/(tour|trek)\d+\/$/.test(path)
export const pathFor=route=>route.replace(/\/$/,'')
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const active={overrideAccess:false,depth:0,draft:false}
export const onlyPublished={_status:{equals:'published'}}
const sourceNames=new Map()
for(const [name,keys] of Object.entries(mapping)){
 for(const key of keys.split(/\s+/)){
  const route='/tour/'+(/^\d+$/.test(key)?'tour':'')+key+'/'
  if(!sourceNames.has(route))sourceNames.set(route,[])
  sourceNames.get(route).push(name)
 }
}
// The original route map provides labels until the related destinations are published.
// Never use a privileged query to obtain destination drafts for guest pages.
export async function attachPlaces(app,docs,access=active){
 const ids=[...new Set(docs.flatMap(t=>t.destinations||[]))]
 const found=ids.length?await app.find({...access,collection:'destinations',pagination:false,
  where:{id:{in:ids},...(access.draft?{}:onlyPublished)},select:{name:true}}):{docs:[]}
 const names=new Map(found.docs.map(d=>[d.id,d.name]))
 return docs.map(({destinations,...t})=>{
  const labels=(destinations||[]).map(id=>names.get(id)).filter(Boolean)
  return {...t,places:[...new Set(labels.length?labels:sourceNames.get(t.route)||[])]}
 })
}
export async function publishedTrip(app,route){
 if(!isTour(route))return null
 return (await app.find({...active,collection:'tours',limit:1,where:{...onlyPublished,route:{equals:route}}})).docs[0]
}
export function tripMetadata(t,origin){
 const url=origin+pathFor(t.route)
 const meta={'@context':'https://schema.org','@type':'TouristTrip',url,name:t.title,description:t.seoDescription||t.summary,
  itinerary:{'@type':'ItemList',itemListElement:(t.itinerary||[]).map((row,i)=>({'@type':'ListItem',position:i+1,name:row.period,description:row.description}))}}
 if(t.cover)meta.image=origin+'/service/photo?route='+encodeURIComponent(t.route)+'&id='+t.cover+'&width=960'
 return '<title>'+esc(t.seoTitle||t.title)+'</title><meta name="description" content="'+esc(meta.description)+'">'+
  '<link rel="canonical" href="'+esc(url)+'"><script type="application/ld+json">'+JSON.stringify(meta).replaceAll('<','\\u003c')+'</script>'
}
