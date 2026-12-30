import {articles} from './articles.mjs'
import {settings,activity,enquiries,redirects,tracked,mail} from './modules.mjs'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import sharp from 'sharp'
import { media, files } from './storage.mjs'
import { tours, users, destinations, site } from './content.mjs'

if(process.env.VERCEL_ENV && process.env.VERCEL_ENV!=='preview') throw Error('Preview only')
if(!process.env.PAYLOAD_SECRET || !process.env.DATABASE_URL) throw Error('Set staging database and Payload secret')
export default buildConfig({
  secret:process.env.PAYLOAD_SECRET, telemetry:false, sharp,
  admin:{user:'users',meta:{titleSuffix:' · Indus Caravan CMS'}},
  db:postgresAdapter({schemaName:'indus_cms_preview',pool:{connectionString:process.env.DATABASE_URL,max:3},push:false}),
  upload:{limits:{fileSize:2097152},abortOnLimit:true},
  email:mail,collections:[...[users,destinations,media,tours,enquiries,redirects,articles].map(tracked),files,activity],globals:[site,settings].map(tracked),
  graphQL:{disable:true},typescript:{autoGenerate:false}
})
