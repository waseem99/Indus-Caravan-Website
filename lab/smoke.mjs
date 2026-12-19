import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildConfig,getPayload} from 'payload'
import {sqliteAdapter} from '@payloadcms/db-sqlite'
import {tours,users} from './model.mjs'

const dir=await mkdtemp(join(tmpdir(),'tour-lab-'))
let app
try {
  const config=buildConfig({
    collections:[users,tours],secret:randomBytes(32).toString('hex'),
    db:sqliteAdapter({client:{url:'file:'+join(dir,'lab.db')},push:true}),
    typescript:{autoGenerate:false},telemetry:false
  })
  app=await getPayload({config})
  const editor=await app.create({collection:'users',data:{email:'editor@example.invalid',password:randomBytes(24).toString('hex'),role:'editor'}})
  const anon={collection:'tours',overrideAccess:false}
  const staff={...anon,user:{...editor,collection:'users'}}
  const sample={title:'Fixture',duration:'Half day',season:'Winter',areas:['central'],themes:['bird','daytrip'],
    route:'/tour/tour99/',itinerary:[{period:'Morning',description:'Guide briefing'}]}
  const count=async args=>(await app.find({...anon,...args})).totalDocs
  await assert.rejects(app.create({...anon,data:sample}),e=>e.status===403)
  const draft=await app.create({...staff,draft:true,data:{...sample,_status:'draft'}})
  assert.equal(await count({}),0)
  await app.update({...staff,id:draft.id,data:{_status:'published'}})
  assert.equal(await count({}),1)
  await app.update({...staff,id:draft.id,draft:true,data:{title:'Private revision',_status:'draft'}})
  assert.equal((await app.findByID({...anon,id:draft.id})).title,'Fixture')
  await app.create({...staff,data:{...sample,route:'/tour/trek98/',duration:'18 days',themes:['trekking'],itinerary:Array.from({length:18},(_,i)=>({period:'Day '+(i+1),description:'Stage '+(i+1)})),_status:'published'}})
  await app.create({...staff,data:{...sample,route:'/tour/tour97/',duration:'10–15 days',themes:['wildlife'],_status:'published'}})
  assert.equal(await count({}),3)
  assert.equal((await app.find({ ...anon, where:{themes:{in:["trekking"]}} })).docs[0].itinerary.length,18)
  assert.equal(await count({where:{themes:{in:['bird']}}}),1)
  await assert.rejects(app.delete({...staff,id:draft.id}),e=>e.status===403)
  console.log('PASS: permissions, drafts, publishing, revision privacy, three durations and theme query')
} finally {
  await app?.destroy()
  await rm(dir,{recursive:true,force:true})
}
