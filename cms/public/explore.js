'use strict'
;(()=>{
 const {tours,sample,trip}=JSON.parse(document.getElementById('data').textContent)
 const main=document.querySelector('main')
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const names={northern:'Northern Pakistan',hindukush:'Hindu Kush',central:'Central Pakistan',southern:'Southern Pakistan',daytrip:'Day trip',photogenic:'Photography',trekking:'Trekking',wildlife:'Wildlife',bird:'Birding',horse:'Horse riding',heritage:'Heritage'}
 const params=new URLSearchParams(location.search)
 const campaign={}
 for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){
  const value=params.get(key)
  if(value&&/^[\w .-]{1,120}$/.test(value))campaign[key]=value
 }
 // Deliberately local. No third-party scripts, URLs, search terms or form fields.
 const events=window.previewEvents=[]
 const track=(event,t)=>events.push({event,page_path:t?.route||'/explore'})
 const filters={search:'',areas:'',themes:''}
 function picture(t,id=t.cover,hero=false){
  const loading=hero?'eager':'lazy'
  if(sample&&t.image)return '<img alt="" loading="'+loading+'" src="'+esc(t.image)+'">'
  if(!id)return '<div class="art" aria-hidden="true">Indus Caravan</div>'
  const url='/service/photo?route='+encodeURIComponent(t.route)+'&amp;id='+Number(id)+'&amp;width='
  return '<img alt="" loading="'+loading+'" src="'+url+'480" srcset="'+[240,480,960,1440].map(w=>url+w+' '+w+'w').join(', ')+'" sizes="(max-width: 850px) 90vw, '+(hero?'55vw':'33vw')+'">'
 }
 function options(key){
  const keys=[...new Set(tours.flatMap(t=>t[key]||[]))]
  return keys.sort().map(v=>'<option value="'+esc(v)+'">'+esc(names[v]||v)+'</option>').join('')
 }
 function catalogue(){
  track('page_view')
  main.innerHTML=`<div class="eyebrow">The journey collection</div><h1>Explore Pakistan</h1>
  <p>Find a trip by region, season or interest. Open a journey to see its itinerary.</p>
  <div class="filters"><label>Search<input type="search" placeholder="Try Hunza or autumn" id="search"></label>
  <label>Region<select id="areas"><option value="">All regions</option>${options('areas')}</select></label>
  <label>Interest<select id="themes"><option value="">All interests</option>${options('themes')}</select></label>
  <button id="reset">Clear filters</button></div><div role="status" id="count"></div><div class="grid"></div>`
  const update=()=>{
   const matches=tours.filter(t=>['areas','themes'].every(k=>!filters[k]||t[k]?.includes(filters[k]))&&
    [t.title,t.duration,t.season,...[...t.areas||[],...t.themes||[]].map(v=>names[v]||v)].join(' ').toLowerCase().includes(filters.search.trim().toLowerCase()))
   document.querySelector('#count').textContent=matches.length+' journey'+(matches.length===1?'':'s')
   document.querySelector('.grid').innerHTML=matches.map(t=>{
    const href=sample?'#'+tours.indexOf(t):'?'+new URLSearchParams({...campaign,trip:t.route})
    return `<a class="card" href="${esc(href)}">${picture(t)}<small>${esc(t.duration)} · ${esc(t.season)}</small><h3>${esc(t.title)}</h3>View itinerary →</a>`
   }).join('')||(tours.length?'No matches. Try clearing a filter.':'No published journeys yet. <a href="?sample=1">Explore samples</a>')
  }
  for(const k in filters){
   const el=document.getElementById(k)
   el.value=filters[k]
   el.oninput=()=>{filters[k]=el.value;update()}
  }
  document.getElementById('reset').onclick=()=>{
   for(const k in filters)document.getElementById(k).value=filters[k]=''
   update()
  }
  update()
 }
 function detail(t){
  track('page_view',t);track('view_tour',t)
  document.title=t.title+' | Indus Caravan'
  main.innerHTML=`<div class="eyebrow"><a href="${sample?'#':'/explore?'+esc(new URLSearchParams(campaign))}">← All journeys</a></div>
  <h1>${esc(t.title)}</h1><p>${[t.duration,t.season,t.difficulty].filter(Boolean).map(esc).join(' · ')} &nbsp; <a href="#enquiry" id="jump">Plan a trip ↓</a></p>
  <div class="pair"><article>${picture(t,t.cover,true)}<p>${esc(t.summary)}</p><h2>Itinerary</h2>
  ${(t.itinerary||[]).map((r,i)=>'<details '+(i?'':'open')+'><summary>'+esc(r.period)+'</summary><p>'+esc(r.description)+'</p></details>').join('')}
  ${t.inclusions?'<h2>Included</h2><p>'+esc(t.inclusions)+'</p>':''}
  ${(t.gallery||[]).filter(id=>id!==t.cover).map(id=>picture(t,id)).join('')}</article>
  <aside id="enquiry"><h2>Plan your trip</h2><p>${sample?'Simulation only. Nothing is saved.':'Test entries are stored in the staging CMS.'} Use fictional details and an @example.invalid address.</p>
  <form><label>Name<input name="name" maxlength="120" required></label><label>Country<input name="country" maxlength="120" required></label>
  <label class="wide">Test email<input name="email" type="email" pattern="[^@ ]+@example[.]invalid" placeholder="guest@example.invalid" maxlength="254" required></label>
  <label>Enquiring as<select name="visitor"><option value="traveller">Traveller</option><option value="agent">Agent</option></select></label>
  <label>Travellers<input type="number" name="groupSize" min="1" max="500" value="2" required></label>
  <label class="wide">Travel dates<input name="dates" maxlength="120" placeholder="Flexible" required></label>
  <label class="wide">Message<textarea name="message" rows="3" maxlength="3000" required></textarea></label>
  <button class="wide">Test enquiry</button><div class="wide" role="alert"></div></form>
  <button id="wa" type="button">Simulate WhatsApp click</button><div role="status"></div></aside></div>`
  document.querySelector('#jump').onclick=e=>{e.preventDefault();document.querySelector('aside').scrollIntoView()}
  document.querySelector('#wa').onclick=e=>{track('whatsapp_click',t);e.target.nextElementSibling.textContent='Click recorded locally. No message sent.'}
  const form=document.querySelector('form'),button=form.querySelector('button'),error=form.querySelector('[role=alert]')
  const requestKey=crypto.randomUUID()
  form.addEventListener('input',()=>track('enquiry_start',t),{once:true})
  form.onsubmit=async e=>{
   e.preventDefault()
   if(button.disabled)return
   const body=Object.fromEntries(new FormData(form))
   if(Object.values(body).some(v=>!v.trim())){error.textContent='Complete all fields.';return}
   button.disabled=true
   error.textContent=''
   try{
    let duplicate=false
    if(!sample){
     const res=await fetch('/service/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...body,groupSize:Number(body.groupSize),tour:t.route,requestKey,referrer:'/explore',campaign})})
     if(res.status===429){error.textContent='Too many attempts. Try again in ten minutes.';return}
     const result=await res.json()
     if(!res.ok||result.accepted!==true)throw Error()
     duplicate=result.duplicate===true
     if(!duplicate&&res.status===201)track('generate_lead',t)
    }else track('sample_enquiry',t)
    form.innerHTML='<p class="wide" role="status">'+(sample?'Simulation complete. Nothing saved.':duplicate?'Already received. No new enquiry created.':'Test enquiry saved in the CMS.')+' No email sent.</p>'
   }catch{error.textContent='Unable to confirm. Check the fields and retry here.'}
   finally{button.disabled=false}
  }
 }
 function render(){
  const selected=trip?tours[0]:sample&&/^#\d+$/.test(location.hash)&&tours[Number(location.hash.slice(1))]
  if(selected)detail(selected)
  else {document.title='Explore Pakistan | Indus Caravan';catalogue()}
  window.scrollTo(0,0)
 }
 if(sample)window.addEventListener('hashchange',render)
 render()
})()
