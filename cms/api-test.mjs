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
}finally{server.kill()}
