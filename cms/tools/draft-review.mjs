import './safe.mjs'
import {getPayload} from 'payload'
import config from '../payload.config.mjs'
import {review} from '../editorial.mjs'
import {readFileSync} from 'node:fs'
const original=JSON.parse(readFileSync('tools/filters.json','utf8')).all
const app=await getPayload({config})
try{
 const docs=(await app.find({collection:'tours',depth:0,pagination:false,draft:true})).docs
 const drafts=review(docs).filter(t=>t.state==='draft')
 const totals={all:docs.length,drafts:drafts.length,rows:drafts.reduce((n,r)=>n+r.rows,0),missing:drafts.filter(t=>t.fields.length).length,flagged:drafts.filter(t=>t.flags.length).length}
 // Only counts and numeric source positions. Never log draft text, identifiers or URLs.
 console.log('IC_EDITOR_REVIEW '+JSON.stringify(totals))
 for(const issue of new Set(drafts.flatMap(t=>[...t.flags,...t.fields]))){
  const indices=drafts.filter(t=>t.flags.includes(issue)||t.fields.includes(issue)).map(t=>original.indexOf(t.route))
  console.log('IC_EDITOR_FLAG '+JSON.stringify([issue,indices]))
 }
}finally{await app.destroy()}
