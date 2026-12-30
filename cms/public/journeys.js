const mountain='<svg viewBox="0 0 52 40" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M2 32 16 11l5 7L30 4l20 28H2Zm11 0 8-14m-2 4 9-5 3 5 4-6 6 5M8 37h35"/></svg>'
const brand='<a class="brand" href="#home">'+mountain+'<div>INDUS<span>CARAVAN</span></div></a>'
const $=id=>document.getElementById(id)
const data=JSON.parse($('content').textContent)
const {tours,draft,staff}=data
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const words={northern:'Northern Pakistan',central:'Central Pakistan',southern:'Southern Pakistan',hindukush:'Hindu Kush',photogenic:'Photography',trekking:'Trekking',heritage:'Heritage',daytrip:'Day trips',bird:'Birding',horse:'Horse riding',wildlife:'Wildlife'}
const track=(event,path)=>{if(!draft)window.recordJourney?.(event,path)}
const saved=new Set()
const featured=data.featured.map(id=>tours.find(t=>t.id===id)).filter(Boolean)
const priority=[...new Set([...featured,...tours])]
const slides=priority.filter(t=>t.cover).slice(0,3)
if(!slides.length&&priority.length)slides.push(priority[0])
let slide=0,revision=0
const state={areas:'',themes:'',season:'',duration:'',difficulty:'',places:'',search:''}
const attrs={areas:['Region','All regions'],themes:['Experience','All interests'],season:['When','All seasons'],duration:['Duration','Any length'],places:['Destination','All destinations'],difficulty:['Difficulty','All levels']}
const tags=(t,k)=>[].concat(t[k]||[]).filter(Boolean)
const values=k=>[...new Set(tours.flatMap(t=>tags(t,k)))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
const options=(k)=>values(k).map(v=>`<option value="${esc(v)}" ${state[k]===v?'selected':''}>${esc(words[v]||v)}</option>`).join('')
const link=(path,title,c='cta')=>`<a class="${c}" href="#${path}">${esc(title)}</a>`
const url=t=>'tour/'+t.id
const img=(t,id=t?.cover,width=480,hero=false)=>{
 if(!id)return '<div class="art">'+mountain+'</div>'
 const path=draft||!t?'/journeys?image='+Number(id):'/service/photo?route='+encodeURIComponent(t.route)+'&id='+Number(id)
 const sizes=hero?'100vw':'(max-width: 680px) 90vw, 33vw'
 const set=(hero?[480,960,1440]:[480,960]).map(w=>esc(path)+'&amp;width='+w+' '+w+'w').join(', ')
 return `<img alt="" decoding="async" fetchpriority="${hero?'high':'auto'}" sizes="${sizes}" srcset="${set}" loading="${hero?'eager':'lazy'}" src="${esc(path)}&amp;width=${width}">`
}
const header=over=>`<header class="${over?'over':''}">${brand}<button id="menu" class="menu" aria-controls="nav" aria-expanded="false">Menu</button><nav id="nav">${link('home','Home','')}${link('tours','Pakistan tours','')}${link('saved','Saved ('+saved.size+')','saved')}${link('contact','Plan a trip')}</nav></header>`
const footer=()=>`<footer>${brand}<a href="/admin">CMS</a><span>${draft?'Editor preview · Includes drafts':'Protected preview · Published tours'}</span>${staff?`<a href="/journeys${draft?'':'?draft=1'}">${draft?'Published view':'Preview drafts'}</a>`:''}</footer>`
const clean=()=>Object.keys(state).forEach(k=>state[k]='')
const results=()=>tours.filter(t=>Object.keys(attrs).every(k=>!state[k]||tags(t,k).includes(state[k]))&&[t.title,t.summary,t.season,t.duration,t.difficulty,...[...tags(t,'areas'),...tags(t,'themes'),...tags(t,'places')].map(x=>words[x]||x)].join(' ').toLowerCase().includes(state.search.trim().toLowerCase()))
const count=()=>results().length+' '+(results().length===1?'journey':'journeys')
const filter=home=>`<form id="filters" class="pick ${home?'landing':''}">${Object.entries(attrs).filter(([k])=>!['places','difficulty'].includes(k)||(!home&&values(k).length)).map(([k,[label,any]])=>`<label>${label}<select name="${k}"><option value="">${any}</option>${options(k)}</select></label>`).join('')}${home?'<button class="cta" id="matches">View '+count()+'</button>':'<button type="button" id="clear">Clear filters</button>'}</form>`
const places=t=>tags(t,'places').map(v=>link('place/'+encodeURIComponent(v),v,'link')).join(' · ')
const save=t=>`<button class="bookmark" data-save="${t.id}" aria-label="Save ${esc(t.title)}" aria-pressed="${saved.has(t.id)}"><svg width="18" height="21" viewBox="0 0 18 21" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M2 2H16V19L9 14L2 19Z"/></svg></button>`
const cards=list=>list.map(t=>`<div class="choice"><a class="card" href="#${url(t)}">${img(t)}<small>${esc(tags(t,'themes').map(k=>words[k]||k).join(' · '))}</small><h3>${esc(t.title)}</h3><p>${esc(t.duration)} · ${esc(t.season)}</p><div class="edge">View itinerary →</div></a>${save(t)}</div>`).join('')||'<p>No matches. Clear the filters to see every journey.</p>'
function hero(){
 const t=slides[slide],first=slide===0
 const photo=first&&data.hero?img(null,data.hero,1440,true):t?img(t,t.cover,1440,true):''
 return `${photo}<span class="shade"></span><div><small>${esc(t?[t.duration,t.season].filter(Boolean).join(' · '):'Indus Caravan')}</small><h1>${esc((first&&data.headline)||t?.title||'Explore Pakistan')}</h1><div class="row">${t?link(url(t),'Explore this journey'):link('contact','Plan a trip')}${t?link('tours','All journeys ↓','jump'):''}</div></div>${slides.length>1?`<div class="controls"><span>${slide+1} / ${slides.length}</span><button aria-label="Previous journey" data-turn="-1">←</button><button aria-label="Next journey" data-turn="1">→</button></div>`:''}`
}
function home(){
 const categories=values('themes')
 return `<section class="hero" id="hero">${hero()}</section>${tours.length?filter(true):'<section><h2>No journeys available yet</h2><p>Editors can sign in to review unpublished itineraries.</p><a href="/admin" class="link">Open CMS</a></section>'}
 ${data.intro?`<section class="intro"><small>Discover Pakistan</small><h2>${esc(data.intro)}</h2></section>`:''}
 ${categories.length?`<section><small>Experiences</small><h2>What draws you here?</h2><div class="tiles">${categories.map(k=>`<a href="#tours" data-themes="${esc(k)}">${img(priority.find(t=>t.themes?.includes(k)&&t.cover))}<h3>${esc(words[k]||k)} ↗</h3></a>`).join('')}</div></section>`:''}
 ${tours.length?`<section><div class="edge"><h2>Featured journeys</h2>${link('tours','All tours','link')}</div><div class="grid">${cards((featured.length?featured:priority).slice(0,6))}</div></section>
 <section class="earth"><small>Explore by region</small><div class="chips">${values('areas').map(k=>`<a href="#tours" data-areas="${esc(k)}">${esc(words[k]||k)}</a>`).join('')}</div><h2>When to go</h2><div class="columns">${priority.filter(t=>t.season).slice(0,3).map(t=>`<article><small>${esc(t.season)}</small><h3>${link(url(t),t.title,'')}</h3></article>`).join('')}</div></section>`:''}
 ${data.overview||data.credentials?`<section><h2>About Indus Caravan</h2><p>${esc(data.overview)}</p><p>${esc(data.credentials)}</p></section>`:''}
 ${data.reviews.filter(r=>r.quote).map(r=>`<section class="earth"><h3>“${esc(r.quote)}”</h3><p>${esc(r.author)}</p></section>`).join('')}
 <section class="duo"><div><h2>Plan your trip</h2>${link('contact','Personalised enquiry')} ${link('agent','Travel agent enquiry','link')}</div><div>${data.faqs.map(r=>`<details><summary>${esc(r.question)}</summary><p>${esc(r.answer)}</p></details>`).join('')}</div></section>`
}
function detail(t){
 return `<a class="back" href="#tours">← Back to journeys</a><section class="split"><div>${img(t,t.cover,960,true)}</div><article><small>${esc([t.duration,t.season,t.difficulty].filter(Boolean).join(' · '))}</small><h1>${esc(t.title)}</h1><p>${esc(t.summary)}</p><p>${places(t)}</p>${link('contact/'+t.id,'Plan this trip')}${save(t)}</article></section>
 ${draft?'':'<a class="back" href="'+esc(t.route.replace(/\/$/,''))+'">Open direct trip page →</a>'}
 <section class="reading"><h2>Itinerary</h2>${(t.itinerary||[]).map((r,i)=>`<details ${i?'':'open'}><summary>${esc(r.period)}</summary><p>${esc(r.description)}</p></details>`).join('')}
 ${t.inclusions?'<h2>Included</h2><p>'+esc(t.inclusions)+'</p>':''}${link('contact/'+t.id,'Enquire about this journey')}</section><section class="grid gallery">${(t.gallery||[]).filter(id=>id!==t.cover).map(id=>img(t,id,960)).join('')}</section>`
}
const selected=()=>tours.filter(t=>saved.has(t.id))
function contact(id,agent){
 const compare=id==='saved'
 return `<section class="info"><article><small>Private preview</small><h1>Plan your trip</h1><p>${draft?'Draft review only. Nothing will be submitted.':'Use fictional details. Test enquiries are stored in the staging CMS. No email is sent.'}</p></article>
 <form class="fields" id="lead" autocomplete="off">
 <label>Journey<select name="tour"><option value="">Tailor-made journey</option>${tours.map(t=>`<option value="${esc(t.route)}" ${String(t.id)===id?'selected':''}>${esc(t.title)}</option>`).join('')}</select></label>
 <label>Enquiring as<select name="visitor"><option value="traveller">Traveller</option><option value="agent" ${agent?'selected':''}>Travel agent</option></select></label>
 <label>Name<input required name="name" maxlength="120"></label><label>Country<input required name="country" maxlength="120"></label>
 <label>Test email<input required name="email" type="email" pattern="[^@ ]+@example[.]invalid" placeholder="guest@example.invalid" maxlength="254"></label>
 <label>Travellers<input required name="groupSize" type="number" min="1" max="500" value="2"></label>
 <label>Travel dates<input required name="dates" maxlength="120"></label>
 <label>Message<textarea required name="message" rows="5" maxlength="3000">${compare?esc('Please compare '+selected().map(t=>t.title).join(' / ')):''}</textarea></label>
 <button class="cta" ${draft?'disabled':''}>Submit test enquiry</button><p role="status"></p></form></section>`
}
function wire(){
 if($('filters')){
  $('filters').oninput=e=>{
   state[e.target.name]=e.target.value
   if(e.target.tagName==='SELECT')track('filter_journeys')
   if($('matches'))$('matches').textContent='View '+count()
   else{$('count').textContent=count();$('list').innerHTML=cards(results())}
  }
  $('filters').onsubmit=e=>{e.preventDefault();location.hash='tours'}
 }
 if($('clear'))$('clear').onclick=()=>{clean();render()}
 if(!$('lead')||draft)return
 const form=$('lead')
 form.addEventListener('input',()=>track('form_start',form.elements.tour.value||'/journeys'),{once:true})
 let requestKey=crypto.randomUUID()
 // Retrying the same request keeps the key. A corrected enquiry has its own identity.
 let previous=null
 $('lead').onsubmit=async e=>{
  e.preventDefault()
  const f=e.currentTarget,b=f.querySelector('button'),status=f.querySelector('[role=status]')
  if(b.disabled)return
  const body=Object.fromEntries(new FormData(f))
  if(!body.tour)delete body.tour
  if(Object.values(body).some(v=>!v.trim())){status.textContent='Please complete all fields.';return}
  const campaign={}
  for(const [key,value] of new URLSearchParams(location.search)){
   if(/^utm_(source|medium|campaign|content|term)$/.test(key)&&/^[\w .-]{1,120}$/.test(value))campaign[key]=value
  }
  const signature=JSON.stringify(body)
  if(previous!==null&&previous!==signature)requestKey=crypto.randomUUID()
  previous=signature
  b.disabled=true;status.textContent='Saving…'
  try{
   const res=await fetch('/service/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,groupSize:Number(body.groupSize),requestKey,campaign,referrer:'/journeys'})})
   if(res.status===429){status.textContent='Too many attempts. Retry in ten minutes.';return}
   if(res.status===422){status.textContent='Check your details and confirm the journey is still available.';return}
   const result=await res.json()
   if(!res.ok||!result.accepted)throw Error()
   if(res.status===201&&!result.duplicate)track('generate_lead',body.tour||'/journeys')
   f.replaceChildren(status)
   status.textContent=(result.duplicate?'Already received.':'Test enquiry saved in the CMS.')+' No email sent.'
  }catch{status.textContent='Unable to confirm. Check your details and retry here.'}
  finally{b.disabled=false}
 }
}
async function render(){
 const version=++revision
 let [page,id]=location.hash.slice(1).split('/')
 if(page==='place'){
  clean()
  try{state.search=decodeURIComponent(id||'')}catch{state.search=''}
  page='tours'
  history.replaceState(null,'','#tours')
 }
 const landing=!page||page==='home'
 let html,viewed
 if(landing){clean();html=home()}
 else if(page==='tours'){
  html=`<section class="catalog"><h1>Journeys in Pakistan</h1><input type="search" form="filters" name="search" aria-label="Search journeys" placeholder="Search journeys" value="${esc(state.search)}">${filter(false)}<div class="edge"><b id="count" aria-live="polite">${count()}</b>${link('saved','Compare saved trips','link')}</div><div class="grid" id="list">${cards(results())}</div></section>`
 }else if(page==='saved'){
  html=`<section class="catalog"><h1>Saved journeys</h1><p>Saved until you reload this page.</p>${saved.size?'<div class="grid">'+cards(selected())+'</div>'+link('contact/saved','Compare in an enquiry'):'<p>Use the bookmark on a trip to save it here.</p>'} ${link('tours','Browse journeys','link')}</section>`
 }else if(page==='contact'||page==='agent')html=contact(id,page==='agent')
 else{
  const t=tours.find(x=>String(x.id)===id)
  $('app').innerHTML='<section role="status">Loading journey…</section>'
  try{
   const res=await fetch('/journeys?'+new URLSearchParams({trip:t.route,draft:draft?'1':'0'}))
   if(!res.ok)throw Error()
   const trip=await res.json()
   html=detail(trip);viewed=trip.route
  }catch{html='<section><h1>Journey unavailable</h1>'+link('tours','Back to journeys')+'</section>'}
 }
 if(version!==revision)return
 track('page_view',viewed)
 if(viewed)track('view_item',viewed)
 if(page==='tours')track('view_item_list')
 $('app').innerHTML=header(landing)+html+footer()
 wire()
 if($('list'))document.querySelector('[name=search]').oninput=$('filters').oninput
 document.title=($('app').querySelector('h1')?.textContent||'Explore Pakistan')+' | Indus Caravan'
 scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a')
 if(!el)return
 if(el.hash?.startsWith('#contact')||el.hash==='#agent')track('select_enquiry',tours.find(t=>String(t.id)===el.hash.split('/')[1])?.route)
 if(el.id==='menu')el.setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 if(el.dataset.turn){
  slide=(slide+slides.length+Number(el.dataset.turn))%slides.length
  $('hero').innerHTML=hero()
  $('hero').querySelector('[data-turn="'+el.dataset.turn+'"]').focus({preventScroll:true})
 }
 if(el.dataset.save){
  const id=Number(el.dataset.save)
  if(saved.has(id))saved.delete(id);else saved.add(id)
  track(saved.has(id)?'add_to_wishlist':'remove_from_wishlist',tours.find(t=>t.id===id)?.route)
  el.setAttribute('aria-pressed',saved.has(id))
  document.querySelector('.saved').textContent='Saved ('+saved.size+')'
  if(location.hash==='#saved')render()
 }
 for(const k of ['areas','themes'])if(el.dataset[k]){clean();state[k]=el.dataset[k]}
 if(el.tagName==='A'&&el.hash&&el.hash===location.hash){e.preventDefault();render()}
})
window.addEventListener('hashchange',render)
render()
