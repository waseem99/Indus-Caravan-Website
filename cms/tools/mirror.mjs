import './safe.mjs'
import pg from 'pg'
import {get,put,digest} from '../objects.mjs'
import assert from 'node:assert/strict'
const db=new pg.Client({connectionString:process.env.DATABASE_URL})
await db.connect()
try{
 const queue=(await db.query('SELECT i.id,i.bytes,m.mime_type FROM indus_cms_preview.image_data i JOIN indus_cms_preview.media m ON i.media_i_d=m.id WHERE i.object_key IS NULL')).rows
 const count=queue.length
 async function worker(){
  while(queue.length){
   const r=queue.shift(), bytes=Buffer.from(r.bytes,'base64'), key='media/'+digest(bytes)
   await put(key,bytes,r.mime_type)
   assert((await get(key)).equals(bytes))
   await db.query('UPDATE indus_cms_preview.image_data SET object_key=$1 WHERE id=$2 AND bytes=$3',[key,r.id,r.bytes])
  }
 }
 await Promise.all(Array.from({length:5},worker))
 console.log('IC_MEDIA mirrored and verified',count)
}finally{await db.end()}
