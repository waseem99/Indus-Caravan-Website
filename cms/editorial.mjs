// Editorial checks do not change a record. Editors resolve flags against the source.
const plain=value=>String(value??'').trim().replace(/\s+/g,' ')
const normalized=v=>plain(v).toLowerCase()
const missing=v=>Array.isArray(v)?!v.length:!plain(v)
const essentials=['title','route','summary','duration','season','areas','themes','destinations','cover','itinerary','seoTitle','seoDescription']
export function review(docs){
 const shared=new Map()
 for(const t of docs)for(const k of ['title','seoTitle','seoDescription','route']){
  const key=k+':'+normalized(t[k])
  shared.set(key,(shared.get(key)||0)+1)
 }
 return docs.map(t=>{
  const fields=essentials.filter(k=>missing(t[k]))
  const flags=new Set()
  for(const k of ['title','seoTitle','seoDescription','route']){
   if(!missing(t[k])&&shared.get(k+':'+normalized(t[k]))>1)flags.add('duplicate '+k)
  }
  if(!/^\/tour\/(tour|trek)\d+\/$/.test(t.route))flags.add('invalid route')
  if(t.canonical&&t.canonical.replace(/\/$/,'')!==t.route?.replace(/\/$/,''))flags.add('canonical differs')
  const rows=t.itinerary||[]
  const text=[t.title,t.duration,t.season,t.summary,t.seoTitle,t.seoDescription,t.inclusions,...rows.flatMap(r=>[r.period,r.description])].map(plain).join(' ')
  if(rows.some(r=>missing(r.period)||missing(r.description)))flags.add('incomplete itinerary')
  const periods=rows.map(r=>normalized(r.period))
  if(new Set(periods).size!==periods.length)flags.add('repeated period')
  if(/\b(tbc|tbd|lorem ipsum|todo|placeholder|confirm year)\b/i.test(text))flags.add('unresolved wording')
  if(/\b20[0-9]{2}\b/.test([t.duration,t.season,t.title].join(' '))||t.route==='/tour/tour17/')flags.add('confirm dated departure')
  if(/(?:\uFFFD|&(?:amp|nbsp|quot|lt|gt);|<\/?(?:p|br|div|span|strong)\b)/i.test(text))flags.add('formatting')
  if((t.gallery||[]).length!==new Set(t.gallery||[]).size)flags.add('repeated gallery image')
  const duration=/^(\d+)\s*days?$/i.exec(plain(t.duration))
  const days=periods.map(v=>/^(?:day\s*)?(\d+)$/.exec(v)?.[1]).map(Number)
  if(days.length&&days.every(Number.isInteger)&&days[0]===1&&days.some((n,i)=>n!==i+1||duration&&n>Number(duration[1])))flags.add('check day sequence')
  return {route:t.route,state:t._status,fields,flags:[...flags],rows:rows.length}
 })
}
