import './safe.mjs'
import pg from 'pg'
import assert from 'node:assert/strict'
import {randomBytes,createCipheriv,createDecipheriv,scryptSync} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {put,get} from '../objects.mjs'
const db=new pg.Client({connectionString:process.env.DATABASE_URL_UNPOOLED||process.env.DATABASE_URL})
const schema='indus_cms_preview'
const table='indus_cms_preview_backups.archives'
const external=Boolean(process.env.BLOB_STORE_ID||process.env.BLOB_READ_WRITE_TOKEN)
const query=async(q,p)=>(await db.query(q,p)).rows
const identify=n=>{assert(/^[a-z0-9_]+$/.test(n));return '"'+n+'"'}
const key=scryptSync(process.env.PAYLOAD_SECRET,'indus-backup-v1',32)
await db.connect()
try{
 await query('BEGIN ISOLATION LEVEL REPEATABLE READ')
 await query('CREATE SCHEMA IF NOT EXISTS indus_cms_preview_backups')
 await query('CREATE TABLE IF NOT EXISTS '+table+'(id text PRIMARY KEY, body bytea NOT NULL, created_at timestamptz DEFAULT now())')
 const tables=await query('SELECT tablename FROM pg_tables WHERE schemaname=$1 ORDER BY 1',[schema])
 if(!tables.length){console.log('IC_BACKUP fresh schema');await query('ROLLBACK')}
 else{
  const bundle={}
  // Group reads into one consistent snapshot. Never export raw rows to logs.
  const parts=tables.map(({tablename:t})=>"SELECT '"+t+"' AS name, coalesce(json_agg(r),'[]') AS rows FROM "+schema+'.'+identify(t)+' r')
  for(const row of await query(parts.join(' UNION ALL ')))bundle[row.name]=row.rows
  const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce)
  const zipped=gzipSync(JSON.stringify(bundle),{level:2})
  const bytes=Buffer.concat([nonce,cipher.update(zipped),cipher.final(),cipher.getAuthTag()])
  const id=Date.now()+'-'+nonce.toString('hex')
  await query('INSERT INTO '+table+'(id,body) VALUES ($1,$2)',[id,bytes])
  let copy=(await query('SELECT body FROM '+table+' WHERE id=$1',[id]))[0].body
  if(external){
   const path='backups/'+id+'.enc'
   await put(path,bytes)
   copy=await get(path)
  }
  assert(copy.equals(bytes))
  const decipher=createDecipheriv('aes-256-gcm',key,copy.subarray(0,12))
  decipher.setAuthTag(copy.subarray(-16))
  const restored=JSON.parse(gunzipSync(Buffer.concat([decipher.update(copy.subarray(12,-16)),decipher.final()])))
  // Restore into transaction-local tables and compare multisets, including private image bytes.
  let count=0
  for(const [t,rows] of Object.entries(restored)){
   if(!rows.length)continue
   const target=identify('qa_'+t),source=schema+'.'+identify(t)
   await query('CREATE TEMP TABLE '+target+' (LIKE '+source+') ON COMMIT DROP')
   await query('INSERT INTO '+target+' SELECT * FROM json_populate_recordset(NULL::'+source+',$1)',[JSON.stringify(rows)])
   const diff=await query('SELECT 1 FROM (SELECT to_jsonb(r) FROM '+source+' r EXCEPT ALL SELECT to_jsonb(r) FROM '+target+' r) q LIMIT 1')
   assert.equal(diff.length,0,'restore mismatch '+t)
   count+=rows.length
  }
  await query('DELETE FROM '+table+' WHERE id IN (SELECT id FROM '+table+' ORDER BY created_at DESC OFFSET 3)')
  await query('COMMIT')
  console.log('IC_BACKUP restored and compared',count,'rows',tables.length,'tables',bytes.length,'bytes, external',external)
 }
}finally{await db.end()}
