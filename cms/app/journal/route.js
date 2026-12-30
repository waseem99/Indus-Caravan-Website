import {getPayload} from 'payload'
import sharp from 'sharp'
import config from '../../payload.config.mjs'
import {validSlug} from '../../articles.mjs'
import {esc,active,onlyPublished,isTour,pathFor} from '../../routes.mjs'
import {readMedia} from '../../storage.mjs'

export const dynamic='force-dynamic'
const headers={
 'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
 'Content-Security-Policy':"default-src 'self'; script-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
 'Referrer-Policy':'no-referrer'
}
const fail=status=>new Response('Story unavailable',{status,headers})
const page=(title,description,markup,draft)=>new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Indus Caravan</title><meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="/journal.css">
<main><nav><a href="/journal">Indus Caravan / Journal</a> <span>${draft?'Editorial draft':'Private preview'}</span></nav>
${markup}</main></html>`,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})

export async function GET(req){
 const q=new URL(req.url).searchParams
 const draft=q.has('draft'), slug=q.get('story')
 const app=await getPayload({config})
 let user
 if(draft){
  user=(await app.auth({headers:req.headers})).user
  if(!['admin','editor','author'].includes(user?.role))return fail(403)
  if(!/^[1-9]\d{0,8}$/.test(q.get('draft')))return fail(404)
 }
 if(slug!==null&&!validSlug(slug))return fail(404)
 // No guest access to the raw collection. Only render released fields, never source paths or versions.
 const visible={...onlyPublished,or:[{visibleFrom:{exists:false}},{visibleFrom:{less_than_equal:new Date().toISOString()}}]}
 const detail=draft||slug!==null
 const result=await app.find({
  collection:'articles',draft,depth:0,overrideAccess:!draft,user,
  where:draft?{id:{equals:Number(q.get('draft'))}}:{...visible,...(slug?{slug:{equals:slug}}:{})},
  sort:'-createdAt',limit:detail?1:12,page:detail?1:Math.min(10000,Math.max(1,parseInt(q.get('page'),10)||1)),
  ...(!detail?{select:{slug:true,title:true,summary:true,category:true}}:{})
 })
 if(!detail){
  const cards=result.docs.map(s=>`<article><small>${esc(s.category)}</small>
   <h2><a href="?story=${encodeURIComponent(s.slug)}">${esc(s.title)}</a></h2><p>${esc(s.summary)}</p></article>`).join('')
  const pager=(n,label)=>n?'<a href="?page='+n+'">'+label+'</a>':''
  return page('Journal','Stories from Pakistan','<h1>Travel journal</h1>'+(cards||'<p>No stories available yet.</p>')+
   '<nav>'+pager(result.prevPage,'Previous')+pager(result.nextPage,'Next')+'</nav>')
 }
 const s=result.docs[0]
 if(!s)return fail(404)
 const image=s.cover?await app.findByID({collection:'media',id:s.cover,depth:0,disableErrors:true}):null
 if(q.has('cover')){
  if(!image)return fail(404)
  const bytes=await readMedia({payload:app},image.id)
  if(!bytes)return fail(404)
  const data=await sharp(bytes).rotate().resize({width:1200,withoutEnlargement:true}).webp().toBuffer()
  return new Response(data,{headers:{...headers,'Content-Type':'image/webp'}})
 }
 async function linked(collection,ids){
  if(!ids?.length)return []
  const found=await app.find({...active,collection,where:{...onlyPublished,id:{in:ids}},pagination:false,
   select:collection==='tours'?{title:true,route:true}:{name:true}})
  return ids.map(id=>found.docs.find(item=>item.id===id)).filter(Boolean)
 }
 const places=await linked('destinations',s.destinations)
 const trips=(await linked('tours',s.relatedTours)).filter(t=>isTour(t.route))
 const query=draft?'draft='+s.id:'story='+encodeURIComponent(s.slug)
 return page(s.seoTitle||s.title,s.seoDescription||s.summary,`<article>
 <small>${esc(s.category)} · ${esc(s.byline)}</small><h1>${esc(s.title)}</h1>
 <p><em>${esc(s.summary)}</em></p>
 ${image?'<img src="?'+query+'&amp;cover=1" alt="'+esc(image.alt)+'">':''}
 ${(s.body||'').split(/\r?\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')}
 <small>${[...places.map(p=>p.name),...(s.tags||[])].map(esc).join(' · ')}</small></article>
 ${trips.length?'<h2>Related journeys</h2>':''}
 ${trips.map(t=>'<p><a href="'+pathFor(t.route)+'">'+esc(t.title)+'</a></p>').join('')}`,draft)
}
