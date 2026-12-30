import assert from 'node:assert/strict'
if(process.env.VERCEL){
 assert(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_PROJECT_ID==='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn')
}else{
 const db=new URL(process.env.DATABASE_URL)
 assert(db.hostname==='127.0.0.1'&&db.pathname==='/indus_stage')
}
