import {test} from 'node:test'
import assert from 'node:assert/strict'
import {enquiryMailer} from './enquiry-mail.mjs'
import {analyticsForwarder} from './analytics.mjs'

test('mail requires explicit live opt-in, fixed recipient and encrypted delivery',async()=>{
 const env={IC_RUNTIME:'live',IC_MAIL_ENABLED:'true',IC_SMTP_HOST:'smtp.example.invalid',IC_SMTP_PORT:'587',
   IC_SMTP_USER:'test',IC_SMTP_PASSWORD:'fixture',IC_MAIL_FROM:'from@example.invalid',IC_ENQUIRY_TO:'desk@example.invalid'}
 let mail
 const factory=config=>{
   assert(config.requireTLS&&config.tls.rejectUnauthorized&&config.disableFileAccess)
   return {sendMail:async data=>{mail=data;return {accepted:[data.to]}}}
 }
 for(const change of [{VERCEL_ENV:'preview'},{IC_MAIL_ENABLED:'false'},{IC_ENQUIRY_TO:'a@example.invalid,b@example.invalid'}]){
   assert.throws(()=>enquiryMailer({...env,...change},factory))
 }
 const notify=enquiryMailer(env,factory)
 await assert.rejects(notify('bad'))
 await notify(27)
 assert.equal(mail.to,env.IC_ENQUIRY_TO)
 assert.match(mail.text,/#27/)
 assert(!mail.text.includes('@'))
})
test('analytics drops preview traffic, non-consensual events and arbitrary data',()=>{
 const sent=[]
 let granted=false
 const config={origin:'https://www.induscaravan.com',measurementId:'G-TEST123',consent:()=>granted,gtag:(...v)=>sent.push(v)}
 const record=analyticsForwarder(config)
 const item={event:'generate_lead',page_path:'/tour/tour12/',email:'test@example.invalid'}
 assert.equal(record(item),false)
 granted=true
 assert.equal(analyticsForwarder({...config,origin:'https://test.vercel.app'})(item),false)
 assert.equal(record({...item,page_path:'/journeys?secret=data'}),false)
 assert.equal(record({...item,event:'arbitrary'}),false)
 assert(record(item))
 assert.equal(sent.length,1)
 assert(!JSON.stringify(sent).includes(item.email))
})
