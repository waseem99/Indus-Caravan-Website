import {after} from 'next/server'
import {getPayload} from 'payload'
import config from '../../../payload.config.mjs'
import {snapshot} from '../../../tools/snapshot.mjs'
import {get,digest} from '../../../objects.mjs'

export const dynamic='force-dynamic'
export const runtime='nodejs'
export const maxDuration=300
const result=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})

// Vercel authentication is required for the whole Preview. This endpoint takes
// no arguments and cannot select a destination, force an extra run, or restore.
export async function GET(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_PROJECT_ID!=='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn'||!process.env.BLOB_STORE_ID)return result({status:'disabled'},404)
 try{
  const app=await getPayload({config})
  const {rows:[state]}=await app.db.pool.query(`
   SELECT max(checked_at) AS verified,
          coalesce((max(checked_at) AT TIME ZONE 'Asia/Karachi')::date = (now() AT TIME ZONE 'Asia/Karachi')::date,false) AS current,
          (SELECT object_key FROM indus_cms_preview.image_data WHERE object_key IS NOT NULL ORDER BY id LIMIT 1) AS sample,
          (SELECT count(*) FROM indus_cms_preview.media m LEFT JOIN indus_cms_preview.image_data i ON m.id=i.media_i_d WHERE i.object_key IS NULL)::int AS unavailable
   FROM indus_cms_preview_backups.daily`)
  if(!state.current)after(async()=>{
   try{const r=await snapshot({daily:true});console.log('IC_DAILY',r.state)}
   catch(e){console.error('IC_DAILY failed',e.name)}
  })
  const verified=state.verified?.toISOString()||null
  if(state.unavailable||!state.sample||!/^media\/[0-9a-f]{64}$/.test(state.sample)||'media/'+digest(await get(state.sample))!==state.sample)return result({status:'media_error',verified},503)
  return result({status:'ready',daily:state.current?'verified':'due',verified})
 }catch(e){
  console.error('IC_MAINTENANCE failed',e.name)
  return result({status:'unavailable'},503)
 }
}
