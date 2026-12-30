import {uploadTest} from './verify-upload.mjs'
// Run only after an import in a protected Preview or disposable local environment.
// Check the built server over HTTP against the staged database. Delete only our synthetic fixtures.
import {getPayload} from 'payload'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {setTimeout as pause} from 'node:timers/promises'
import sharp from 'sharp'
import config from '../payload.config.mjs'
assert(process.env.VERCEL ? process.env.VERCEL_ENV==='preview' && process.env.VERCEL_PROJECT_ID==='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn' : new URL(process.env.DATABASE_URL).hostname==='127.0.0.1')
const app=await getPayload({config})
const base='http://127.0.0.1:3157'
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3157'],{stdio:'inherit'})
const run=randomBytes(14).toString('hex')
let editor,fixture
const accounts=[]
const api=async(path,method='GET',body,auth=true,status=200)=>{
  const headers={'Content-Type':'application/json'}
  if(auth)headers.Authorization='JWT '+editor
  const r=await fetch(base+'/api/'+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)})
  assert.equal(r.status,status,method+' '+path+' returned '+r.status)
  return r.json()
}
try{
  for(let i=0;i<60;i++){
    if(server.exitCode!==null)throw Error('Preview server stopped')
    if(await fetch(base+'/health').then(r=>r.ok).catch(()=>false))break
    await pause(500)
  }
  assert.equal((await fetch(base+'/health')).status,200)
  const password=randomBytes(30).toString('hex')
  const email='cms-test-'+run+'@example.invalid'
  if(!(await app.count({collection:'users'})).totalDocs){
    accounts.push(await app.create({collection:'users',data:{role:'admin',email:'bootstrap-'+run+'@example.invalid',password:randomBytes(32).toString('hex')}}))
  }
  accounts.push(await app.create({collection:'users',data:{role:'editor',email,password}}))
  const auth=await api('users/login','POST',{email,password},false)
  assert.equal(auth.user.role,'editor')
  editor=auth.token
  assert(editor)
  const tours=await api('tours?depth=0&draft=true&limit=100')
  assert.equal(tours.totalDocs,50)
  assert.equal(tours.docs.reduce((sum,x)=>sum+x.itinerary.length,0),259)
  const trip=tours.docs.find(x=>x.route==='/tour/trek05/')
  assert.equal(trip.itinerary.length,21)
  assert.equal(tours.docs.find(x=>x.route==='/tour/tour25/').itinerary.length,8)
  assert.equal((await api('globals/homepage?depth=0')).featuredTours.length,9)
  assert.equal((await api('destinations?draft=true&limit=1')).totalDocs,31)
  const media=await api('media?limit=1')
  assert(media.totalDocs>=664)
  for(const m of [trip.cover,trip.gallery[0],tours.docs.find(x=>x.route==='/tour/tour21/').cover]){
    const doc=await api('media/'+m)
    const file=base+'/api/media/file/'+encodeURIComponent(doc.filename)
    const r=await fetch(file,{headers:{Authorization:'JWT '+editor}})
    assert.equal(r.status,200)
    const img=await sharp(Buffer.from(await r.arrayBuffer())).metadata()
    assert(img.width>0 && img.height>0)
    assert.equal((await fetch(file)).status,403)
  }
  const screen=await fetch(base+'/admin/collections/tours/'+trip.id,{headers:{cookie:'payload-token='+editor}})
  assert.equal(screen.status,200)
  assert(!screen.url.includes('/login'))
  assert((await screen.text()).includes('K2'))
  console.log('IC_QA validated editor, tour edit screen, media delivery, access controls and content totals')
  const lead={name:'=QA '+run,email:'lead-'+run+'@example.invalid',country:'PK',dates:'Flexible',groupSize:2,requestKey:run+'abcd',visitor:'agent',message:'Synthetic only',referrer:'/contact/',campaign:{utm_source:'qa',email:'discard'}}
  const send=(data)=>fetch(base+'/service/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.equal((await send({...lead,email:'invalid',groupSize:0})).status,422)
  assert.equal((await send({...lead,website:'spam'})).status,400)
  assert.equal((await send({...lead,tour:trip.route})).status,422)
  const tokenHeaders={Authorization:'JWT '+editor}
  const get=async(path,headers={})=>fetch(base+path,{headers})
  for(const p of ['/api/enquiries','/service/enquiries.csv','/api/activity','/api/globals/website','/service/report'])assert.equal((await get(p)).status,403,p)
  assert.equal((await get('/service/enquiries.csv',tokenHeaders)).status,403)
  const report=await (await get('/service/report',tokenHeaders)).json()
  assert.equal(report.tours,50)
  assert.equal(report.media.total,report.media.stored)
  assert.equal(report.missingFields.filter(r=>r.fields.length).length,0)
  if(process.env.VERCEL)assert.equal(report.media.external,report.media.total)
  const destinations=await api('destinations?draft=true&depth=0&limit=100')
  assert(destinations.docs.every(d=>d.cover&&d.overview))
  console.log('IC_QA complete covers and metadata',report.tours,destinations.totalDocs,report.media.total)
  assert.equal((await api('globals/website?draft=true&depth=0')).team.length,18)
  assert.equal((await get('/service/trip?route='+trip.route)).status,404)
  assert((await (await get('/robots.txt')).text()).includes('Disallow: /'))
  assert(!(await (await get('/sitemap.xml')).text()).includes(trip.route))
  console.log('IC_QA website, media integrity, privacy, robots and rejection checks passed')
  await uploadTest({base,editor,app,run})
  const record={title:'Temporary test '+run,route:'/tour/tour'+Date.now()+'/',duration:'1 day',season:'Test',cover:trip.cover,itinerary:[{period:'Day 1',description:'Test only'}],_status:'draft'}
  fixture=(await api('tours?draft=true','POST',record,true,201)).doc
  const url='tours/'+fixture.id
  await api(url,'PATCH',{...record,title:'QA revised '+run,_status:'published'})
  assert.equal((await api(url,'GET',null,false)).title,'QA revised '+run)
  const published=await (await get('/service/trip?route='+record.route)).json()
  assert.equal(published.structuredData['@type'],'TouristTrip')
  assert((await (await get('/sitemap.xml')).text()).includes(record.route))
  const photo='/service/photo?route='+record.route+'&id='+trip.cover+'&width=240'
  const resized=await get(photo)
  assert.equal(resized.status,200)
  assert((await sharp(Buffer.from(await resized.arrayBuffer())).metadata()).width<=240)
  assert.equal((await get(photo.replace('id='+trip.cover,'id='+trip.gallery[0]))).status,404)
  const first=await send({...lead,tour:record.route})
  assert.equal(first.status,201,'submit status '+first.status)
  const accepted=await first.json()
  assert.equal(accepted.delivery,'simulated')
  assert.deepEqual(accepted.analytics,{event:'generate_lead',page_path:record.route})
  assert.equal((await (await send({...lead,tour:record.route})).json()).duplicate,true)
  const found=await api('enquiries?where[email][equals]='+lead.email)
  assert.equal(found.totalDocs,1)
  assert.deepEqual(found.docs[0].campaign,{utm_source:'qa'})
  const id=found.docs[0].id
  const change=await api('enquiries/'+id,'PATCH',{status:'qualified',notes:'QA only',assignedTo:auth.user.id})
  assert.equal(change.doc.status,'qualified')
  assert.equal(change.doc.assignedTo?.id??change.doc.assignedTo,auth.user.id)
  await api('enquiries/'+id,'DELETE',null,true,403)
  const adminEmail='review-'+run+'@example.invalid',pw=randomBytes(32).toString('hex')
  accounts.push(await app.create({collection:'users',data:{role:'admin',email:adminEmail,password:pw}}))
  const supervisor=await api('users/login','POST',{email:adminEmail,password:pw},false)
  const exportResponse=await get('/service/enquiries.csv',{Authorization:'JWT '+supervisor.token})
  assert.equal(exportResponse.status,200)
  assert((await exportResponse.text()).includes("'=QA "+run))
  const rule=await app.create({collection:'redirects',data:{source:'/test-'+run,target:'/contact/',code:'301'}})
  try{assert.deepEqual(await (await get('/service/redirect?path='+rule.source)).json(),{to:'/contact/',status:301})}finally{await app.delete({collection:'redirects',id:rule.id})}
  const started=Date.now()
  const burst=await Promise.all(Array.from({length:10},()=>get('/service/catalogue?themes=trekking')))
  assert(burst.every(r=>r.status===200))
  console.log('IC_QA enquiries, simulated mail, deduplication, assignment, CSV, redirects, resize and 10 parallel reads passed in',Date.now()-started,'ms for reads')
  const reset=await app.forgotPassword({collection:'users',data:{email:adminEmail}})
  assert(reset)
  const replacement=randomBytes(28).toString('hex')
  await api('users/reset-password','POST',{token:reset,password:replacement},false)
  assert((await api('users/login','POST',{email:adminEmail,password:replacement},false)).token)
  console.log('IC_QA synthetic password reset and subsequent login passed')
  await api(url+'?draft=true','PATCH',{title:'Private '+run,_status:'draft'})
  assert.equal((await api(url,'GET',null,false)).title,'QA revised '+run)
  assert.equal((await api(url+'?draft=true')).title,'Private '+run)
  console.log('IC_QA draft, edit, publish, read and version isolation passed')
}finally{
  server.kill()
  try{
    await app.delete({collection:'enquiries',where:{email:{equals:'lead-'+run+'@example.invalid'}}})
    if(fixture)await app.delete({collection:'tours',id:fixture.id})
  }finally{
    for(const a of accounts.reverse())await app.delete({collection:'users',id:a.id})
    await app.destroy()
  }
  console.log('IC_QA removed temporary accounts and test record')
}
