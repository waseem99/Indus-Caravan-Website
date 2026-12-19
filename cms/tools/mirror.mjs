import './safe.mjs'
import pg from 'pg'
import {get,put,digest} from '../objects.mjs'
import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
const db=new pg.Client({connectionString:process.env.DATABASE_URL})
await db.connect()
try{
 const rows=(await db.query('SELECT i.id,i.bytes,m.mime_type FROM indus_cms_preview.image_data i JOIN indus_cms_preview.media m ON i.media_i_d=m.id WHERE i.object_key IS NULL')).rows
 const groups=new Map()
 for(const r of rows){
  const key='media/'+digest(Buffer.from(r.bytes,'base64'))
  if(!groups.has(key))groups.set(key,{key,bytes:r.bytes,type:r.mime_type,ids:[]})
  groups.get(key).ids.push(r.id)
 }
 const queue=[...groups.values()]
 let done=0
 async function worker(){
  while(queue.length){
   const r=queue.shift(),bytes=Buffer.from(r.bytes,'base64')
   for(let attempt=1;attempt<=3;attempt++){
    try{
     await put(r.key,bytes,r.type)
     assert((await get(r.key)).equals(bytes))
     break
    }catch(e){if(attempt===3)throw e;await pause(1200*attempt)}
   }
   const result=await db.query('UPDATE indus_cms_preview.image_data SET object_key=$1 WHERE id=ANY($2::int[]) AND bytes=$3 AND object_key IS NULL',[r.key,r.ids,r.bytes])
   assert.equal(result.rowCount,r.ids.length,'Image changed during migration')
   if(++done%100===0)console.log('IC_MEDIA verified objects',done)
  }
 }
 await Promise.all(Array.from({length:6},worker))
 console.log('IC_MEDIA mirrored and verified',rows.length,'references',done,'unique objects')
}finally{await db.end()}
