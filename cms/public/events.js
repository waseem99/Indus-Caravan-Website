// In-memory QA events only. Never transmit, persist, or include form fields or raw queries.
;(()=>{
 const events=window.previewEvents=[]
 const allowed=new Set(['page_view','view_item_list','view_item','add_to_wishlist','remove_from_wishlist','form_start','generate_lead','filter_journeys','select_enquiry'])
 const record=(event,path='/journeys')=>{
  if(!allowed.has(event)||!/^\/(?:journeys|tour\/(?:tour|trek)\d+\/?)$/.test(path))return
  if(events.length>=150)events.shift()
  events.push(Object.freeze({event,page_path:path}))
 }
 window.recordJourney=record
 if(/^\/tour\/(?:tour|trek)\d+\/?$/.test(location.pathname)){
  const path=location.pathname.replace(/\/?$/,'/')
  record('page_view',path)
  record('view_item',path)
  document.addEventListener('click',e=>{
   if(e.target.closest('a[href*="#contact/"]'))record('select_enquiry',path)
  })
 }
})()
