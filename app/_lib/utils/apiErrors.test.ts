import { AxiosError, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  getErrorMessage,
  getRateLimitMessage,
  getRetryAfterMs,
  isNotFound,
  isRateLimited,
} from './apiErrors'

function httpError(status: number, data: unknown, retryAfter?: string) {
  const headers = { 'retry-after': retryAfter }
  const response = { status, headers, data } as unknown as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('API errors', () => {
  it('reads the message, status and wait of a 429', () => {
    const error = httpError(429, { error: 'Please wait' }, '7')
    expect(getErrorMessage(error, 'Fallback')).toBe('Please wait')
    expect(getRateLimitMessage(error)).toBe('Please wait')
    expect(isRateLimited(error)).toBe(true)
    expect(isNotFound(error)).toBe(false)
    expect(getRetryAfterMs(error)).toBe(7000)
  })

  it('has a message for a 429 without one', () => {
    expect(getRateLimitMessage(httpError(429, '<html>'))).toMatch(
      /Too many requests/,
    )
  })

  it.each([new Error('x'), httpError(500, { error: 'Internal Server Error' })])(
    'has no rate limit message for %s',
    (error) => {
      expect(getRateLimitMessage(error)).toBeNull()
      expect(isRateLimited(error)).toBe(false)
      expect(getRetryAfterMs(error)).toBeNull()
    },
  )

  it('falls back when the server sent no message', () => {
    expect(getErrorMessage(new Error('x'), 'Fallback')).toBe('Fallback')
    expect(getErrorMessage(httpError(502, '<html>'), 'Fallback')).toBe(
      'Fallback',
    )
  })
})
