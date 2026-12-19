import './safe.mjs'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {getPayload} from 'payload'
import config from '../payload.config.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {digest} from '../objects.mjs'
const {data,dest}=JSON.parse(gunzipSync(Buffer.from(readFileSync('company.b64','utf8'),'base64')))
const p=await getPayload({config})
const all=async collection=>(await p.find({collection,pagination:false,depth:0,draft:true})).docs
const read=()=>p.findGlobal({slug:'website',depth:0,draft:true})
try{
 const byUrl=new Map((await all('media')).map(x=>[x.credit,x.id]))
 const old=await read()
 if(!old.company&&!old.team?.length&&!old.navigation?.length&&!old.overview&&!old.phone&&!old.offices?.length&&!old.pages?.length&&!old.updatedAt){
  for(const person of data.team){
   const url=new URL(person.url)
   assert(url.origin==='https://www.induscaravan.com'&&url.pathname.startsWith('/about/img/'))
   if(!byUrl.has(person.url)){
    let bytes
    if(process.env.VERCEL){
     const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)})
     if(!r.ok){console.log('IC_CONTENT portrait unavailable',r.status);delete person.url;continue}
     bytes=await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize({width:900,withoutEnlargement:true}).webp({quality:83}).toBuffer()
    }else bytes=await sharp({create:{width:40,height:40,channels:3,background:'blue'}}).webp().toBuffer()
    const m=await p.create({collection:'media',data:{alt:person.name,credit:person.url},file:{name:'team-'+digest(person.url).slice(0,18)+'.webp',mimetype:'image/webp',data:bytes,size:bytes.length}})
    byUrl.set(person.url,m.id)
   }
   person.portrait=byUrl.get(person.url)
   delete person.url
  }
  await p.updateGlobal({slug:'website',draft:true,data:{...data,_status:'draft'}})
 }
 const site=await read()
 assert.equal(site.team?.length,18)
 console.log('IC_CONTENT team',site.team.length,'portraits',site.team.filter(x=>x.portrait).length)
 for(const item of await all('destinations')){
  const row=dest[item.name]
  if(!row||item._status!=='draft'||item.overview)continue
  const gallery=row.photos.map(url=>byUrl.get(url)).filter(Boolean)
  await p.update({collection:'destinations',id:item.id,draft:true,depth:0,data:{overview:row.overview,cover:item.cover||gallery[0],gallery:item.gallery?.length?item.gallery:gallery,_status:'draft'}})
 }
 const items=await all('destinations')
 assert(items.every(x=>x.overview))
 console.log('IC_CONTENT destinations',items.length,'covers',items.filter(x=>x.cover).length)
}finally{await p.destroy()}
