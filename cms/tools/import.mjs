import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {setTimeout as pause} from 'node:timers/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {getPayload} from 'payload'
import config from '../payload.config.mjs'

const local=!process.env.VERCEL && new URL(process.env.DATABASE_URL).hostname==='127.0.0.1'
assert(local || (process.env.VERCEL_ENV==='preview' && process.env.VERCEL_PROJECT_ID==='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn'))
const {rows,home}=JSON.parse(gunzipSync(Buffer.from(readFileSync('source.b64','utf8'),'base64')))
const areas=JSON.parse(readFileSync('tools/destinations.json','utf8'))
const ids=r=>r.data.route.split('/')[2].replace('tour','')
const belongs=(r,k)=>areas[k].split(' ').includes(ids(r))
assert.equal(new Set(rows.map(r=>r.data.route)).size,50)
assert(rows.every(r=>r.images.length && r.data.itinerary.length && Object.keys(areas).some(k=>belongs(r,k))))
const app=await getPayload({config})
const find=async(collection,where={},opts={})=>(await app.find({collection,where,depth:0,pagination:false,...opts})).docs
const name=src=>'ic-'+createHash('sha256').update(src).digest('hex').slice(0,24)+'.webp'
const log=(...a)=>console.log('IC_IMPORT',...a)
async function image({src,alt}){
  const url=new URL(src)
  assert(url.origin==='https://www.induscaravan.com' && url.pathname.startsWith('/tour/'))
  let bytes
  if(local && process.env.MOCK_IMAGES==='1') bytes=await sharp({create:{width:40,height:30,channels:3,background:'green'}}).png().toBuffer()
  else if(existsSync('assets/'+name(src)+'.b64')) bytes=Buffer.from(readFileSync('assets/'+name(src)+'.b64','utf8'),'base64')
  else {
    const res=await fetch(src,{redirect:'error',signal:AbortSignal.timeout(18000)})
    if(!res.ok)throw Error('HTTP '+res.status)
    bytes=Buffer.from(await res.arrayBuffer())
  }
  const data=await sharp(bytes).rotate().resize({width:1440,withoutEnlargement:true}).webp({quality:81}).toBuffer()
  assert(data.length>0 && data.length<=2097152)
  // One atomic write per original. Keep the private media bytes out of the document API.
  const {width,height}=await sharp(data).metadata()
  const result=await app.db.pool.query(`
    WITH asset AS (
      INSERT INTO indus_cms_preview.media
        (alt,credit,url,filename,mime_type,filesize,width,height,focal_x,focal_y)
      VALUES ($1,$2,$3,$4,'image/webp',$5,$6,$7,50,50)
      RETURNING id
    ) INSERT INTO indus_cms_preview.image_data(media_i_d,bytes)
      SELECT id,$8 FROM asset RETURNING media_i_d::integer AS id
  `,[alt,src,'/api/media/file/'+name(src),name(src),data.length,width,height,data.toString('base64')])
  return result.rows[0]
}
async function importAll(){
  const images=new Map((await find('media')).map(m=>[m.credit,m.id]))
  const assets=[...new Map(rows.flatMap(r=>r.images).map(m=>[m.src,m])).values()]
  const backed=new Set((await find('image-data',{},{select:{mediaID:true}})).map(x=>x.mediaID))
  for(const a of assets)if(images.has(a.src))assert(backed.has(images.get(a.src)), 'Media missing file: '+a.src)
  const queue=assets.filter(a=>!images.has(a.src))
  log('images',assets.length,'pending',queue.length)
  let missed=0
  async function worker(){
    while(queue.length){
      const asset=queue.shift()
      if(missed>=12)throw Error('asset source unavailable')
      for(let i=0;i<3;i++){
        try{
          const m=await image(asset)
          images.set(asset.src,m.id)
          if(images.size%50===0 || images.size===10)log('images ready',images.size)
          break
        }catch(e){
          if(i===2){log('miss',asset.src,e.name,String(e.message).slice(0,80));missed++}
          else await pause(650*(i+1))
        }
      }
    }
  }
  await Promise.all(Array.from({length:4},worker))
  assert.equal(missed,0)
  const drafts={draft:true,depth:0}
  const dest=new Map((await find('destinations',{},drafts)).map(d=>[d.name,d.id]))
  for(const key of Object.keys(areas)){
    if(dest.has(key))continue
    const r=rows.find(row=>belongs(row,key))
    const photo=r.images.find(m=>m.alt.toLowerCase().includes(key.toLowerCase()))
    const data={name:key,_status:'draft'}
    if(photo)data.cover=images.get(photo.src)
    const d=await app.create({collection:'destinations',data,...drafts})
    dest.set(key,d.id)
  }
  const tours=new Map((await find('tours',{},drafts)).map(t=>[t.route,t.id]))
  for(const r of rows){
    if(tours.has(r.data.route))continue
    const [cover,...gallery]=r.images.map(m=>images.get(m.src))
    const destinations=Object.keys(areas).filter(k=>belongs(r,k)).map(k=>dest.get(k))
    const data={...r.data,cover,gallery,destinations,_status:'draft'}
    const t=await app.create({collection:'tours',data,...drafts})
    tours.set(t.route,t.id)
  }
  const old=await app.findGlobal({slug:'homepage',depth:0})
  if(!old.headline&&!old.hero&&!old.intro&&!old.featuredTours?.length){
    await app.updateGlobal({slug:'homepage',data:{headline:home.headline,intro:home.intro,
      hero:images.get(rows.find(r=>ids(r)==='21').images[0].src),
      featuredTours:home.featured.map(path=>tours.get(path))}})
  }
  const check=await find('tours',{},drafts)
  for(const row of rows){
    const t=check.find(x=>x.route===row.data.route)
    assert(t && t._status==='draft' && t.destinations.length>0)
    assert.deepEqual(t.itinerary.map(({period,description})=>({period,description})),row.data.itinerary)
    assert.deepEqual([t.cover,...t.gallery],row.images.map(x=>images.get(x.src)))
    for(const key of ['title','summary','duration','season','inclusions'])assert.equal(t[key],row.data[key])
  }
  const refs=(await find('image-data',{},{select:{mediaID:true}})).map(x=>x.mediaID)
  assert(assets.every(a=>refs.includes(images.get(a.src))))
  const front=await app.findGlobal({slug:'homepage',depth:0})
  assert.deepEqual(front.featuredTours,home.featured.map(p=>tours.get(p)))
  assert.equal((await find('tours',{}, {overrideAccess:false})).length,0)
  log('verified',rows.length,'tours',rows.reduce((n,r)=>n+r.data.itinerary.length,0),'rows',assets.length,'images',dest.size,'destinations',front.featuredTours.length,'featured')
}
try{await importAll()}finally{await app.destroy()}
