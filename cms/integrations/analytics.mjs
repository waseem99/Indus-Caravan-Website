// Connect only to the approved live container. No third-party script is loaded here.
const allowed=new Set(['page_view','view_item_list','view_item','add_to_wishlist','remove_from_wishlist','form_start','generate_lead','filter_journeys','select_enquiry'])
export function analyticsForwarder({origin,consent,gtag,measurementId}){
  return ({event,page_path})=>{
    if(!['https://www.induscaravan.com','https://induscaravan.com'].includes(origin) ||
      !/^G-[A-Z0-9]+$/.test(measurementId)||typeof gtag!=='function'||consent()!==true)return false
    if(!allowed.has(event)||typeof page_path!=='string'||!/^\/(journeys|tour\/(tour|trek)\d+\/?|contact\/)$/.test(page_path))return false
    gtag('event',event,{send_to:measurementId,page_path,page_location:origin+page_path,
      page_referrer:'',page_title:'Indus Caravan',allow_ad_personalization_signals:false})
    return true
  }
}
