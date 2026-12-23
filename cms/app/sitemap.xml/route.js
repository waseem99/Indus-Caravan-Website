import {getPayload} from 'payload'
import config from '../../payload.config.mjs'
import {active,onlyPublished,isTour,pathFor,esc} from '../../routes.mjs'
export const dynamic='force-dynamic'
export async function GET(req){
 const app=await getPayload({config})
 const {docs}=await app.find({...active,collection:'tours',where:onlyPublished,pagination:false,select:{route:true,noIndex:true,canonical:true}})
 const root=new URL(req.url).origin
 const urls=[...new Set(docs.filter(d=>!d.noIndex&&isTour(d.route)&&(!d.canonical||pathFor(d.canonical)===pathFor(d.route))).map(d=>pathFor(d.route)))].sort()
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(p=>'<url><loc>'+esc(root+p)+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml','Cache-Control':'private, no-store'}})
}
