import {getPayload} from 'payload'
import config from '../../payload.config.mjs'
import {samples,published,page} from '../../explore.mjs'

export const dynamic='force-dynamic'
export async function GET(req){
 const q=new URL(req.url).searchParams
 const sample=q.get('sample')==='1'
 const trip=sample?null:q.get('trip')
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
 'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}
 if(trip!==null&&!/^\/tour\/(tour|trek)\d+\/$/.test(trip))return new Response('Unknown trip',{status:404,headers})
 const tours=sample?samples:await published(await getPayload({config}),trip)
 if(trip&&!tours.length)return new Response('Trip unavailable',{status:404,headers})
 return new Response(page(tours,sample,trip),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
