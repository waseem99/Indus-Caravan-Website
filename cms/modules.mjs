import nodemailer from 'nodemailer'
export const admin=({req})=>req.user?.role==='admin'
export const staff=({req})=>['admin','editor'].includes(req.user?.role)
const never=()=>false
const line=(name,extra={})=>({name,type:'text',...extra})
const long=name=>({name,type:'textarea'})
const photo=name=>({name,type:'upload',relationTo:'media'})
const rows=(name,fields)=>({name,type:'array',fields})
const select=(name,options)=>({name,type:'select',options,defaultValue:options[0],required:true})
export const pathOK=s=>/^\/(?!\/)[a-zA-Z0-9_.\/-]*$/.test(s)&&!s.includes('..')
const link=name=>line(name,{validate:v=>!v||pathOK(v)||/^https:\/\/[^\s]+$/.test(v)||'Use a local path or HTTPS link'})
const links=name=>rows(name,[line('label'),link('href')])
export const social=[line('canonical',{validate:v=>!v||pathOK(v)||'Use a site path'}),photo('socialImage'),{name:'noIndex',type:'checkbox'}]
const seo=[line('seoTitle'),long('seoDescription'),...social]
export const settings={
 slug:'website',access:{read:staff,readVersions:staff,update:staff},versions:{drafts:true},
 fields:[
  {type:'tabs',tabs:[
   {label:'Brand and contact',fields:[line('company'),photo('logo'),line('phone'),line('whatsapp'),line('contactEmail'),line('officeHours'),rows('offices',[line('name'),long('address'),line('phone'),link('map')]),links('networks')]},
   {label:'Navigation',fields:[links('navigation'),links('footer'),links('actions'),link('blogPath'),long('footerNote')]},
   {label:'About',fields:[long('overview'),long('credentials'),rows('team',[line('name'),line('position'),long('bio'),photo('portrait')])]},
   {label:'Content',fields:[rows('banners',[line('heading'),long('description'),photo('image'),link('href')]),rows('sections',[line('heading'),long('body'),photo('image'),links('buttons')]),rows('faqs',[line('question'),long('answer')]),rows('testimonials',[line('author'),long('quote')]),rows('filterLabels',[line('key'),line('label')])]},
   {label:'Search',fields:[rows('pages',[line('path',{validate:v=>pathOK(v)||'Use a site path'}),...seo]),line('measurementID',{validate:v=>!v||/^G-[A-Z0-9]+$/.test(v)||'Use a GA4 ID'})]}
  ]}
 ]
}
export const redirects={slug:'redirects',access:{read:staff,create:admin,update:admin,delete:admin},admin:{useAsTitle:'source'},fields:[
 ...['source','target'].map(name=>line(name,{required:true,unique:name==='source',validate:v=>pathOK(v)||'Use a local path'})),select('code',['301','302'])],
 hooks:{beforeChange:[async({req,data,originalDoc})=>{
  const {source,target}={...originalDoc,...data}
  if(source===target||/^\/(admin|api|service|_next)(\/|$)/.test(source))throw Error('Invalid redirect')
  const rules=await req.payload.find({req,collection:'redirects',pagination:false,where:{or:[{source:{equals:target}},{target:{equals:source}}]}})
  if(rules.docs.some(r=>r.id!==originalDoc?.id))throw Error('Redirect chains are disabled')
  return data
 }]}}
const sales=ctx=>staff(ctx)||ctx.req.user?.role==='enquiries'
export const enquiries={
 slug:'enquiries',admin:{useAsTitle:'name',defaultColumns:['name','country','visitor','tour','status','assignedTo','delivery','createdAt']},
 access:{create:never,read:sales,update:sales,delete:admin},
 fields:[
 ...[line('requestKey',{unique:true,required:true}),line('name'),{name:'email',type:'email'},line('country'),select('visitor',['traveller','agent']),line('tour'),line('dates'),{name:'groupSize',type:'number'},long('message'),line('referrer'),{name:'campaign',type:'json'},select('delivery',['pending','simulated','failed','sent'])].map(f=>({...f,access:{update:never},admin:{readOnly:true}})),
 select('status',['new','contacted','qualified','converted','closed']),
 {name:'assignedTo',type:'relationship',relationTo:'users'},long('notes')
 ]}
export const activity={slug:'activity',access:{read:admin,create:never,update:never,delete:never},fields:[line('actor'),line('action'),line('resource'),line('record')]}
export async function record(req,action,resource,id){
 await req.payload.create({req,collection:'activity',data:{actor:String(req.user?.id||'service'),action,resource,record:String(id)}})
}
export function tracked(model){
 const hooks=model.hooks||{}
 hooks.afterChange=[...(hooks.afterChange||[]),async({req,doc,operation})=>{await record(req,operation,model.slug,doc.id);return doc}]
 if(!['homepage','website'].includes(model.slug))hooks.afterDelete=[...(hooks.afterDelete||[]),async({req,doc})=>{await record(req,'delete',model.slug,doc.id);return doc}]
 return {...model,hooks}
}
// Preview uses an in-memory MIME transport. Nothing leaves the server or goes into logs.
const sink=nodemailer.createTransport({streamTransport:true,buffer:true,disableFileAccess:true,disableUrlAccess:true})
export const mail=()=>({name:'preview-sink',defaultFromAddress:'cms@example.invalid',defaultFromName:'Indus Caravan Preview',
 sendEmail:async message=>{
  const result=await sink.sendMail({...message,from:'cms@example.invalid',to:'preview@example.invalid'})
  if(!result.message?.length)throw Error('MIME generation failed')
  return {simulated:true,size:result.message.length}
 }})
