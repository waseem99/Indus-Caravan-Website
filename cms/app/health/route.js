import {getPayload} from 'payload'
import config from '../../payload.config.mjs'
export const dynamic='force-dynamic'
export async function GET(){
  try{
    const app=await getPayload({config})
    await app.count({collection:'tours'})
    return Response.json({status:'ready'})
  }catch{return Response.json({status:'unavailable'},{status:503})}
}
