// Accept reviewed JSON only. No remote WordPress calls, publishing, updates or deletions.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {validSlug} from '../articles.mjs'

export async function stageArticles(app,rows,{apply=false}={}){
  assert(Array.isArray(rows)&&rows.length>0,'Expected a non-empty reviewed batch')
  const keys=new Set()
  const pending=[]
  let skipped=0
  const unique=key=>{assert(!keys.has(key),'Duplicate identifier in batch');keys.add(key)}
  for(const {sourceID,issues,data} of rows){
    assert(Number.isSafeInteger(sourceID)&&sourceID>0&&issues?.length===0,'Resolve flagged rows first')
    assert(data._status==='draft'&&validSlug(data.slug)&&data.slug.length<=160)
    assert(/^\/blog\/(?!.*(?:\.\.|\/\/))[A-Za-z0-9_./-]+$/.test(data.sourcePath))
    unique('id:'+sourceID)
    unique('slug:'+data.slug)
    unique('path:'+data.sourcePath.toLowerCase().replace(/\/$/,''))
    const clean={_status:'draft'}
    for(const key of ['slug','sourcePath','title','summary','byline','category','body']){
      assert(typeof data[key]==='string'&&data[key].trim()&&!data[key].includes('\0'),'Missing or invalid article field')
      clean[key]=data[key]
    }
    assert(clean.summary.length<=360)
    assert(Array.isArray(data.tags)&&data.tags.every(t=>typeof t==='string'&&t.trim()))
    clean.tags=data.tags
    for(const key of ['seoTitle','seoDescription']){
      assert(typeof data[key]==='string'&&data[key].trim())
      clean[key]=data[key]
    }
    const base=clean.sourcePath.replace(/\/$/,'')
    const where={or:[{slug:{equals:clean.slug}},{sourcePath:{in:[base,base+'/']}}]}
    const existing=new Map()
    for(const draft of [true,false]){
      const {docs}=await app.find({collection:'articles',where,draft,depth:0,pagination:false})
      for(const doc of docs){
        assert(doc.slug===clean.slug&&doc.sourcePath===clean.sourcePath,'CMS slug or permalink conflict')
        existing.set(doc.id,doc)
      }
    }
    assert(existing.size<=1,'Ambiguous article match')
    if(existing.size)skipped++
    else pending.push(clean)
  }
  let created=0
  if(apply)for(const data of pending){
    const doc=await app.create({collection:'articles',draft:true,depth:0,data})
    assert(doc._status==='draft'&&doc.slug===data.slug)
    created++
  }
  return {total:rows.length,skipped,planned:pending.length,created}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const db=new URL(process.env.DATABASE_URL)
  assert(!process.env.VERCEL&&db.hostname==='127.0.0.1'&&db.pathname==='/indus_stage','Local staging rehearsal only')
  const rows=JSON.parse(readFileSync(process.argv[2],'utf8'))
  const {getPayload}=await import('payload')
  const {default:config}=await import('../payload.config.mjs')
  const app=await getPayload({config})
  try{console.log(await stageArticles(app,rows,{apply:process.argv[3]==='--apply-drafts'}))}
  finally{await app.destroy()}
}
