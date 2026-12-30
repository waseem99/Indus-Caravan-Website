import {social} from './modules.mjs'
const admin = ({req: {user}}) => user?.role === 'admin'
const staff = ({req: {user}}) => ['admin','editor'].includes(user?.role)
const published = ctx => staff(ctx) || { _status: { equals: "published" } }
export const users = {
  slug:'users', auth:{maxLoginAttempts:5,lockTime:900000,tokenExpiration:7200,forgotPassword:{expiration:900000}},
  access:{ create:admin, update:admin, delete:admin, read:ctx=>admin(ctx)|| (ctx.req.user?.id?{id:{equals:ctx.req.user.id}}:false) },
  hooks:{beforeChange:[async({req,data,operation})=>{
    if(operation==='create' && !(await req.payload.count({collection:'users',req})).totalDocs)data.role='admin'
    return data
  }]},
  fields:[{name:'role',type:'select',options:['admin','editor','author','enquiries'],required:true,defaultValue:'editor'}],
}
export const tours = {
  slug:'tours', admin:{useAsTitle:'title',defaultColumns:['title','route','_status','duration','season','updatedAt'],description:'Save as draft while checking dates, image rights and the itinerary. Only published records appear in Explore.'}, versions:{drafts:true},
  access:{read:published, create:staff, update:staff, delete:admin, readVersions:staff},
  fields:[
    {name:'title',type:'text',required:true},
    {name:'route',type:'text',admin:{description:'Preserve the original path, including the final slash. Example: /tour/trek05/'},unique:true,required:true,
      validate: value => /^\/tour\/(tour|trek)[0-9]+\/$/.test(value) || 'Use an existing tour URL path'},
    {name:'destinations',type:'relationship',relationTo:'destinations',hasMany:true},
    {name:'cover',type:'upload',relationTo:'media'},
    {name:'gallery',type:'upload',relationTo:'media',hasMany:true},
    {name:'summary',type:'textarea'},
    {name:'duration',type:'text',required:true},
    {name:'season',type:'text',required:true},
    {name:'difficulty',type:'text'},
    {name:'areas',type:'select',hasMany:true,options:['northern','hindukush','central','southern']},
    {name:'themes',type:'select',hasMany:true,options:['daytrip','photogenic','trekking','wildlife','bird','horse','heritage']},
    {name:'itinerary',admin:{description:'Add one row per day or grouped period in display order.'},type:'array',required:true,minRows:1, fields:[
      {name:'period',type:'text',required:true},{name:'description',type:'textarea',required:true}
    ]},
    {name:'inclusions',type:'textarea'},
    ...social,{name:'seoTitle',type:'text'}, {name:'seoDescription',type:'textarea'}
  ]
}
export const destinations={
  slug:'destinations', admin:{useAsTitle:'name'}, versions:{drafts:true},access:tours.access,
  fields:[...social,{name:'gallery',type:'upload',relationTo:'media',hasMany:true},{name:'name',type:'text',required:true},{name:'overview',type:'textarea'},
    {name:'cover',type:'upload',relationTo:'media'}]
}
export const site={
  slug:'homepage',access:{read:staff,update:staff},versions:true,
  fields:[{name:'headline',type:'text'},{name:'intro',type:'textarea'},
    {name:'hero',type:'upload',relationTo:'media'},
    {name:'featuredTours',type:'relationship',relationTo:'tours',hasMany:true}]
}
