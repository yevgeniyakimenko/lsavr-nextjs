import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const incrementRateLimit = vi.hoisted(() =>
  vi.fn<(key: string, expiresAt: Date) => Promise<number>>(),
)
vi.mock('@/_lib/db/rateLimitStore', () => ({ incrementRateLimit }))

const { apiRoute } = await import('./apiRoute')
const { RATE_LIMITS, STORAGE_TIMEOUT_MS } = await import('./rateLimit')
type Route = keyof typeof RATE_LIMITS

const IP = '203.0.113.7'
const START = new Date('2026-01-01T00:00:00Z')
const routes = Object.keys(RATE_LIMITS) as Route[]

/** Stands in for MongoDB: counts atomically, answers later */
const counters = new Map<string, number>()

function send(route: Route, headers: Record<string, string> = {}) {
  const handler = apiRoute(route, async () => Response.json({ ok: true }))
  return handler(
    new NextRequest('http://localhost/api/test', {
      headers: { 'x-forwarded-for': IP, ...headers },
    }),
  )
}

async function useUp(route: Route) {
  for (let i = 0; i < RATE_LIMITS[route].max; i++) {
    expect((await send(route)).status).toBe(200)
  }
}

beforeEach(() => {
  vi.stubEnv('PEPPER', 'test-pepper')
  vi.useFakeTimers({ now: START })
  counters.clear()
  incrementRateLimit.mockReset().mockImplementation(async (key) => {
    const count = (counters.get(key) ?? 0) + 1
    counters.set(key, count)
    return count
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('rate limiting', () => {
  it.each(routes)('%s allows its limit, then answers 429', async (route) => {
    await useUp(route)
    vi.setSystemTime(START.getTime() + 15_500)

    const res = await send(route)
    expect(res.status).toBe(429)
    const seconds = RATE_LIMITS[route].windowMs / 1000 - 15
    expect(res.headers.get('Retry-After')).toBe(String(seconds))
    const wait = seconds > 60 ? '10 minutes' : `${seconds} seconds`
    expect(await res.json()).toEqual({
      error: `Too many requests from your network. Please wait ${wait} and try again.`,
    })
  })

  it('does not run the handler when limited', async () => {
    incrementRateLimit.mockResolvedValue(Number.MAX_SAFE_INTEGER)
    const handler = vi.fn(async () => Response.json({}))
    const res = await apiRoute(
      'POST /api/pair',
      handler,
    )(new NextRequest('http://localhost/api/pair'))
    expect(res.status).toBe(429)
    expect(handler).not.toHaveBeenCalled()
  })

  it('allows requests again in the next window, after Retry-After', async () => {
    await useUp('POST /api/pair')
    const limited = await send('POST /api/pair')
    expect(limited.status).toBe(429)

    const waitMs = Number(limited.headers.get('Retry-After')) * 1000
    vi.setSystemTime(START.getTime() + waitMs - 1)
    expect((await send('POST /api/pair')).status).toBe(429)
    vi.setSystemTime(START.getTime() + waitMs)
    expect((await send('POST /api/pair')).status).toBe(200)
  })

  it('lets exactly the limit through when requests are concurrent', async () => {
    const { max } = RATE_LIMITS['POST /api/pair/approve']
    const responses = await Promise.all(
      Array.from({ length: max * 2 }, () => send('POST /api/pair/approve')),
    )
    expect(responses.filter((res) => res.status === 200)).toHaveLength(max)
    expect(responses.filter((res) => res.status === 429)).toHaveLength(max)
  })

  it('counts each route separately', async () => {
    await useUp('POST /api/pair')
    expect((await send('POST /api/pair')).status).toBe(429)
    for (const route of routes.filter((r) => r !== 'POST /api/pair')) {
      expect((await send(route)).status).toBe(200)
    }
  })

  it('counts each IP address separately', async () => {
    await useUp('POST /api/pair')
    const other = { 'x-forwarded-for': '203.0.113.8' }
    expect((await send('POST /api/pair', other)).status).toBe(200)
  })

  it('is not avoided by a faked cf-connecting-ip or a new device ID', async () => {
    await useUp('POST /api/pair')
    const res = await send('POST /api/pair', {
      'cf-connecting-ip': '198.51.100.1',
      'x-device-id': crypto.randomUUID(),
    })
    expect(res.status).toBe(429)
  })

  it('stores the IP address only as a hash, until the window ends', async () => {
    await send('POST /api/pair')
    const [key, expiresAt] = incrementRateLimit.mock.calls[0]
    expect(key).not.toContain(IP)
    expect(key).toMatch(/:[0-9a-f]{128}$/)
    expect(expiresAt).toEqual(new Date(START.getTime() + 10 * 60 * 1000))
  })
})

describe('when the storage fails', () => {
  it('logs the error and allows the request', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('storage down')
    incrementRateLimit.mockRejectedValue(error)

    expect((await send('POST /api/pair')).status).toBe(200)
    expect(log).toHaveBeenCalledWith(
      'Rate limit check failed for POST /api/pair:',
      error,
    )
  })

  it('does the same when the storage does not answer', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    incrementRateLimit.mockReturnValue(new Promise(() => {}))

    const response = send('POST /api/pair')
    await vi.advanceTimersByTimeAsync(STORAGE_TIMEOUT_MS)
    expect((await response).status).toBe(200)
    expect(log).toHaveBeenCalledOnce()
  })
})
