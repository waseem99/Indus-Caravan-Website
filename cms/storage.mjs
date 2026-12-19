// Keep small staging images in a separate Postgres table to avoid ephemeral filesystem writes.
const never=()=>false
const staff=({req})=>['editor','admin'].includes(req.user?.role)
export const files={
  slug:'image-data',admin:{hidden:true},
  access:{create:never,read:never,update:never,delete:never},
  fields:[{name:'mediaID',type:'number',required:true,unique:true},{name:'bytes',type:'textarea',required:true,maxLength:2796204}]
}
async function lookup(req,id){
  return (await req.payload.find({collection:'image-data',req,overrideAccess:true,limit:1,
    where:{mediaID:{equals:id}}})).docs[0]
}
export const media={
  slug:'media',access:{read:ctx=>staff(ctx) && (ctx.isReadingStaticFile ? {id:{exists:true}} : true),create:staff,update:staff,delete:({req})=>req.user?.role==='admin'},
  upload:{disableLocalStorage:true,mimeTypes:['image/jpeg','image/png','image/webp'],
    handlers:[async(req,{doc})=>{
      if(!staff({req}) || !doc)return new Response(null,{status:403})
      const row=await lookup(req,doc.id)
      if(!row)return new Response(null,{status:404})
      return new Response(Buffer.from(row.bytes,'base64'),{headers:{'Content-Type':doc.mimeType,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}})
    }]},
  hooks:{
    afterChange:[async({req,doc})=>{
      if(!req.file?.data?.length)return doc
      if(req.file.data.length>2097152)throw Error('Use images up to 2 MiB')
      const row=await lookup(req,doc.id)
      const params={collection:'image-data',req,overrideAccess:true,data:{mediaID:doc.id,bytes:req.file.data.toString('base64')}}
      if(row)await req.payload.update({...params,id:row.id})
      else await req.payload.create(params)
      return doc
    }],
    afterDelete:[async({req,doc})=>{
      await req.payload.delete({collection:'image-data',req,overrideAccess:true,where:{mediaID:{equals:doc.id}}})
    }]
  },
  fields:[{name:'alt',type:'text',required:true},{name:'credit',type:'text'}]
}
