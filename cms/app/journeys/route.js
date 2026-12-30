import {attachPlaces} from '../../routes.mjs'
import {getPayload} from 'payload'
import sharp from 'sharp'
import config from '../../payload.config.mjs'
import {readMedia} from '../../storage.mjs'

export const dynamic='force-dynamic'
const headers={
 'Cache-Control':'private, no-store',
 'X-Robots-Tag':'noindex, nofollow, noarchive',
 'Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
 'Referrer-Policy':'no-referrer'
}
const reject=status=>new Response(status===403?'Sign in to the CMS as an editor first.':'Unavailable',{status,headers})
const fields=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,true]))
const safe=data=>JSON.stringify(data).replaceAll('<','\\u003c')
export async function GET(req){
 const app=await getPayload({config})
 const q=new URL(req.url).searchParams
 const draft=q.get('draft')==='1'
 const {user}=draft||q.has('image')||!q.has('trip')?await app.auth({headers:req.headers}):{}
 const staff=['admin','editor'].includes(user?.role)
 if((draft||q.has('image'))&&!staff)return reject(403)
 if(q.has('image')){
  const id=Number(q.get('image')),width=Number(q.get('width')||960)
  if(!Number.isSafeInteger(id)||id<1||![480,960,1440].includes(width))return reject(404)
  const media=await app.find({collection:'media',user,overrideAccess:false,depth:0,where:{id:{equals:id}},limit:1})
  if(!media.docs.length)return reject(404)
  const bytes=await readMedia({payload:app},id)
  if(!bytes)return reject(404)
  const data=await sharp(bytes).rotate().resize({width,withoutEnlargement:true}).webp({quality:82}).toBuffer()
  return new Response(data,{headers:{...headers,'Content-Type':'image/webp'}})
 }
 const access={overrideAccess:false,depth:0,user:draft?user:null,draft}
 const where=draft?{}:{_status:{equals:'published'}}
 const common='title route cover duration season areas themes difficulty destinations summary'
 if(q.has('trip')){
  const route=q.get('trip')
  if(!/^\/tour\/(tour|trek)\d+\/$/.test(route))return reject(404)
  const {docs}=await app.find({...access,collection:'tours',where:{...where,route:{equals:route}},limit:1,
   select:fields(common+' gallery inclusions itinerary')})
  return docs.length?Response.json((await attachPlaces(app,docs,access))[0],{headers}):reject(404)
 }
 const {docs}=await app.find({...access,collection:'tours',where,pagination:false,sort:'title',select:fields(common)})
 // Globals are staff-only. No privileged fallback and no raw global in the response.
 const home=staff?await app.findGlobal({slug:'homepage',user,depth:0,overrideAccess:false}):{}
 const site=staff?await app.findGlobal({slug:'website',user,depth:0,overrideAccess:false,draft}):{}
 const rows=await attachPlaces(app,docs,access)
 const data={draft,staff,tours:rows.filter(t=>/^\/tour\/(tour|trek)\d+\/$/.test(t.route)),
  headline:home.headline,intro:home.intro,hero:home.hero,featured:home.featuredTours||[],
  overview:site.overview,credentials:site.credentials,
  faqs:(site.faqs||[]).map(({question,answer})=>({question,answer})),
  reviews:(site.testimonials||[]).map(({author,quote})=>({author,quote}))}
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>Indus Caravan | Explore Pakistan</title>
 <link rel="stylesheet" href="/journeys.css"></head><body class="A"><main id="app"><noscript>Enable JavaScript to explore Pakistan.</noscript></main>
 <script type="application/json" id="content">${safe(data)}</script><script src="/events.js" defer></script><script src="/journeys.js" defer></script></body></html>`,
 {headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
