import type { NextRequest } from 'next/server'

export function getClientIp(req: NextRequest): string {
  if (process.env.NODE_ENV === 'development') {
    return '127.0.0.1'
  }

  const cfConnectingIp = req.headers.get('cf-connecting-ip')
  if (cfConnectingIp?.trim()) {
    return cfConnectingIp.trim()
  }

  const realIp = req.headers.get('x-real-ip')
  if (realIp?.trim()) {
    return realIp.trim()
  }

  const forwardedFor = req.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0].trim()
    if (firstIp) return firstIp
  }

  return '127.0.0.1'
}

export default getClientIp
