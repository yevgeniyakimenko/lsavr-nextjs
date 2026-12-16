import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'

// Every case below is rejected before the database is touched
vi.mock('@/_lib/db/dataSource', () => ({
  getDataSource: () => {
    throw new Error('database should not be reached')
  },
}))

// Rate limiting runs before the body is read; it has its own tests
vi.mock('@/_lib/utils/rateLimit', () => ({ checkRateLimit: async () => null }))

const { PUT } = await import('@/api/link/route')
const { POST: approve } = await import('@/api/pair/approve/route')
const { POST: claim } = await import('@/api/pair/claim/route')

const DEVICE_ID = '3f2b8c1e-5d4a-4b6f-9e7d-1a2b3c4d5e6f'

function request(method: string, body: unknown) {
  return new NextRequest('http://localhost/api/test', {
    method,
    headers: { 'x-device-id': DEVICE_ID },
    body: JSON.stringify(body),
  })
}

async function errorOf(res: Response) {
  expect(res.status).toBe(400)
  return (await res.json()).error
}

describe('route body schemas', () => {
  it.each([
    [{ link: 'x' }, 'Invalid ID format'],
    [{ id: 'not-an-object-id' }, 'Invalid ID format'],
    [{ id: 'abcdefghijkl' }, 'Invalid ID format'],
    [
      { id: 'a'.repeat(24), link: 5 },
      'Please check the link and description contents',
    ],
    [
      { id: 'a'.repeat(24), description: 'x'.repeat(513) },
      'Please check the link and description contents',
    ],
    [[], 'Invalid request body'],
  ])('PUT /api/link rejects %j', async (body, message) => {
    expect(await errorOf(await PUT(request('PUT', body)))).toBe(message)
  })

  it.each([{}, { code: '' }, { code: 'ABC' }, { code: 'x'.repeat(33) }])(
    'POST /api/pair/approve rejects %j',
    async (body) => {
      expect(await errorOf(await approve(request('POST', body)))).toBe(
        'Enter the 8-character code shown on the other device.',
      )
    },
  )

  it.each([
    {},
    { token: '' },
    { token: 't', action: null },
    { token: 't', action: 'x' },
  ])('POST /api/pair/claim rejects %j', async (body) => {
    expect(await errorOf(await claim(request('POST', body)))).toBe(
      'Invalid request',
    )
  })
})
