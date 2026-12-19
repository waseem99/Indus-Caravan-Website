import {withPayload} from '@payloadcms/next/withPayload'
export default withPayload({
  poweredByHeader:false,
  experimental:{cpus:2},
  async headers(){return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]}
})
