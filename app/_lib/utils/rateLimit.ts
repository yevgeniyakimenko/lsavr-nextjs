import { type NextRequest, NextResponse } from 'next/server'
import { incrementRateLimit } from '@/_lib/db/rateLimitStore'
import { getClientIp } from '@/_lib/utils/getClientIp'
import getHash from '@/_lib/utils/getHash'

const MINUTE_MS = 60 * 1000

/**
 * Requests allowed per IP address, route and time window. Device IDs are not
 * used, since a client can change its ID freely. Several people can share an
 * IP address, so each limit leaves room for many of them at once.
 */
export const RATE_LIMITS = {
  // One request per page load
  'GET /api/link/all': { max: 120, windowMs: MINUTE_MS },
  // One request per submitted form. Creating is lower, as it stores new data
  // and a new device ID gets around MAX_LINKS.
  'POST /api/link': { max: 60, windowMs: MINUTE_MS },
  'PUT /api/link': { max: 120, windowMs: MINUTE_MS },
  'DELETE /api/link': { max: 120, windowMs: MINUTE_MS },
  // Strictest: linking a device takes one of each, or a few after mistakes.
  // Approving is also where pairing codes could be guessed.
  'POST /api/pair': { max: 30, windowMs: 10 * MINUTE_MS },
  'POST /api/pair/approve': { max: 30, windowMs: 10 * MINUTE_MS },
  // A waiting device polls up to 30 times a minute, and at most 60 can wait at
  // once (POST /api/pair's limit in two neighboring windows): 1800, plus room
  // for accepts and cancels. Tokens are 256-bit, so they cannot be guessed.
  'POST /api/pair/claim': { max: 2000, windowMs: MINUTE_MS },
} satisfies Record<string, { max: number; windowMs: number }>

export type RateLimitedRoute = keyof typeof RATE_LIMITS

/** Longest a request waits for its count before it is allowed without one */
export const STORAGE_TIMEOUT_MS = 5000

async function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Rate limit storage timed out')),
      STORAGE_TIMEOUT_MS,
    )
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

function formatWait(seconds: number): string {
  const [n, unit] =
    seconds <= 60 ? [seconds, 'second'] : [Math.ceil(seconds / 60), 'minute']
  return `${n} ${unit}${n === 1 ? '' : 's'}`
}

/**
 * Counts the request and returns a 429 response if it is over the route's
 * limit, or null if it may proceed. If counting fails, the error is logged
 * and the request allowed: a broken limiter must not take the site down.
 */
export async function checkRateLimit(
  route: RateLimitedRoute,
  req: NextRequest,
): Promise<NextResponse | null> {
  const { max, windowMs } = RATE_LIMITS[route]
  // Outside the try: during a build, reading headers throws an error that
  // Next.js needs in order to skip prerendering
  const ipHash = getHash(getClientIp(req))

  // Windows start at fixed times and are part of the key, so a new window
  // starts from zero whether or not MongoDB has removed the old counter yet
  const now = Date.now()
  const windowStart = Math.floor(now / windowMs) * windowMs
  const windowEnd = windowStart + windowMs

  let count: number
  try {
    count = await withTimeout(
      incrementRateLimit(
        `${route}:${windowStart}:${ipHash}`,
        new Date(windowEnd),
      ),
    )
  } catch (error) {
    console.error(`Rate limit check failed for ${route}:`, error)
    return null
  }
  if (count <= max) return null

  const retryAfter = Math.max(1, Math.ceil((windowEnd - Date.now()) / 1000))
  return NextResponse.json(
    {
      error: `Too many requests from your network. Please wait ${formatWait(retryAfter)} and try again.`,
    },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } },
  )
}
