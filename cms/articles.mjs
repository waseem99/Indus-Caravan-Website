import {admin,staff,pathOK} from './modules.mjs'
const writers = ctx => staff(ctx) || ctx.req.user?.role === 'author'
export const validSlug = value => typeof value==='string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
export const articles = {
  slug:'articles',
  admin:{
    group:'Blog', useAsTitle:'title',
    defaultColumns:['title','byline','category','_status','visibleFrom','updatedAt'],
    description:'Save a draft before opening Preview. Only reviewers can release stories to the private journal.',
    preview:doc=>doc.id ? '/journal?draft='+doc.id : null,
  },
  versions:{drafts:true,maxPerDoc:25},
  // The journal has its own read projection. Raw records stay inside the CMS.
  access:{
    read:writers, readVersions:staff, create:writers, delete:admin,
    update:ctx=>staff(ctx) || (writers(ctx) ? {_status:{equals:'draft'}} : false),
  },
  hooks:{beforeChange:[({req,data,originalDoc})=>{
    if(req.user?.role==='author'){
      if(originalDoc?._status==='published' || data._status==='published')throw Error('Reviewer approval required')
      data._status='draft'
    }
    return data
  }]},
  fields:[
    {name:'title',type:'text',required:true},
    {name:'slug',type:'text',unique:true,required:true,maxLength:160,validate:v=>validSlug(v)||'Use lowercase letters, digits and single hyphens'},
    {name:'byline',type:'text',required:true},
    {name:'category',type:'text',required:true},
    {name:'tags',type:'text',hasMany:true},
    {name:'summary',type:'textarea',required:true,maxLength:360},
    {name:'body',type:'textarea',required:true,admin:{description:'Plain text. Separate paragraphs with a blank line.'}},
    {name:'cover',type:'upload',relationTo:'media',access:{create:staff,update:staff}},
    {name:'relatedTours',type:'relationship',relationTo:'tours',hasMany:true},
    {name:'destinations',type:'relationship',relationTo:'destinations',hasMany:true},
    {name:'seoTitle',type:'text'},
    {name:'seoDescription',type:'textarea'},
    {name:'sourcePath',type:'text',validate:v=>!v||pathOK(v)||'Use a local path',admin:{description:'Original WordPress permalink path for migration review.'}},
    {name:'visibleFrom',type:'date',admin:{date:{pickerAppearance:'dayAndTime'},description:'Optional. Published entries appear in the private journal from this time. Check the timezone before saving.'}},
  ]
}
