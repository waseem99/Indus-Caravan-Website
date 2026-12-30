import test from 'node:test'
import assert from 'node:assert/strict'
import {notifyPreview} from './leads.mjs'
test('only pre-connection failures retry once, with the same reference',async()=>{
 const seen=[]
 const sendEmail=async message=>{
  seen.push(message)
  if(seen.length===1)throw Object.assign(Error(),{code:'ECONNREFUSED'})
  return {simulated:true}
 }
 assert.equal(await notifyPreview({sendEmail},{id:7}),'simulated')
 assert.equal(seen.length,2)
 assert.deepEqual(seen[0],seen[1])
 for(const code of ['EAI_AGAIN','ETIMEDOUT']){
  let calls=0
  const fail=async()=>{calls++;throw Object.assign(Error(),{code})}
  assert.equal(await notifyPreview({sendEmail:fail},{id:8}),'failed')
  assert.equal(calls,code==='EAI_AGAIN'?2:1)
 }
})
