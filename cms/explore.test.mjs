import test from 'node:test'
import assert from 'node:assert/strict'
import {page,published,samples} from './explore.mjs'

test('published reads enforce access and request only card fields for the list',async()=>{
 const app={find:async options=>{
  assert.equal(options.overrideAccess,false)
  assert.equal(options.draft,false)
  assert.equal(options.where._status.equals,'published')
  if(options.limit)assert.equal(options.where.route.equals,samples[0].route)
  else assert.equal(options.select.itinerary,undefined)
  return {docs:samples.slice(0,1)}
 }}
 await published(app,null)
 await published(app,samples[0].route)
})
test('metadata and itinerary markup cannot terminate a script or attribute',()=>{
 const t={...samples[0],title:'</script><img src=x>',seoDescription:'"><iframe>'}
 const html=page([t],false,t.route)
 assert.doesNotMatch(html,/<img src=x>|<iframe>/)
 const ld=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
 assert.equal(ld.name,t.title)
 assert.equal(ld.itinerary.itemListElement[0].position,1)
 assert.match(html,/noindex/)
})
