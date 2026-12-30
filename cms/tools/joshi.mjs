import './safe.mjs'
import {getPayload} from 'payload'
import config from '../payload.config.mjs'
import assert from 'node:assert/strict'
const p=await getPayload({config})
const collection='tours',where={route:{equals:'/tour/tour17/'}}
const season='May 11–18, 2027'
const old='May 11–18 · confirm year before publishing (2026 and 2027 both listed)'
const read=async()=>{
 const rows=await p.find({collection,where,depth:0,draft:true})
 assert.equal(rows.totalDocs,1)
 assert.equal(rows.docs[0]._status,'draft')
 return rows.docs[0]
}
try{
 const before=await read()
 if(before.season===old){
  const inclusions=before.inclusions.replace('8 Days May 11 – 18, 2026','8 Days May 11 – 18, 2027')
  assert.notEqual(inclusions,before.inclusions)
  await p.update({collection,id:before.id,depth:0,draft:true,data:{season,inclusions,_status:'draft'}})
 }
 const after=await read()
 assert.equal(after.season,season)
 assert(after.inclusions.includes('8 Days May 11 – 18, 2027'))
 assert.deepEqual(after.itinerary,before.itinerary)
 assert.deepEqual(after.gallery,before.gallery)
 assert.equal((await p.find({collection,where,overrideAccess:false})).totalDocs,0)
 console.log('IC_DATES Joshi 11-18 May 2027, both fields verified, itinerary unchanged, unpublished')
}finally{await p.destroy()}
