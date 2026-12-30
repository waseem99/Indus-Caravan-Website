import '@payloadcms/next/css'
import config from '../../payload.config.mjs'
import {RootLayout,handleServerFunctions} from '@payloadcms/next/layouts'
import {importMap} from './admin/importMap.js'
async function serverFunction(args){
  'use server'
  return handleServerFunctions({...args,config,importMap})
}
export default function Layout({children}){
  return <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>{children}</RootLayout>
}
