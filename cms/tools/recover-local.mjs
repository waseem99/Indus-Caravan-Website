// Restore into a NEW, randomly named loopback database only. Never write back to the source.
import './safe.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createDecipheriv,randomBytes,scryptSync} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import pg from 'pg'
assert(!process.env.VERCEL)
const url=new URL(process.env.DATABASE_URL)
assert(url.hostname==='127.0.0.1'&&url.pathname==='/indus_stage')
const source=new pg.Client({connectionString:url.href})
const name='indus_drill_'+randomBytes(8).toString('hex')
const schema='indus_cms_preview'
const id=s=>{assert(/^[a-z0-9_]+$/.test(s));return '"'+s+'"'}
await source.connect()
try{
 const copy=process.argv[2]?readFileSync(process.argv[2]):(await source.query('SELECT body FROM indus_cms_preview_backups.archives ORDER BY created_at DESC LIMIT 1')).rows[0].body
 const decipher=createDecipheriv('aes-256-gcm',scryptSync(process.env.PAYLOAD_SECRET,'indus-backup-v1',32),copy.subarray(0,12))
 decipher.setAuthTag(copy.subarray(-16))
 const data=JSON.parse(gunzipSync(Buffer.concat([decipher.update(copy.subarray(12,-16)),decipher.final()])))
 await source.query('CREATE DATABASE '+id(name))
 url.pathname='/'+name
 execFileSync('npm',['run','payload','--','migrate'],{stdio:'inherit',env:{...process.env,DATABASE_URL:url.href,DATABASE_URL_UNPOOLED:url.href}})
 const db=new pg.Client({connectionString:url.href})
 await db.connect()
 try{
  const q=async(s,v)=>(await db.query(s,v)).rows
  const tables=await q('SELECT tablename FROM pg_tables WHERE schemaname=$1',[schema])
  assert.deepEqual(tables.map(t=>t.tablename).sort(),Object.keys(data).sort(),'Use the migration revision matching this archive')
  const migrations=await q('SELECT name FROM indus_cms_preview.payload_migrations')
  assert.deepEqual(migrations.map(r=>r.name).sort(),data.payload_migrations.map(r=>r.name).sort())
  const fk=await q(`SELECT c.relname child, p.relname parent FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_class p ON p.oid=k.confrelid WHERE k.contype='f' AND c.relnamespace=$1::regnamespace`,[schema])
  const left=new Set(Object.keys(data).filter(t=>t!=='payload_migrations'&&data[t].length))
  let count=0
  await q('BEGIN')
  while(left.size){
   const t=[...left].find(t=>!fk.some(r=>r.child===t&&left.has(r.parent)&&r.parent!==t))
   assert(t,'Cyclic foreign keys require a dedicated restore migration')
   const target=schema+'.'+id(t)
   const rows=JSON.stringify(data[t])
   await q('INSERT INTO '+target+' SELECT * FROM json_populate_recordset(NULL::'+target+',$1)',[rows])
   const diff=await q('SELECT to_jsonb(r) FROM '+target+' r EXCEPT ALL SELECT to_jsonb(r) FROM json_populate_recordset(NULL::'+target+',$1) r LIMIT 1',[rows])
   assert.equal(diff.length,0,t)
   assert.equal((await q('SELECT count(*)::int AS n FROM '+target))[0].n,data[t].length)
   left.delete(t)
   count+=data[t].length
  }
  const seq=await q("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=$1 AND column_default LIKE 'nextval%'",[schema])
  for(const r of seq){
   const t=schema+'.'+id(r.table_name),c=id(r.column_name)
   await q('SELECT setval(pg_get_serial_sequence($1,$2),COALESCE(MAX('+c+'),0)+1,false) FROM '+t,[t,r.column_name])
  }
  await q('COMMIT')
  console.log('IC_RECOVERY restored to fresh loopback database',count,'rows',seq.length,'sequences','tour count',data.tours.length)
 }finally{await db.end()}
 // Only the disposable database created by this successful drill is removed.
 await source.query('DROP DATABASE '+id(name))
}finally{await source.end()}
