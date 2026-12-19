import './safe.mjs'
import pg from 'pg'
import assert from 'node:assert/strict'
import {randomBytes,createCipheriv,createDecipheriv,scryptSync} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {put,get} from '../objects.mjs'
export async function snapshot({daily=false,localStore}={}){
if(localStore&&process.env.VERCEL)throw Error('Local test only')
if(daily&&!localStore&&!process.env.BLOB_STORE_ID)throw Error('Private storage required')
const storage=localStore||{put,get}
const db=new pg.Client({connectionString:process.env.DATABASE_URL_UNPOOLED||process.env.DATABASE_URL})
const schema='indus_cms_preview'
const table='indus_cms_preview_backups.archives'
const external=Boolean(localStore||process.env.BLOB_STORE_ID||process.env.BLOB_READ_WRITE_TOKEN)
const query=async(q,p)=>(await db.query(q,p)).rows
const identify=n=>{assert(/^[a-z0-9_]+$/.test(n));return '"'+n+'"'}
const key=scryptSync(process.env.PAYLOAD_SECRET,'indus-backup-v1',32)
await db.connect()
try{
 await query('BEGIN ISOLATION LEVEL REPEATABLE READ')
 const [lock]=await query('SELECT pg_try_advisory_xact_lock(983402624,514425) AS locked')
 if(!lock.locked){
  if(daily)return {state:'busy'}
  throw Error('Backup already in progress')
 }
 await query('CREATE SCHEMA IF NOT EXISTS indus_cms_preview_backups')
 await query('CREATE TABLE IF NOT EXISTS '+table+'(id text PRIMARY KEY, body bytea NOT NULL, created_at timestamptz DEFAULT now())')
 await query('CREATE TABLE IF NOT EXISTS indus_cms_preview_backups.daily (slot integer PRIMARY KEY, checked_at timestamptz NOT NULL, archive_bytes integer NOT NULL)')
 const [clock]=await query("SELECT extract(dow from now() at time zone 'Asia/Karachi')::int AS slot")
 if(daily&&(await query("SELECT 1 FROM indus_cms_preview_backups.daily WHERE (checked_at at time zone 'Asia/Karachi')::date=(now() at time zone 'Asia/Karachi')::date LIMIT 1")).length){
  await query('ROLLBACK')
  return {state:'current'}
 }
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
  if(!daily)await query('INSERT INTO '+table+'(id,body) VALUES ($1,$2)',[id,bytes])
  let copy=daily?null:(await query('SELECT body FROM '+table+' WHERE id=$1',[id]))[0].body
  if(external){
   const path=daily?'daily/slot-'+clock.slot+'.enc':'backups/'+id+'.enc'
   await storage.put(path,bytes)
   copy=await storage.get(path)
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
  if(daily){
   await query('INSERT INTO indus_cms_preview_backups.daily (slot,checked_at,archive_bytes) VALUES ($1,now(),$2) ON CONFLICT (slot) DO UPDATE SET checked_at=excluded.checked_at,archive_bytes=excluded.archive_bytes',[clock.slot,bytes.length])
  }else await query('DELETE FROM '+table+' WHERE id IN (SELECT id FROM '+table+' ORDER BY created_at DESC OFFSET 3)')
  await query('COMMIT')
  console.log('IC_BACKUP restored and compared',count,'rows',tables.length,'tables',bytes.length,'bytes, external',external)
  return {state:'verified',rows:count}
 }
}finally{await db.end()}
}
