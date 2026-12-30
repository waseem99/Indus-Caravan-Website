import {createHmac} from 'node:crypto'
import {pathOK} from './modules.mjs'
const failure=(status,error)=>Response.json({error},{status})
const short=(s,n=120)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\x00-\x1f]/.test(s)
export const tracking=(type,route)=>({event:type==='form'?'generate_lead':'whatsapp_click',page_path:route})
export async function submit(app,req){
 const origin=req.headers.get("origin")
 if(origin&&origin!==new URL(req.url).origin)return failure(403,"Origin")
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return failure(415,'JSON required')
 if(Number(req.headers.get('content-length'))>16384)return failure(413,'Size')
 const reader=req.body?.getReader()
 if(!reader)return failure(400,'JSON')
 const chunks=[]
 let size=0
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.byteLength
  if(size>16384){await reader.cancel();return failure(413,'Size')}
  chunks.push(value)
 }
 const raw=Buffer.concat(chunks).toString('utf8')
 let b
 try{b=JSON.parse(raw)}catch{return failure(400,'JSON')}
 if(!b||b.website||!short(b.requestKey,64)||!/^[a-z0-9-]{24,64}$/i.test(b.requestKey))return failure(400,'Invalid submission')
 const fields=[]
 for(const f of ['name','country','dates'])if(!short(b[f]))fields.push(f)
 if(!short(b.email,254)||!/^\S+@example\.invalid$/i.test(b.email)||b.email.split('@').length!==2)fields.push('email')
 if(!['traveller','agent'].includes(b.visitor))fields.push('visitor')
 if(!Number.isInteger(b.groupSize)||b.groupSize<1||b.groupSize>500)fields.push('groupSize')
 if(typeof b.message!=='string'||!b.message.trim()||b.message.length>3000)fields.push('message')
 if(b.referrer&&(!short(b.referrer,250)||!pathOK(b.referrer)))fields.push('referrer')
 if(b.tour&&(!short(b.tour)||!/^\/tour\/(tour|trek)\d+\/$/.test(b.tour)))fields.push('tour')
 if(fields.length)return Response.json({fields},{status:422})
 const key=createHmac('sha256',process.env.PAYLOAD_SECRET).update(req.headers.get('x-vercel-forwarded-for')||'local').digest('hex')
 const q=await app.db.pool.query(`INSERT INTO indus_cms_preview.submission_limits AS l VALUES ($1,now()+interval '10 minutes',1)
 ON CONFLICT (key) DO UPDATE SET hits=CASE WHEN l.expires<now() THEN 1 ELSE l.hits+1 END, expires=CASE WHEN l.expires<now() THEN EXCLUDED.expires ELSE l.expires END RETURNING hits`,[key])
 if(q.rows[0].hits>10)return failure(429,'Retry later')
 const collection='enquiries'
 const requestKey=createHmac('sha256',process.env.PAYLOAD_SECRET).update(b.requestKey+'|'+b.email.toLowerCase()).digest('hex')
 const find=async()=> (await app.find({collection,where:{requestKey:{equals:requestKey}},limit:1,depth:0})).docs[0]
 const duplicate=d=>['sent','simulated'].includes(d.delivery)?Response.json({accepted:true,duplicate:true}):failure(503,'Delivery pending')
 const old=await find()
 if(old)return duplicate(old)
 if(b.tour&&!(await app.find({collection:'tours',overrideAccess:false,where:{route:{equals:b.tour}},depth:0,limit:1})).totalDocs)return failure(422,'Unavailable tour')
 const campaign={}
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(short(b.campaign?.[k]))campaign[k]=b.campaign[k]
 const {name,email,country,visitor,tour,dates,groupSize,message,referrer}=b
 let doc
 try{doc=await app.create({collection,data:{requestKey,name,email,country,visitor,tour,dates,groupSize,message,referrer,campaign}})}
 catch(e){const prior=await find();if(prior)return duplicate(prior);throw e}
 const delivery=await notifyPreview(app,doc)
 await app.update({collection,id:doc.id,data:{delivery}})
 if(delivery==='failed')return failure(503,'Notification failed')
 return Response.json({accepted:true,delivery,analytics:tracking('form',tour||'/contact/')},{status:201})
}
export async function csv(app,user){
 const columns=['id','createdAt','name','email','country','visitor','tour','dates','groupSize','message','status','assignedTo','referrer','campaign','delivery','notes']
 const cell=v=>{let s=typeof v==='object'&&v?JSON.stringify(v):String(v??'');return '"'+(/^\s*[=+@-]|^[\t\r\n]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'}
 const out=[columns.join(',')]
 for(let page=1; ;page++){
  const r=await app.find({collection:'enquiries',limit:100,page,depth:0,user,overrideAccess:false,sort:'id'})
  for(const d of r.docs)out.push(columns.map(k=>cell(d[k])).join(','))
  if(!r.hasNextPage)break
 }
 await app.create({collection:'activity',data:{actor:String(user.id),action:'export',resource:'enquiries',record:String(out.length-1)}})
 return new Response(out.join('\r\n'),{headers:{'Content-Type':'text/csv;charset=utf-8','Content-Disposition':'attachment; filename="enquiries.csv"','Cache-Control':'private,no-store'}})
}

// The staging transport is a local MIME sink. Do not automatically retry ambiguous failures.
export async function notifyPreview(app,doc){
 const {name,email,country,visitor,tour,dates,groupSize,message}=doc
 const text=['Trip: '+(tour||'General enquiry'),'Dates: '+dates,'Group: '+groupSize,
   'Type: '+visitor,'From: '+name+' ('+country+')',email,'',message].join('\n')
 for(let attempt=1;attempt<=2;attempt++){
  try{
   const result=await app.sendEmail({to:'preview@example.invalid',subject:'New travel enquiry #'+doc.id,text})
   return result?.simulated?'simulated':'sent'
  }catch(err){
   if(attempt===2||!['ECONNREFUSED','EAI_AGAIN'].includes(err?.code))return 'failed'
  }
 }
}
