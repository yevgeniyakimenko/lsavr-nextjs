import type { NextRequest } from 'next/server'

/**
 * Headers Vercel sets itself to the client's public IP address, overwriting
 * anything the client sent. x-vercel-forwarded-for comes first because a proxy
 * on top of Vercel could change the others. Never add a header Vercel does not
 * set (such as cf-connecting-ip): clients could fake it.
 * https://vercel.com/docs/headers/request-headers#x-forwarded-for
 */
const VERCEL_IP_HEADERS = [
  'x-vercel-forwarded-for',
  'x-forwarded-for',
  'x-real-ip',
]

export function getClientIp(req: NextRequest): string {
  if (process.env.NODE_ENV === 'development') {
    return '127.0.0.1'
  }

  for (const header of VERCEL_IP_HEADERS) {
    const ip = req.headers.get(header)?.split(',')[0].trim()
    if (ip) return ip
  }

  return '127.0.0.1'
}

export default getClientIp
