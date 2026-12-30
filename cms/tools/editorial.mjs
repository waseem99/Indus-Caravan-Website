import './safe.mjs'
import {getPayload} from 'payload'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import config from '../payload.config.mjs'
const {covers,seo,alts}=JSON.parse(gunzipSync(Buffer.from(readFileSync('editorial.b64','utf8'),'base64')))
assert.equal(Object.keys(seo).length,30)
assert.equal(Object.keys(alts).length,27)
assert.equal(Object.keys(covers).length,5)
const p=await getPayload({config})
const all=async collection=>(await p.find({collection,draft:true,pagination:false,depth:0})).docs
const bySource=async()=>new Map((await all('media')).map(x=>[x.credit,x]))
async function work(list,fn){
 const queue=list.slice()
 async function worker(){while(queue.length)await fn(queue.shift())}
 await Promise.all([worker(),worker()])
}
const update=(collection,id,data)=>p.update({collection,id,depth:0,draft:true,data:{...data,_status:'draft'}})
const themes={'03':'wildlife','01':'heritage','26':'heritage','23':'heritage','47':'heritage','42':'heritage','35':'photogenic','24':'heritage','41':'heritage'}
const central=new Set(['38','37','43','45','46','44'])
try{
 const byURL=await bySource()
 const url=covers.Karachi
 assert.equal(url,'https://www.induscaravan.com/blog/wp-content/uploads/2020/02/Karachi-Empress-Market3.jpg')
 if(!byURL.has(url)){
  let buf
  if(process.env.VERCEL){
   const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(25000)})
   assert.equal(r.status,200)
   buf=Buffer.from(await r.arrayBuffer())
  }else buf=readFileSync('assets/market.jpg')
  const data=await sharp(buf).rotate().resize({width:1440,withoutEnlargement:true}).webp({quality:82}).toBuffer()
  const photo=await p.create({collection:'media',data:{alt:'Shoppers walking between stalls in the covered aisles of Empress Market, Karachi',credit:url},file:{name:'karachi-empress-market.webp',mimetype:'image/webp',size:data.length,data}})
  byURL.set(url,photo)
 }
 for(const r of await all('destinations')){
  if(r._status==='draft'&&!r.cover&&covers[r.name])await update('destinations',r.id,{cover:byURL.get(covers[r.name]).id})
 }
 console.log('IC_EDIT covers checked')
 await work(Object.entries(alts),async([src,[old,alt]])=>{
  const m=byURL.get(src)
  assert(m)
  if(m.alt===old)await p.update({collection:'media',id:m.id,data:{alt},depth:0})
 })
 console.log('IC_EDIT captions checked')
 const before=await all('tours')
 assert.equal(before.length,50)
 await work(before,async t=>{
  if(t._status!=='draft')return
  const data={},slug=t.route.split('/')[2].replace(/^tour/,'')
  if(!t.seoDescription&&seo[t.route])data.seoDescription=seo[t.route]
  if(!t.areas?.length&&central.has(slug))data.areas=['central']
  if(!t.themes?.length&&themes[slug])data.themes=[themes[slug]]
  if(Object.keys(data).length)await update('tours',t.id,data)
 })
 const after=await all('tours')
 for(const t of before){
  const a=after.find(x=>x.id===t.id)
  for(const key of ['route','title','duration','season','summary','itinerary','inclusions','gallery','cover','destinations','_status'])assert.deepEqual(a[key],t[key],'unexpected change '+t.route+' '+key)
 }
 const media=await bySource()
 const stats=[after.filter(t=>t.seoDescription&&t.areas?.length&&t.themes?.length).length,(await all('destinations')).filter(d=>d.cover).length,Object.keys(alts).filter(src=>media.get(src)?.alt===alts[src][1]).length]
 console.log('IC_EDIT metadata, covers, reviewed alts',...stats)
 assert.deepEqual(stats,[50,31,27])
}finally{await p.destroy()}
