import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { getClientIp } from './getClientIp'

const ipOf = (headers: Record<string, string>) =>
  getClientIp(new NextRequest('http://localhost/api/test', { headers }))

describe('getClientIp', () => {
  it.each(['x-vercel-forwarded-for', 'x-forwarded-for', 'x-real-ip'])(
    'reads %s',
    (header) => {
      expect(ipOf({ [header]: ' 203.0.113.7 ' })).toBe('203.0.113.7')
    },
  )

  it('prefers the header a proxy on top of Vercel cannot change', () => {
    expect(
      ipOf({
        'x-forwarded-for': '198.51.100.1',
        'x-real-ip': '198.51.100.2',
        'x-vercel-forwarded-for': '203.0.113.7',
      }),
    ).toBe('203.0.113.7')
  })

  it('ignores headers Vercel does not set', () => {
    const faked = {
      'cf-connecting-ip': '198.51.100.1',
      'true-client-ip': '198.51.100.1',
    }
    expect(ipOf({ ...faked, 'x-forwarded-for': '203.0.113.7' })).toBe(
      '203.0.113.7',
    )
    expect(ipOf(faked)).toBe('127.0.0.1')
  })
})
