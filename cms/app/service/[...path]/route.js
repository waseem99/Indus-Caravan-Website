import {getPayload} from 'payload'
import config from '../../../payload.config.mjs'
import {submit,csv} from '../../../leads.mjs'
import {readMedia} from '../../../storage.mjs'
import sharp from 'sharp'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const deny=()=>json({error:'Access denied'},403)
const missing=()=>json({error:'Unavailable'},404)
const endpoint=async ctx=>(await ctx.params).path.join('/')
export async function POST(req,ctx){
 if(await endpoint(ctx)!=='enquiries')return missing()
 try{return await submit(await getPayload({config}),req)}
 catch(e){console.error('IC_SERVICE submission failed',e.name);return json({error:'Try again later'},503)}
}
export async function GET(req,ctx){
 const app=await getPayload({config}), path=await endpoint(ctx), q=new URL(req.url).searchParams
 const {user}=await app.auth({headers:req.headers})
 const staff=['admin','editor'].includes(user?.role)
 if(path==='enquiries.csv')return user?.role==='admin'?csv(app,user):deny()
 if(path==='report'){
  if(!staff)return deny()
  const docs=(await app.find({collection:'tours',draft:true,depth:0,pagination:false})).docs
  const missingFields=docs.map(d=>({route:d.route,fields:['title','seoTitle','seoDescription','destinations','areas','themes','cover','summary','itinerary','duration','season'].filter(k=>Array.isArray(d[k])?!d[k].length:!d[k]),review:d.season?.includes('confirm year')})).filter(r=>r.fields.length||r.review)
  const media=await app.db.pool.query('SELECT count(*)::int AS total, count(i.media_i_d)::int AS stored, count(i.object_key)::int AS external FROM indus_cms_preview.media m LEFT JOIN indus_cms_preview.image_data i ON i.media_i_d=m.id')
  const issues=[]
  const seen=new Map()
  for(const t of docs){
   const flags=[]
   if(!/^\/tour\/(tour|trek)\d+\/$/.test(t.route))flags.push('invalid route')
   if(t.canonical&&t.canonical.replace(/\/$/,'')!==t.route?.replace(/\/$/,''))flags.push('canonical differs from original route')
   if(t.itinerary?.some(r=>!r.description?.trim()||!r.period?.trim()))flags.push('incomplete itinerary')
   for(const key of ['seoTitle','seoDescription']){
    const v=t[key]?.trim().toLowerCase()
    if(!v)continue
    const other=seen.get(key+':'+v)
    if(other)flags.push('same '+key+' as '+other)
    else seen.set(key+':'+v,t.route)
   }
   if(flags.length)issues.push({route:t.route,flags})
  }
  return json({tours:docs.length,media:media.rows[0],missingFields,issues})
 }
 if(path==='redirect'){
  const rule=(await app.find({collection:'redirects',limit:1,where:{source:{equals:q.get('path')||'/'}}})).docs[0]
  return rule?json({to:rule.target,status:Number(rule.code)}):missing()
 }
 if(path==='catalogue'){
  const where={}
  for(const f of ['areas','themes'])if(q.get(f))where[f]={in:[q.get(f)]}
  const page=Math.max(1,parseInt(q.get('page'))||1)
  const result=await app.find({collection:'tours',where,depth:0,overrideAccess:false,sort:'title',limit:12,page})
  return json({page,total:result.totalDocs,items:result.docs.map(({title,route,duration,season,cover,areas,themes})=>({title,route,duration,season,cover,areas,themes}))})
 }
 if(path==='trip'||path==='photo'){
  const trip=(await app.find({collection:'tours',where:{route:{equals:q.get('route')||''}},depth:0,limit:1,overrideAccess:false})).docs[0]
  if(!trip)return missing()
  if(path==='trip')return json({tour:trip,structuredData:{'@context':'https://schema.org','@type':'TouristTrip',name:trip.title,description:trip.summary,itinerary:{'@type':'ItemList',itemListElement:trip.itinerary.map((row,i)=>({'@type':'ListItem',position:i+1,name:row.period,description:row.description}))}}})
  const id=Number(q.get('id')),width=Number(q.get('width')||960)
  if(!id||![trip.cover,...(trip.gallery||[]),trip.socialImage].includes(id)||![240,480,960,1440].includes(width))return missing()
  const b=await readMedia({payload:app},id)
  if(!b)return missing()
  const bytes=await sharp(b).rotate().resize({width,withoutEnlargement:true}).webp({quality:81}).toBuffer()
  return new Response(bytes,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store'}})
 }
 return missing()
}
