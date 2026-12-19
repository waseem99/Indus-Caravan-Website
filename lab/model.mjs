const admin = ({req: {user}}) => user?.role === 'admin'
const staff = ({req: {user}}) => ['admin','editor'].includes(user?.role)
const published = ctx => staff(ctx) || { _status: { equals: "published" } }
export const users = {
  slug:'users', auth:true,
  access:{ create:admin, update:admin, delete:admin, read:admin },
  fields:[{name:'role',type:'select',options:['admin','editor'],required:true,defaultValue:'editor'}],
}
export const tours = {
  slug:'tours', admin:{useAsTitle:'title'}, versions:{drafts:true},
  access:{read:published, create:staff, update:staff, delete:admin, readVersions:staff},
  fields:[
    {name:'title',type:'text',required:true},
    {name:'route',type:'text',unique:true,required:true,
      validate: value => /^\/tour\/(tour|trek)[0-9]+\/$/.test(value) || 'Use an existing tour URL path'},
    {name:'duration',type:'text',required:true},
    {name:'season',type:'text',required:true},
    {name:'difficulty',type:'text'},
    {name:'areas',type:'select',hasMany:true,options:['northern','hindukush','central','southern']},
    {name:'themes',type:'select',hasMany:true,options:['daytrip','photogenic','trekking','wildlife','bird','horse','heritage']},
    {name:'itinerary',type:'array',required:true,minRows:1, fields:[
      {name:'period',type:'text',required:true},{name:'description',type:'textarea',required:true}
    ]},
    {name:'inclusions',type:'textarea'},
    {name:'seoTitle',type:'text'}, {name:'seoDescription',type:'textarea'}
  ]
}
