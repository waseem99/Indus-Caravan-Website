// Use only from a protected GitHub environment on the trusted feature branch.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,lstatSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
const project='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn'
const team='team_bZSDjtZsqWdiMYCGbFzlGj6w'
const name='indus-caravan-cms-staging'
const files=execFileSync('git',['ls-files','-z','.'],{encoding:'utf8'}).split('\0').filter(Boolean)
 .filter(f=>/^public\/(explore|journeys|events|journal)\.(css|js)$|^(app\/|migrations\/|tools\/).*\.(js|jsx|ts|json|mjs)$|^[a-z-]+(\.config)?\.mjs$|^package(-lock)?\.json$/.test(f)).map(file=>{
  assert(lstatSync(file).isFile()&&!file.split('/').includes('..'))
  return {file,data:readFileSync(file,'utf8')}
 })
for(const file of ['public/journal.css','public/events.js','public/journeys.js','public/journeys.css','public/explore.js','public/explore.css','payload.config.mjs','next.config.mjs','tools/release.mjs','package-lock.json','app/health/route.js'])assert(files.some(f=>f.file===file),file)
const body={target:'staging',name,project,files,projectSettings:{framework:'nextjs',nodeVersion:'24.x',buildCommand:'node tools/release.mjs',installCommand:'npm ci --no-audit --no-fund'}}
if(process.argv.includes('--check')){console.log('Validated staging manifest',files.length);process.exit(0)}
const env=process.env
assert(env.GITHUB_REPOSITORY==='waseem99/Indus-Caravan-Website'&&env.GITHUB_REF==='refs/heads/feature/payload-cms'&&env.GITHUB_EVENT_NAME==='push'&&env.IC_PREVIEW_TOKEN)
async function api(path,body){
 const r=await fetch('https://api.vercel.com/'+path+'?teamId='+team,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+env.IC_PREVIEW_TOKEN,'Content-Type':'application/json'},body:body&&JSON.stringify(body),redirect:'error'})
 assert(r.ok,'Vercel preview HTTP '+r.status)
 return r.json()
}
const p=await api('v9/projects/'+project)
assert(p.id===project&&p.name===name&&p.ssoProtection&&p.ssoProtection.deploymentType)
const d=await api('v13/deployments',body)
assert(d.id&&d.target==='staging')
for(let i=0;i<100;i++){
 await pause(12000)
 const status=await api('v13/deployments/'+d.id)
 assert(status.target==='staging'&&status.projectId===project)
 if(status.readyState==='READY'){console.log('Staging ready');process.exit(0)}
 assert(!['ERROR','CANCELED'].includes(status.readyState),'Preview deployment failed')
}
throw Error('Timeout waiting for staging')
