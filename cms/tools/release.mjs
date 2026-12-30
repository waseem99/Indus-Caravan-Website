// Protected preview only. Verification fixtures run separately on explicit QA builds.
import './safe.mjs'
import {execFileSync} from 'node:child_process'
if(!process.env.VERCEL)throw Error('Hosted preview only')
const run=script=>execFileSync(process.execPath,[script],{stdio:'inherit'})
const external=process.env.BLOB_STORE_ID||process.env.BLOB_READ_WRITE_TOKEN
if(external)run('tools/probe.mjs')
run('tools/backup.mjs')
run('preview.mjs')
if(external)run('tools/mirror.mjs')
if(process.argv.includes('--qa')){run('tools/inspect.mjs');run('tools/verify.mjs')}
