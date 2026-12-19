import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
assert(!process.env.VERCEL)
const files=new Map()
const localStore={put:async(k,b)=>files.set(k,b),get:async k=>files.get(k)}
await assert.rejects(snapshot({daily:true,localStore:{...localStore,get:async()=>Buffer.from('bad')}}))
const results=await Promise.all([1,2].map(()=>snapshot({daily:true,localStore})))
assert.equal(results.filter(r=>r.state==='verified').length,1)
assert.equal((await snapshot({daily:true,localStore})).state,'current')
assert.equal(files.size,1)
console.log('IC_DAILY corruption detection, concurrent requests, and duplicate prevention passed')
