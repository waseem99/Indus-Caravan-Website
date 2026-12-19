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
const run=randomBytes(10).toString('hex')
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
  const record={title:'Temporary test '+run,route:'/tour/tour'+Date.now()+'/',duration:'1 day',season:'Test',cover:trip.cover,itinerary:[{period:'Day 1',description:'Test only'}],_status:'draft'}
  fixture=(await api('tours?draft=true','POST',record,true,201)).doc
  const url='tours/'+fixture.id
  await api(url,'PATCH',{...record,title:'QA revised '+run,_status:'published'})
  assert.equal((await api(url,'GET',null,false)).title,'QA revised '+run)
  await api(url+'?draft=true','PATCH',{title:'Private '+run,_status:'draft'})
  assert.equal((await api(url,'GET',null,false)).title,'QA revised '+run)
  assert.equal((await api(url+'?draft=true')).title,'Private '+run)
  console.log('IC_QA draft, edit, publish, read and version isolation passed')
}finally{
  server.kill()
  try{
    if(fixture)await app.delete({collection:'tours',id:fixture.id})
  }finally{
    for(const a of accounts.reverse())await app.delete({collection:'users',id:a.id})
    await app.destroy()
  }
  console.log('IC_QA removed temporary accounts and test record')
}
