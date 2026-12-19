import {getPayload} from 'payload'
import config from '../../payload.config.mjs'
export const dynamic='force-dynamic'
export async function GET(req){
 const app=await getPayload({config})
 const docs=(await app.find({collection:'tours',overrideAccess:false,pagination:false,depth:0})).docs
 const root=new URL(req.url).origin
 const urls=[...new Set(docs.filter(d=>!d.noIndex).map(d=>d.canonical||d.route))]
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(p=>'<url><loc>'+root+p+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}})
}
