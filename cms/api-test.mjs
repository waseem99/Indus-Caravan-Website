import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import sharp from 'sharp'
import {spawn} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'

const db=new URL(process.env.DATABASE_URL)
assert.ok(['localhost','127.0.0.1'].includes(db.hostname) && db.pathname==='/indus_stage')
const base='http://127.0.0.1:3155'
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3155'],{stdio:'inherit'})
async function request(path,token,body,expected=200){
  const headers={}
  if(token)headers.Authorization='JWT '+token
  if(body && !(body instanceof FormData)){
    headers['Content-Type']='application/json'
    body=JSON.stringify(body)
  }
  const res=await fetch(base+'/api/'+path,{method:body?'POST':'GET',headers,body})
  assert.equal(res.status,expected,path+' HTTP '+res.status)
  return res
}
try{
  for(let i=0;i<60;i++){
    if(server.exitCode!==null)throw Error('Server exited')
    if(await fetch(base+'/health').then(r=>r.ok).catch(()=>false))break
    await sleep(500)
  }
  assert.equal((await fetch(base+'/health')).status,200)
  assert.equal((await fetch(base+'/health/maintenance')).status,404)
  assert.equal((await fetch(base+'/admin')).status,200)
  const password=randomBytes(24).toString('hex')
  const owner={email:'owner@example.invalid',password}
  const staff={email:'staff@example.invalid',password}
  await request('users/first-register',null,{...owner,confirmPassword:password})
  const admin=(await (await request('users/login',null,owner)).json()).token
  await request('users',admin,{...staff,role:'editor'},201)
  const editor=(await (await request('users/login',null,staff)).json()).token
  await request('users',editor,{role:'admin',email:'invalid@example.invalid',password},403)
  const bytes=await sharp(randomBytes(200*200*3),{raw:{width:200,height:200,channels:3}}).png().toBuffer()
  assert(bytes.toString('base64').length>40000)
  const upload=new FormData()
  upload.append('_payload',JSON.stringify({alt:'Fixture'}))
  upload.append('file',new Blob([bytes],{type:'image/png'}),'sample.png')
  const {doc}=await (await request('media',editor,upload,201)).json()
  const file='media/file/'+doc.filename
  assert.deepEqual(Buffer.from(await (await request(file,editor)).arrayBuffer()),bytes)
  await request(file,null,null,403)
  await request('tours?draft=true',editor,{title:'Example',route:'/tour/trek99/',cover:doc.id,_status:'draft'},201)
  assert.equal((await (await request('tours')).json()).totalDocs,0)
  console.log('PASS: health, admin, logins, roles, protected image round trip and draft privacy')
  const home=async(token='',suffix='')=>fetch(base+'/journeys'+suffix,{headers:token?{Authorization:'JWT '+token}:{}})
  assert.equal((await home('','?draft=1')).status,403)
  await request('globals/homepage',editor,{headline:'Editor headline',hero:doc.id})
  const privatePage=await home(editor,'?draft=1')
  assert.equal(privatePage.status,200)
  const markup=await privatePage.text()
  assert.match(markup,/Editor headline/)
  assert.match(markup,/trek99/)
  assert.doesNotMatch(await (await home()).text(),/Editor headline|trek99/)
  assert.equal((await home('','?image='+doc.id)).status,403)
  assert.equal((await home(editor,'?image='+doc.id)).headers.get('content-type'),'image/webp')
  for(const file of ['journeys.css','journeys.js','events.js'])assert.equal((await fetch(base+'/'+file)).status,200)
  const tripPath='/explore?trip='+encodeURIComponent('/tour/trek99/')
  assert.equal((await fetch(base+tripPath)).status,404)
  assert.equal((await fetch(base+'/explore?sample=1')).status,200)
  const list=await fetch(base+'/explore')
  assert.match(list.headers.get('x-robots-tag'),/noindex/)
  assert.doesNotMatch(await list.text(),/trek99/)
  const place=(await (await request('destinations',editor,{name:'Test valley',_status:'published'},201)).json()).doc
  const published={destinations:[place.id],difficulty:'Moderate',title:'Test journey',route:'/tour/tour98/',cover:doc.id,duration:'1 day',season:'Spring',
    itinerary:[{period:'Morning',description:'Walk'}],_status:'published'}
  const tripId=(await (await request('tours',editor,published,201)).json()).doc.id
  const journal=(suffix='',token)=>fetch(base+'/journal'+suffix,{headers:token?{Authorization:'JWT '+token}:{}})
  const article={title:'Orchards',slug:'orchards',category:'Valleys',tags:['spring'],byline:'Test writer',
    summary:'Field notes',body:'<script>alert(1)</script>',sourcePath:'/old-site/',cover:doc.id,
    destinations:[place.id],relatedTours:[tripId],_status:'published'}
  await request('articles',editor,article,201)
  await request('articles',editor,{...article,slug:'scheduled',title:'Future article',visibleFrom:new Date(Date.now()+86400000).toISOString()},201)
  const privateDoc=(await (await request('articles?draft=true',editor,{...article,slug:'unreleased',title:'Unreleased',_status:'draft'},201)).json()).doc
  const query='?draft='+privateDoc.id
  assert.equal((await journal(query)).status,403)
  assert.equal((await journal('?story=unreleased')).status,404)
  assert.equal((await journal('?story=scheduled&cover=1')).status,404)
  assert.match(await (await journal(query,editor)).text(),/Unreleased/)
  const index=await (await journal()).text()
  assert.match(index,/Orchards/)
  assert.doesNotMatch(index,/Future article|Unreleased/)
  const story=await (await journal('?story=orchards')).text()
  assert.match(story,/tour98/)
  assert.match(story,/Test valley/)
  assert.match(story,/&lt;script&gt;/)
  assert.doesNotMatch(story,/<script>|old-site/)
  assert.equal((await journal('?story=orchards&cover=1')).headers.get('content-type'),'image/webp')
  await request('articles',null,null,403)
  console.log('PASS: journal release dates, draft privacy, safe rendering, cover and related tour')
  assert.match(await (await fetch(base+'/explore')).text(),/Test journey/)
  assert.match(await (await home()).text(),/Test journey/)
  console.log('PASS: homepage access, editor preview, private media and published content')
  const direct=await fetch(base+'/tour/tour98')
  assert.equal(direct.status,200)
  const html=await direct.text()
  assert.match(html,/TouristTrip/)
  assert.match(html,/Morning/)
  assert.match(html,/rel="canonical"/)
  assert.equal((await fetch(base+'/tour/trek99')).status,404)
  const xml=await (await fetch(base+'/sitemap.xml')).text()
  assert.match(xml,/tour98<\/loc>/)
  assert.doesNotMatch(xml,/trek99/)
  await request('redirects',admin,{source:'/tour/tour97/',target:published.route,code:'301'},201)
  const moved=await fetch(base+'/tour/tour97?utm_source=qa&other=no',{redirect:'manual'})
  assert.equal(moved.status,301)
  assert.equal(new URL(moved.headers.get('location'),base).pathname,'/tour/tour98')
  assert.equal(new URL(moved.headers.get('location'),base).search,'?utm_source=qa')
  console.log('PASS: direct URLs, sitemap, redirects, draft protection')
  const detail=await fetch(base+'/explore?trip='+encodeURIComponent(published.route))
  assert.equal(detail.status,200)
  assert.match(await detail.text(),/TouristTrip/)
  const photo=await fetch(base+'/service/photo?route='+encodeURIComponent(published.route)+'&id='+doc.id+'&width=480')
  assert.equal(photo.headers.get('content-type'),'image/webp')
  console.log('PASS: Explore hides drafts and serves published journeys with linked photos')
  const lead={tour:published.route,name:'QA',country:'PK',email:'qa@example.invalid',visitor:'traveller',dates:'Flexible',groupSize:1,message:'Test',requestKey:randomBytes(16).toString('hex')}
  const send=data=>fetch(base+'/service/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.equal((await send({...lead,groupSize:0})).status,422)
  assert.equal((await send({...lead,email:'test@example.com'})).status,422)
  assert.equal((await send({...lead,message:'a'.repeat(17000)})).status,413)
  assert.equal((await fetch(base+'/service/report')).status,403)
  assert.equal((await fetch(base+'/service/enquiries',{method:'POST',headers:{Origin:'https://other.invalid','Content-Type':'application/json'},body:JSON.stringify(lead)})).status,403)
  const report=await (await fetch(base+'/service/report',{headers:{Authorization:'JWT '+editor}})).json()
  assert.ok(report.missingFields.some(row=>row.route===published.route&&row.fields.includes('summary')))
  const first=await send({...lead,campaign:{utm_source:'qa',unknown:'ignore'}})
  assert.equal(first.status,201)
  assert.equal((await first.json()).delivery,'simulated')
  for(let i=1;i<10;i++)assert.equal((await (await send(lead)).json()).duplicate,true)
  assert.equal((await send(lead)).status,429)
  assert.equal((await (await request('enquiries',editor)).json()).totalDocs,1)
  const record=(await (await request('enquiries',editor)).json()).docs[0]
  assert.deepEqual(record.campaign,{utm_source:'qa'})
  assert.equal(record.tour,published.route)
  assert.equal(record.status,'new')
  const change=await fetch(base+'/api/enquiries/'+record.id,{method:'PATCH',headers:{Authorization:'JWT '+editor,'Content-Type':'application/json'},body:JSON.stringify({status:'qualified',notes:'Fixture reviewed'})})
  assert.equal(change.status,200)
  const reviewed=(await (await request('enquiries/'+record.id,editor)).json())
  assert.equal(reviewed.status,'qualified')
  assert.equal(reviewed.notes,'Fixture reviewed')
  assert.equal(reviewed.delivery,'simulated')
  await request('enquiries',null,null,403)
  assert.equal((await fetch(base+'/service/enquiries.csv')).status,403)
  assert.equal((await fetch(base+'/service/enquiries.csv',{headers:{Authorization:'JWT '+admin}})).status,200)
  console.log('PASS: submission, validation, deduplication, rate limit, CSV and access control')
}finally{server.kill()}
