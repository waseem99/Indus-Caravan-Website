import './safe.mjs'
import pg from 'pg'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {digest} from '../objects.mjs'
const db=new pg.Client({connectionString:process.env.DATABASE_URL})
await db.connect()
try{
 const all=(await db.query('SELECT m.id,m.width,m.height,m.filesize,m.alt,i.bytes,i.object_key FROM indus_cms_preview.media m LEFT JOIN indus_cms_preview.image_data i ON m.id=i.media_i_d')).rows
 const unique=new Set()
 for(const r of all){
  const b=Buffer.from(r.bytes,'base64'),info=await sharp(b).metadata()
  assert(b.length===Number(r.filesize)&&info.width===Number(r.width)&&info.height===Number(r.height)&&r.alt)
  if(r.object_key)assert.equal(r.object_key,'media/'+digest(b))
  unique.add(digest(b))
 }
 console.log('IC_MEDIA verified dimensions, sizes and alt',all.length,'unique file hashes',unique.size)
 const m=await db.query('SELECT count(*)::int AS orphans FROM indus_cms_preview.image_data i LEFT JOIN indus_cms_preview.media m ON m.id=i.media_i_d WHERE m.id IS NULL')
 assert.equal(m.rows[0].orphans,0)
 await db.query('DELETE FROM indus_cms_preview.submission_limits WHERE expires<now()')
 console.log('IC_MEDIA no orphaned byte records')
}finally{await db.end()}
