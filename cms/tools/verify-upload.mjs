import {digest,remove} from '../objects.mjs'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
export async function uploadTest({base,editor,app,run}){
 const keys=new Set()
 const send=async (id,method)=>{
  const body=new FormData(),bytes=await sharp(randomBytes(160*160*3),{raw:{width:160,height:160,channels:3}}).png().toBuffer()
  if(process.env.BLOB_STORE_ID)keys.add('media/'+digest(bytes))
  body.append('_payload',JSON.stringify({alt:'QA '+run}))
  body.append('file',new Blob([bytes],{type:'image/png'}),'test-'+run+'.png')
  const headers={Authorization:'JWT '+editor}
  const r=await fetch(base+'/api/media'+id,{method,body,headers})
  assert(r.ok,'image '+method+' '+r.status)
  const {doc}=await r.json()
  const response=await fetch(base+'/api/media/file/'+doc.filename,{headers})
  assert(response.ok&&Buffer.from(await response.arrayBuffer()).equals(bytes))
  return doc.id
 }
 try{
  const id=await send('','POST')
  assert.equal(await send('/'+id,'PATCH'),id)
  const res=await fetch(base+'/api/media/'+id,{method:'DELETE',headers:{Authorization:'JWT '+editor}})
  assert.equal(res.status,403)
 }finally{
  // Only the randomly generated test image keys are eligible for cleanup.
  const rows=(await app.find({collection:'media',where:{alt:{equals:'QA '+run}}})).docs
  for(const row of rows){
   await app.delete({collection:'media',id:row.id})
   assert.equal((await app.count({collection:'image-data',where:{mediaID:{equals:row.id}}})).totalDocs,0)
  }
  for(const key of keys)if(!(await app.count({collection:'image-data',where:{objectKey:{equals:key}}})).totalDocs)await remove(key)
 }
 console.log('IC_QA upload, replacement, download, restricted delete and cleanup passed')
}
