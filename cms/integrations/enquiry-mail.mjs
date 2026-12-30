// For the approved release service only. The protected preview keeps its MIME sink.
import nodemailer from 'nodemailer'
import assert from 'node:assert/strict'

const address=/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i
export function enquiryMailer(env,createTransport=nodemailer.createTransport){
  assert(env.IC_MAIL_ENABLED==='true'&&env.IC_RUNTIME==='live'&&!env.VERCEL_ENV,'Live mail disabled')
  const {IC_SMTP_HOST:host,IC_SMTP_USER:user,IC_SMTP_PASSWORD:pass,IC_MAIL_FROM:from,IC_ENQUIRY_TO:to}=env
  const port=Number(env.IC_SMTP_PORT)
  assert(host&&/^[a-z0-9.-]+$/i.test(host)&&user&&pass&&[465,587].includes(port),'Incomplete SMTP configuration')
  assert(address.test(from)&&address.test(to),'Invalid sender or recipient')
  const transport=createTransport({
    host,port,secure:port===465,requireTLS:true,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},
    auth:{user,pass},disableFileAccess:true,disableUrlAccess:true,connectionTimeout:7000,socketTimeout:12000,
  })
  return async id=>{
    assert(Number.isSafeInteger(id)&&id>0)
    const result=await transport.sendMail({from,to,subject:'Indus Caravan enquiry #'+id,
      text:'A new enquiry is ready. Sign in to the CMS and open Enquiries to review record #'+id+'.'})
    if(!result.accepted?.includes(to))throw Error('Enquiry notification not accepted')
    return {accepted:true}
  }
}
