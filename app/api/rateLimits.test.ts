import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PAIRING_POLL_INTERVAL_MS, PAIRING_TTL_MS } from '@/_lib/utils/pairing'

const incrementRateLimit = vi.hoisted(() => vi.fn())
vi.mock('@/_lib/db/rateLimitStore', () => ({ incrementRateLimit }))
vi.mock('@/_lib/db/dataSource', () => ({
  getDataSource: () => {
    throw new Error('database should not be reached')
  },
}))

const { RATE_LIMITS } = await import('@/_lib/utils/rateLimit')
const link = await import('./link/route')
const handlers = {
  'GET /api/link/all': (await import('./link/all/route')).GET,
  'POST /api/link': link.POST,
  'PUT /api/link': link.PUT,
  'DELETE /api/link': link.DELETE,
  'POST /api/pair': (await import('./pair/route')).POST,
  'POST /api/pair/approve': (await import('./pair/approve/route')).POST,
  'POST /api/pair/claim': (await import('./pair/claim/route')).POST,
} satisfies Record<keyof typeof RATE_LIMITS, unknown>

describe('API routes', () => {
  beforeEach(() => {
    vi.stubEnv('PEPPER', 'test-pepper')
    return () => vi.unstubAllEnvs()
  })

  it.each(Object.entries(handlers))(
    '%s is limited under its own name',
    async (route, handler) => {
      incrementRateLimit.mockReset().mockResolvedValue(Number.MAX_SAFE_INTEGER)
      const [method, path] = route.split(' ')
      const res = await handler(
        new NextRequest(`http://localhost${path}`, { method }),
      )
      expect(res.status).toBe(429)
      expect(incrementRateLimit.mock.calls[0][0]).toMatch(
        new RegExp(`^${route}:\\d+:`),
      )
    },
  )
})

describe('chosen limits', () => {
  it('lets every device that could get a code poll without being limited', () => {
    const create = RATE_LIMITS['POST /api/pair']
    const claim = RATE_LIMITS['POST /api/pair/claim']
    // Codes live at once can come from two neighboring windows
    expect(PAIRING_TTL_MS).toBeLessThan(create.windowMs)
    const devices = create.max * 2
    const pollsPerDevice = claim.windowMs / PAIRING_POLL_INTERVAL_MS
    expect(claim.max).toBeGreaterThanOrEqual(devices * pollsPerDevice)
  })

  it('is strictest on creating and approving codes', () => {
    const rate = ({ max, windowMs }: { max: number; windowMs: number }) =>
      max / windowMs
    const {
      'POST /api/pair': create,
      'POST /api/pair/approve': approve,
      ...others
    } = RATE_LIMITS
    const strictest = Math.max(rate(create), rate(approve))
    for (const other of Object.values(others)) {
      expect(strictest).toBeLessThan(rate(other))
    }
  })
})
