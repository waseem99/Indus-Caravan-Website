import * as blob from '@vercel/blob'
import {createHash} from 'node:crypto'
const storeId='store_GBuKtWXbpIGp88oZ'
function options(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_PROJECT_ID!=='prj_hmH0go5aDfaaJiSNHmnMNsnuhRGn')throw Error('Dedicated preview storage required')
 return {storeId,access:'private'}
}
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const put=(path,bytes,contentType='application/octet-stream')=>blob.put(path,bytes,{...options(),contentType,allowOverwrite:true,addRandomSuffix:false})
export async function get(path){
 const r=await blob.get(path,{...options(),useCache:false})
 if(r?.statusCode!==200)throw Error('Missing private file')
 return Buffer.from(await new Response(r.stream).arrayBuffer())
}
export const remove=path=>blob.del(path,options())
