import {getPayload} from 'payload'
import config from '../../../payload.config.mjs'
import {esc,active,attachPlaces,isTour,pathFor,publishedTrip,tripMetadata} from '../../../routes.mjs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
 'Content-Security-Policy':"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
 'Referrer-Policy':'no-referrer','Content-Type':'text/html; charset=utf-8'}
const missing=()=>new Response('Journey unavailable',{status:404,headers})
export async function GET(req,ctx){
 const {slug}=await ctx.params
 const route='/tour/'+slug+'/'
 if(!isTour(route))return missing()
 const app=await getPayload({config})
 const u=new URL(req.url)
 const campaign=new URLSearchParams()
 for(const [k,v] of u.searchParams)if(/^utm_(source|medium|campaign|content|term)$/.test(k)&&/^[\w .-]{1,120}$/.test(v))campaign.set(k,v)
 const suffix=campaign.size?'?'+campaign:''
 const doc=await publishedTrip(app,route)
 if(!doc){
  // A stored redirect may never replace a draft or point at another redirect.
  const source=await app.find({collection:'tours',depth:0,draft:true,where:{route:{equals:route}},limit:1,select:{route:true}})
  if(source.docs.length)return missing()
  const rule=(await app.find({collection:'redirects',depth:0,limit:1,where:{source:{in:[route,pathFor(route)]}}})).docs[0]
  const target=rule?.target?.replace(/\/?$/,'/')
  if(!rule||!['301','302'].includes(rule.code)||!isTour(target)||!await publishedTrip(app,target))return missing()
  return new Response(null,{status:Number(rule.code),headers:{...headers,Location:pathFor(target)+suffix}})
 }
 const [t]=await attachPlaces(app,[doc],active)
 const base='/journeys'+esc(suffix)
 const photo=(id,width,lazy)=>'<img alt="" decoding="async" fetchpriority="'+(lazy?'low':'high')+'" loading="'+(lazy?'lazy':'eager')+'" src="/service/photo?route='+encodeURIComponent(route)+'&amp;id='+Number(id)+'&amp;width='+width+'">'
 const ask='<a class="cta" href="'+base+'#contact/'+t.id+'">Plan this trip</a>'
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 ${tripMetadata(t,u.origin)}<link rel="stylesheet" href="/journeys.css"><script src="/events.js" defer></script></head><body class="A">
 <header><a class="brand" href="${base}">INDUS CARAVAN</a>${ask}</header><main>
 <a class="back" href="${base}#tours">← All journeys</a>
 <section class="split"><div>${t.cover?photo(t.cover,960,false):''}</div><article>
 <small>${esc([t.duration,t.season,t.difficulty].filter(Boolean).join(' · '))}</small>
 <h1>${esc(t.title)}</h1><p>${esc(t.summary)}</p>
 <p>${t.places.map(place=>'<a class="link" href="'+base+'#place/'+encodeURIComponent(place)+'">'+esc(place)+'</a>').join(' · ')}</p>${ask}</article></section>
 <section class="reading"><h2>Itinerary</h2>${t.itinerary.map((r,i)=>`<details ${i?'':'open'}><summary>${esc(r.period)}</summary><p>${esc(r.description)}</p></details>`).join('')}
 ${t.inclusions?'<h2>Included</h2><p>'+esc(t.inclusions)+'</p>':''}${ask}</section>
 <section class="grid gallery">${(t.gallery||[]).filter(id=>id!==t.cover).map(id=>photo(id,480,true)).join('')}</section></main></body></html>`,{headers})
}
