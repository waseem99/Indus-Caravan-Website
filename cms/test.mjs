import {stageArticles} from './tools/import-articles.mjs'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {getPayload} from 'payload'
import config from './payload.config.mjs'
import sharp from 'sharp'
const url=new URL(process.env.DATABASE_URL)
assert.ok(['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/indus_stage','Local test database only')
let app
try {
  app=await getPayload({config})
  assert.equal((await app.count({collection:'tours'})).totalDocs,0,'Use fresh local database')
  const suffix=randomBytes(6).toString('hex')
  const password=randomBytes(24).toString('hex')
  const admin=await app.create({collection:'users',data:{email:'admin'+suffix+'@example.invalid',password,role:'admin'}})
  assert.equal(admin.role,'admin')
  const editor=await app.create({collection:'users',data:{email:'editor'+suffix+'@example.invalid',password,role:'editor'}})
  const auth={user:{...editor,collection:'users'},overrideAccess:false}
  const asRole=async role=>({overrideAccess:false,user:{...await app.create({collection:'users',data:{email:role+suffix+'@example.invalid',password,role}}),collection:'users'}})
  const author=await asRole('author'), sales=await asRole('enquiries')
  await assert.rejects(app.find({...author,collection:'enquiries'}))
  await assert.rejects(app.find({...sales,collection:'articles'}))
  await app.find({...sales,collection:'enquiries'})
  const article={title:'A walk',slug:'a-walk',category:'Field notes',byline:'Writer',body:'Day one',summary:'Sample'}
  const story=await app.create({...author,collection:'articles',draft:true,data:{...article,_status:'draft'}})
  assert.equal(story._status,'draft')
  const update={collection:'articles',id:story.id}
  await app.update({...author,...update,draft:true,data:{title:'Revised',_status:'draft'}})
  await assert.rejects(app.update({...author,...update,data:{_status:'published'}}),/Reviewer approval/)
  await app.update({...auth,...update,data:{...article,_status:'published'}})
  await assert.rejects(app.update({...author,...update,draft:true,data:{title:'Overwrite',_status:'draft'}}))
  await assert.rejects(app.create({...author,collection:'articles',data:{...article,slug:'another',_status:'published'}}),/Reviewer approval/)
  console.log('PASS: author drafts, reviewer release and enquiry role isolation')
  const batch=[{sourceID:21,issues:[],data:{...article,slug:'walk-wp',sourcePath:'/blog/walk/',tags:['hiking'],seoTitle:'Walk',seoDescription:'Day walk',_status:'draft'}}]
  assert.equal((await stageArticles(app,batch)).created,0)
  await assert.rejects(stageArticles(app,batch.concat(batch),{apply:true}),/Duplicate/)
  assert.equal((await stageArticles(app,batch,{apply:true})).created,1)
  assert.equal((await stageArticles(app,batch,{apply:true})).skipped,1)
  await assert.rejects(stageArticles(app,[{...batch[0],data:{...batch[0].data,slug:'changed'}}],{apply:true}),/conflict/)
  assert.equal((await app.find({collection:'articles',where:{slug:{equals:'walk-wp'}}})).docs[0]._status,'draft')
  console.log('PASS: WordPress draft import, dry run, duplicate protection, repeat and conflict handling')
  await assert.rejects(app.create({...auth,collection:'users',data:{email:'bad@example.invalid',password,role:'admin'}}),e=>e.status===403)
  const dest=await app.create({...auth,collection:'destinations',data:{name:'Demo valley',_status:'published'}})
  const data=await sharp({create:{width:30,height:30,channels:3,background:'green'}}).png().toBuffer()
  const image=await app.create({...auth,collection:'media',data:{alt:'Test'},file:{data,name:'demo'+suffix+'.png',mimetype:'image/png',size:data.length}})
  const stored=(await app.find({collection:'image-data',where:{mediaID:{equals:image.id}}})).docs[0]
  assert.equal(stored.bytes,data.toString('base64'))
  await assert.rejects(app.find({collection:'image-data',...auth}),e=>e.status===403)
  const anon={collection:'tours',overrideAccess:false}
  const staff={...anon,user:{...editor,collection:'users'}}
  const sample={destinations:[dest.id],cover:image.id,title:'Fixture',duration:'Half day',season:'Winter',areas:['central'],themes:['bird','daytrip'],
    route:'/tour/tour99/',itinerary:[{period:'Morning',description:'Guide briefing'}]}
  const count=async args=>(await app.find({...anon,...args})).totalDocs
  await assert.rejects(app.create({...anon,data:sample}),e=>e.status===403)
  const draft=await app.create({...staff,draft:true,data:{...sample,_status:'draft'}})
  assert.equal(await count({}),0)
  await app.update({...staff,id:draft.id,data:{_status:'published'}})
  assert.equal(await count({}),1)
  await app.updateGlobal({...auth,slug:'homepage',data:{featuredTours:[draft.id],headline:'Local test'}})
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

}
