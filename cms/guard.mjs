if (process.env.VERCEL && process.env.VERCEL_ENV !== 'preview') {
  throw Error('Only Preview deployments allowed')
}
