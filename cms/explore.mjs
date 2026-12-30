// Preview fixtures are never inserted into Payload.
export const samples = [
 ['Hunza in bloom','Spring','6 days','northern','photogenic','Walk among orchard terraces and follow the old trade route through the Hunza Valley.','Arrive in Gilgit and continue to Karimabad.','Visit Altit Fort and walk the orchard paths.','Explore the lake shore before returning to Gilgit.'],
 ['Along the Baltoro Glacier','Summer','14 days','northern','trekking','Follow a high mountain trail through the Karakoram with time to acclimatise.','Meet the trekking team in Skardu and review equipment.','Approach the glacier in stages with rest days.','Retrace the valley trail and return to Skardu.'],
 ['The ruins of Taxila','October to March','1 day','central','heritage','Explore the archaeology of Gandhara on a day trip from Islamabad.','Meet in Islamabad and travel to Taxila.','Walk the streets of Sirkap with a local guide.','Visit the museum and return to Islamabad.'],
 ['Deosai wildlife walks','Summer','4 days','northern','wildlife','Look for wildlife from a distance on the high plains of Deosai.','Meet a naturalist in Skardu.','Explore the plateau from designated trails.','Return via the lake and record sightings.'],
 ['Chitral on foot','Autumn','7 days','hindukush','trekking','Discover the valleys of the Hindu Kush at walking pace.','Settle into Chitral and meet your guide.','Walk between villages and riverside paths.','Return to Chitral for departure.'],
 ['Stars over the Karakoram','Autumn','5 days','northern','photogenic','A photography journey from late afternoon light to dark mountain skies.','Prepare for night photography in Skardu.','Set up at camp and photograph the night sky.','Review images and return to town.']
].map(([title,season,duration,area,theme,summary,...steps],i)=>({
 title,season,duration,areas:[area],themes:[theme],summary,route:'/tour/tour90'+i+'/',
 itinerary:steps.map((description,j)=>({period:['Arrival','Exploration','Return'][j],description}))
}))

export async function published(app,route) {
 const options={collection:'tours',overrideAccess:false,draft:false,depth:0,
  where:{_status:{equals:'published'},...(route?{route:{equals:route}}:{})}}
 if(route) return (await app.find({...options,limit:1})).docs
 const select={title:true,route:true,cover:true,areas:true,themes:true,duration:true,season:true}
 return (await app.find({...options,select,sort:'title',pagination:false})).docs
}
const safeJSON=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export function page(tours,sample,trip,inline){
 const t=trip?tours[0]:null
 const structured=t?{'@context':'https://schema.org','@type':'TouristTrip',name:t.title,description:t.summary,
  itinerary:{'@type':'ItemList',itemListElement:(t.itinerary||[]).map(({period,description},i)=>({'@type':'ListItem',position:i+1,name:period,description}))}}:null
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="robots" content="noindex,nofollow,noarchive"><title>${escape(t?.seoTitle||t?.title||'Explore Pakistan')} | Indus Caravan</title>
 <meta name="description" content="${escape(t?.seoDescription||t?.summary||'Browse journeys through Pakistan by region and interest.')}">
 ${structured?'<script type="application/ld+json">'+safeJSON(structured)+'</script>':''}
 ${inline?'<style>'+inline.style+'</style>':'<link rel="stylesheet" href="/explore.css">'}
 <header><strong>Indus Caravan</strong><span>${sample?'Sample journeys · Offline test':'Private preview · Test data only'}</span></header>
 <main><noscript>Enable JavaScript to explore the catalogue.</noscript></main>
 <footer>Indus Caravan &nbsp; / &nbsp; Pakistan &nbsp; · &nbsp; Preview only. No bookings or messages will be sent.</footer>
 <script id="data" type="application/json">${safeJSON({tours,sample,trip})}</script>
 ${inline?'<script>'+inline.script+'</script>':'<script src="/explore.js"></script>'}</html>`
}
