import {put,get,remove} from '../objects.mjs'
import {randomBytes} from 'node:crypto'
try{
  const b=randomBytes(24),k='checks/'+b.toString('hex')
  await put(k,b);console.log('IC_STORAGE private write passed')
  if(!(await get(k)).equals(b))throw Error('roundtrip')
  await remove(k)
  console.log('IC_STORAGE verified')
}catch(e){console.error('IC_STORAGE',e.name,Boolean(process.env.VERCEL_OIDC_TOKEN),String(e.message).replace(/[a-zA-Z0-9_.-]{12,}/g,'*').slice(0,100));process.exit(1)}
