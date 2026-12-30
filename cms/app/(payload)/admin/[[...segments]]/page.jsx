import config from '../../../../payload.config.mjs'
import {RootPage,generatePageMetadata} from '@payloadcms/next/views'
import {importMap} from '../importMap.js'
export const dynamic='force-dynamic'
export const generateMetadata=({params,searchParams})=>generatePageMetadata({config,params,searchParams})
export default function Page({params,searchParams}){
  return RootPage({config,params,searchParams,importMap})
}
