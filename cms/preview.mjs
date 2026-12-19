import './guard.mjs'
import {execFileSync} from 'node:child_process'
if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_PROJECT_ID !== 'prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn') {
  throw Error('Only the dedicated staging project may run this command')
}
if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) throw Error('Missing Preview configuration')
const run=(args)=>execFileSync('npm',args,{stdio:'inherit'})
run(['run','build'])
run(['run','payload','--','migrate'])
